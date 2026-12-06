
from sqlalchemy import Column, Integer, String, Boolean, DateTime, func

from app.database.connection import Base


class Department(Base):
    __tablename__ = "departments"

    # Unique department ID
    id = Column(Integer, primary_key=True, index=True)

    # Department details
    name = Column(String(100), unique=True, nullable=False)
    description = Column(String(255), nullable=True)

    # Department status
    is_active = Column(Boolean, default=True, nullable=False)

    # Creation date
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
