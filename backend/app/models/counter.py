
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    func
)

from app.database.connection import Base


class Counter(Base):
    __tablename__ = "counters"

    # Counter number must be unique within its department
    __table_args__ = (
        UniqueConstraint(
            "department_id",
            "counter_number",
            name="uq_department_counter_number"
        ),
    )

    # Unique counter ID
    id = Column(Integer, primary_key=True, index=True)

    # Counter details
    name = Column(String(100), nullable=False)
    counter_number = Column(Integer, nullable=False)

    # Connect counter to a department
    department_id = Column(
        Integer,
        ForeignKey("departments.id"),
        nullable=False
    )

    # Counter status
    is_active = Column(Boolean, default=True, nullable=False)

    # Creation date
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
