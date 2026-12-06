
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models import Token, Department, QueueEvent, Counter
from app.schemas.token import TokenCreate, TokenResponse
from app.core.dependencies import (
    get_current_user,
    require_staff_or_admin
)
from app.services.wait_time import calculate_average_service_time
from app.services.ml_prediction import predict_queue_wait

router = APIRouter(
    prefix="/api/tokens",
    tags=["Tokens"]
)


# Calculate the estimated waiting time using the ML model
def calculate_token_wait_time(
    department_id: int,
    db: Session
) -> int:
    today = date.today()
    now = datetime.now()

    waiting_customers = db.query(Token).filter(
        Token.department_id == department_id,
        Token.status == "waiting",
        Token.service_date == today
    ).count()

    active_counters = db.query(Counter).filter(
        Counter.department_id == department_id,
        Counter.is_active == True
    ).count()

    average_service_time = calculate_average_service_time(
        department_id,
        db
    )

    peak_hour = 1 if now.hour in [10, 11, 12, 17, 18, 19] else 0
    day_of_week = now.isoweekday()

    return predict_queue_wait(
        waiting_customers,
        max(active_counters, 1),
        average_service_time,
        peak_hour,
        day_of_week
    )


# 1. Create a new customer token - Customer only
@router.post("/", response_model=TokenResponse)
def create_token(
    token: TokenCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role != "customer":
        raise HTTPException(
            status_code=403,
            detail="Only customers can generate tokens"
        )

    department = db.query(Department).filter(
        Department.id == token.department_id,
        Department.is_active == True
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found or inactive"
        )

    today = date.today()

    last_token = db.query(Token).filter(
        Token.department_id == token.department_id,
        Token.service_date == today
    ).order_by(Token.token_number.desc()).first()

    next_token_number = (
        last_token.token_number + 1 if last_token else 1
    )

    new_token = Token(
        token_number=next_token_number,
        customer_id=current_user.id,
        customer_name=current_user.full_name,
        customer_phone=token.customer_phone,
        department_id=token.department_id,
        status="waiting",
        service_date=today
    )

    db.add(new_token)
    db.flush()

    # Calculate and save the ML waiting-time prediction
    new_token.estimated_wait_minutes = calculate_token_wait_time(
        token.department_id,
        db
    )

    new_event = QueueEvent(
        token_id=new_token.id,
        event_type="generated",
        notes="Customer token generated"
    )

    db.add(new_event)

    db.commit()
    db.refresh(new_token)

    return new_token


# 2. Get all tokens - Staff and Admin only
@router.get("/", response_model=list[TokenResponse])
def get_tokens(
    db: Session = Depends(get_db),
    current_user=Depends(require_staff_or_admin)
):
    return db.query(Token).all()


# 3. Get my tokens - Customer only
@router.get(
    "/my-tokens",
    response_model=list[TokenResponse]
)
def get_my_tokens(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role != "customer":
        raise HTTPException(
            status_code=403,
            detail="Only customers can view their own tokens"
        )

    my_tokens = db.query(Token).filter(
        Token.customer_id == current_user.id
    ).order_by(Token.created_at.desc()).all()

    return my_tokens


# 4. Get token by ID - Owner, Staff or Admin
@router.get(
    "/{token_id}",
    response_model=TokenResponse
)
def get_token(
    token_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    token = db.query(Token).filter(
        Token.id == token_id
    ).first()

    if not token:
        raise HTTPException(
            status_code=404,
            detail="Token not found"
        )

    if current_user.role == "customer":
        if token.customer_id != current_user.id:
            raise HTTPException(
                status_code=403,
                detail="You cannot access another customer's token"
            )

    elif current_user.role not in ["staff", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    return token
