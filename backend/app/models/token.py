
from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    func
)

from app.database.connection import Base


class Token(Base):
    __tablename__ = "tokens"

    __table_args__ = (
        UniqueConstraint(
            "department_id",
            "service_date",
            "token_number",
            name="uq_department_daily_token"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    token_number = Column(Integer, nullable=False)

    # Customer details
    customer_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    customer_name = Column(String(100), nullable=True)
    customer_phone = Column(String(20), nullable=True)

    department_id = Column(
        Integer,
        ForeignKey("departments.id"),
        nullable=False
    )

    counter_id = Column(
        Integer,
        ForeignKey("counters.id"),
        nullable=True
    )

    status = Column(
        String(20),
        default="waiting",
        nullable=False
    )

    estimated_wait_minutes = Column(Integer, nullable=True)

    service_date = Column(
        Date,
        server_default=func.current_date(),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
