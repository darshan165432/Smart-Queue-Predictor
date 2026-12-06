
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, func

from app.database.connection import Base


class QueueEvent(Base):
    __tablename__ = "queue_events"

    id = Column(Integer, primary_key=True, index=True)

    token_id = Column(
        Integer,
        ForeignKey("tokens.id"),
        nullable=False
    )

    event_type = Column(String(50), nullable=False)

    event_time = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    notes = Column(String(255), nullable=True)
