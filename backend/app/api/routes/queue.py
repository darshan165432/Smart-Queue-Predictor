
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models import Token, Counter, Department, QueueEvent
from app.core.dependencies import require_staff_or_admin
from app.websocket.manager import manager
from app.services.wait_time import calculate_average_service_time
from app.services.ml_prediction import predict_queue_wait

router = APIRouter(
    prefix="/api/queue",
    tags=["Queue Management"]
)


# Common FIFO ordering:
# 1. Oldest service date
# 2. Lowest token number
# 3. Earliest creation time
def get_fifo_order():
    return (
        Token.service_date.asc(),
        Token.token_number.asc(),
        Token.created_at.asc()
    )


# 1. Get all waiting tokens
@router.get("/waiting")
def get_waiting_tokens(
    db: Session = Depends(get_db),
    current_user=Depends(require_staff_or_admin)
):
    return db.query(Token).filter(
        Token.status == "waiting"
    ).order_by(
        *get_fifo_order()
    ).all()


# 2. Call the next waiting token
@router.post("/call-next/{counter_id}")
async def call_next_token(
    counter_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff_or_admin)
):
    counter = db.query(Counter).filter(
        Counter.id == counter_id,
        Counter.is_active == True
    ).first()

    if not counter:
        raise HTTPException(
            status_code=404,
            detail="Counter not found or inactive"
        )

    # Check whether this counter is already serving any token,
    # including tokens carried forward from previous days.
    current_token = db.query(Token).filter(
        Token.counter_id == counter_id,
        Token.status == "serving"
    ).first()

    if current_token:
        raise HTTPException(
            status_code=400,
            detail="This counter is already serving a customer"
        )

    # Find the oldest waiting token regardless of service date.
    next_token = db.query(Token).filter(
        Token.department_id == counter.department_id,
        Token.status == "waiting"
    ).order_by(
        *get_fifo_order()
    ).first()

    if not next_token:
        raise HTTPException(
            status_code=404,
            detail="No waiting tokens available"
        )

    next_token.counter_id = counter_id
    next_token.status = "serving"

    new_event = QueueEvent(
        token_id=next_token.id,
        event_type="called",
        notes=f"Customer called at counter {counter_id}"
    )

    db.add(new_event)

    db.commit()
    db.refresh(next_token)

    await manager.broadcast({
        "event": "token_called",
        "department_id": next_token.department_id,
        "token_id": next_token.id,
        "token_number": next_token.token_number,
        "customer_name": next_token.customer_name,
        "counter_id": counter_id,
        "status": next_token.status
    })

    return {
        "message": "Next token called successfully",
        "token_id": next_token.id,
        "token_number": next_token.token_number,
        "customer_name": next_token.customer_name,
        "service_date": str(next_token.service_date),
        "counter_id": counter_id,
        "status": next_token.status
    }


# 3. Complete customer service
@router.post("/complete/{token_id}")
async def complete_token(
    token_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_staff_or_admin)
):
    # Do not restrict by today's date.
    # Old tokens must also be allowed to complete.
    token = db.query(Token).filter(
        Token.id == token_id
    ).first()

    if not token:
        raise HTTPException(
            status_code=404,
            detail="Token not found"
        )

    if token.status != "serving":
        raise HTTPException(
            status_code=400,
            detail="Only serving tokens can be completed"
        )

    token.status = "completed"

    new_event = QueueEvent(
        token_id=token.id,
        event_type="completed",
        notes="Customer service completed"
    )

    db.add(new_event)

    db.commit()
    db.refresh(token)

    await manager.broadcast({
        "event": "token_completed",
        "department_id": token.department_id,
        "token_id": token.id,
        "token_number": token.token_number,
        "status": token.status
    })

    return {
        "message": "Customer service completed successfully",
        "token_id": token.id,
        "token_number": token.token_number,
        "service_date": str(token.service_date),
        "status": token.status
    }


# 4. Get queue summary
@router.get("/summary/{department_id}")
def get_queue_summary(
    department_id: int,
    db: Session = Depends(get_db)
):
    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    # Include carried-forward waiting and serving tokens.
    # Completed count includes completed tokens from all dates.
    waiting = db.query(Token).filter(
        Token.department_id == department_id,
        Token.status == "waiting"
    ).count()

    serving = db.query(Token).filter(
        Token.department_id == department_id,
        Token.status == "serving"
    ).count()

    completed = db.query(Token).filter(
        Token.department_id == department_id,
        Token.status == "completed"
    ).count()

    return {
        "department_id": department_id,
        "department_name": department.name,
        "date": str(date.today()),
        "waiting": waiting,
        "serving": serving,
        "completed": completed,
        "total_tokens": waiting + serving + completed
    }


# 5. Get event history for a token
@router.get("/history/{token_id}")
def get_token_history(
    token_id: int,
    db: Session = Depends(get_db)
):
    token = db.query(Token).filter(
        Token.id == token_id
    ).first()

    if not token:
        raise HTTPException(
            status_code=404,
            detail="Token not found"
        )

    events = db.query(QueueEvent).filter(
        QueueEvent.token_id == token_id
    ).order_by(
        QueueEvent.event_time.asc()
    ).all()

    return {
        "token_id": token_id,
        "token_number": token.token_number,
        "customer_name": token.customer_name,
        "history": events
    }


# 6. Predict customer waiting time
@router.get("/predict-wait/{department_id}")
def predict_wait_time(
    department_id: int,
    db: Session = Depends(get_db)
):
    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    # Include old waiting tokens in prediction.
    waiting_customers = db.query(Token).filter(
        Token.department_id == department_id,
        Token.status == "waiting"
    ).count()

    active_counters = db.query(Counter).filter(
        Counter.department_id == department_id,
        Counter.is_active == True
    ).count()

    average_service_time = calculate_average_service_time(
        department_id,
        db
    )

    now = datetime.now()

    peak_hour = 1 if now.hour in [
        10, 11, 12, 17, 18, 19
    ] else 0

    day_of_week = now.isoweekday()

    if waiting_customers == 0:
        predicted_wait = 0
    else:
        predicted_wait = predict_queue_wait(
            waiting_customers,
            max(active_counters, 1),
            average_service_time,
            peak_hour,
            day_of_week
        )

    return {
        "department_id": department_id,
        "department_name": department.name,
        "waiting_customers": waiting_customers,
        "active_counters": active_counters,
        "average_service_time_minutes": round(
            average_service_time, 2
        ),
        "predicted_wait_minutes": predicted_wait,
        "prediction_method": "Machine Learning - Random Forest Regression"
    }
