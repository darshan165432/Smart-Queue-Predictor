from datetime import date

from sqlalchemy.orm import Session

from app.models import Token, QueueEvent


def calculate_wait_time(
    waiting_customers: int,
    average_service_time: float
):
    return round(waiting_customers * average_service_time)


def calculate_average_service_time(
    department_id: int,
    db: Session
):
    completed_tokens = db.query(Token).filter(
        Token.department_id == department_id,
        Token.status == "completed",
        Token.service_date == date.today()
    ).all()

    service_times = []

    for token in completed_tokens:

        called_event = db.query(QueueEvent).filter(
            QueueEvent.token_id == token.id,
            QueueEvent.event_type == "called"
        ).order_by(
            QueueEvent.event_time.asc()
        ).first()

        completed_event = db.query(QueueEvent).filter(
            QueueEvent.token_id == token.id,
            QueueEvent.event_type == "completed"
        ).order_by(
            QueueEvent.event_time.asc()
        ).first()

        if called_event and completed_event:
            duration = (
                completed_event.event_time -
                called_event.event_time
            ).total_seconds() / 60

            if duration > 0:
                service_times.append(duration)

    if not service_times:
        return 10.0

    return sum(service_times) / len(service_times)