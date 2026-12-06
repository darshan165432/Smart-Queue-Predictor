
from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    DateTime,
    func
)

from app.database.connection import Base


class User(Base):
    __tablename__ = "users"

    # Unique ID for each user
    id = Column(Integer, primary_key=True, index=True)

    # User information
    full_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)

    # Store hashed password, never plain password
    hashed_password = Column(String(255), nullable=False)

    # User role: admin, staff or customer
    role = Column(String(20), default="customer", nullable=False)

    # Account status
    is_active = Column(Boolean, default=True, nullable=False)

    # Account creation date
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
