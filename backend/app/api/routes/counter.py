
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models import Counter, Department
from app.schemas.counter import CounterCreate, CounterResponse
from app.core.dependencies import require_admin

router = APIRouter(
    prefix="/api/counters",
    tags=["Counters"]
)


# Create a new counter - Admin only
@router.post("/", response_model=CounterResponse)
def create_counter(
    counter: CounterCreate,
    db: Session = Depends(get_db),
    current_admin=Depends(require_admin)
):
    department = db.query(Department).filter(
        Department.id == counter.department_id
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    existing_counter = db.query(Counter).filter(
        Counter.department_id == counter.department_id,
        Counter.counter_number == counter.counter_number
    ).first()

    if existing_counter:
        raise HTTPException(
            status_code=400,
            detail="Counter number already exists in this department"
        )

    new_counter = Counter(
        name=counter.name,
        counter_number=counter.counter_number,
        department_id=counter.department_id
    )

    db.add(new_counter)
    db.commit()
    db.refresh(new_counter)

    return new_counter


# Get all counters
@router.get("/", response_model=list[CounterResponse])
def get_counters(db: Session = Depends(get_db)):
    return db.query(Counter).all()


# Get a counter by ID
@router.get("/{counter_id}", response_model=CounterResponse)
def get_counter(
    counter_id: int,
    db: Session = Depends(get_db)
):
    counter = db.query(Counter).filter(
        Counter.id == counter_id
    ).first()

    if not counter:
        raise HTTPException(
            status_code=404,
            detail="Counter not found"
        )

    return counter
