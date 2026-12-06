
import uuid
from datetime import date

from fastapi.testclient import TestClient

from app.main import app
from app.database.connection import SessionLocal
from app.models import Token


client = TestClient(app)


def create_customer():
    email = f"queue_customer_{uuid.uuid4().hex}@example.com"

    register_response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Queue Test Customer",
            "email": email,
            "password": "TestPass@123"
        }
    )

    assert register_response.status_code == 200

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": "TestPass@123"
        }
    )

    assert login_response.status_code == 200

    return login_response.json()["access_token"]


def create_staff():
    from tests.test_authorization import create_staff_token
    return create_staff_token()


def generate_customer_token():
    customer_token = create_customer()

    response = client.post(
        "/api/tokens/",
        headers={
            "Authorization": f"Bearer {customer_token}"
        },
        json={
            "department_id": 1
        }
    )

    assert response.status_code == 200

    return response.json()


def get_token_id_by_number(token_number):
    db = SessionLocal()

    try:
        token = db.query(Token).filter(
            Token.token_number == token_number,
            Token.department_id == 1,
            Token.service_date == date.today()
        ).first()

        assert token is not None

        return token.id

    finally:
        db.close()


def test_get_waiting_tokens():
    response = client.get("/api/queue/waiting")

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_customer_cannot_call_next_token():
    customer_token = create_customer()

    response = client.post(
        "/api/queue/call-next/1",
        headers={
            "Authorization": f"Bearer {customer_token}"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Only staff and admins can perform this action"
    )


def test_customer_cannot_complete_token():
    customer_token = create_customer()

    response = client.post(
        "/api/queue/complete/1",
        headers={
            "Authorization": f"Bearer {customer_token}"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Only staff and admins can perform this action"
    )


def test_queue_summary():
    response = client.get("/api/queue/summary/1")

    assert response.status_code == 200

    data = response.json()

    assert data["department_id"] == 1
    assert "waiting" in data
    assert "serving" in data
    assert "completed" in data
    assert "total_tokens" in data


def test_queue_summary_invalid_department():
    response = client.get("/api/queue/summary/999999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Department not found"


def test_predict_wait_time():
    response = client.get("/api/queue/predict-wait/1")

    assert response.status_code == 200

    data = response.json()

    assert data["department_id"] == 1
    assert data["predicted_wait_minutes"] >= 0
    assert data["prediction_method"] == (
        "Machine Learning - Random Forest Regression"
    )


def test_predict_wait_invalid_department():
    response = client.get("/api/queue/predict-wait/999999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Department not found"


def test_staff_can_call_and_complete_next_token():
    staff_token = create_staff()

    # Create a fresh waiting token
    generate_response = generate_customer_token()

    assert generate_response["status"] == "waiting"

    headers = {
        "Authorization": f"Bearer {staff_token}"
    }

    # Call the next waiting token
    call_response = client.post(
        "/api/queue/call-next/1",
        headers=headers
    )

    assert call_response.status_code == 200

    called_token = call_response.json()

    assert called_token["status"] == "serving"
    assert called_token["message"] == (
        "Next token called successfully"
    )

    # The API returns token_number, not token ID
    token_id = get_token_id_by_number(
        called_token["token_number"]
    )

    # Complete the serving token
    complete_response = client.post(
        f"/api/queue/complete/{token_id}",
        headers=headers
    )

    assert complete_response.status_code == 200
    assert complete_response.json()["status"] == "completed"

    # Verify token history
    history_response = client.get(
        f"/api/queue/history/{token_id}"
    )

    assert history_response.status_code == 200

    event_types = [
        event["event_type"]
        for event in history_response.json()["history"]
    ]

    assert "called" in event_types
    assert "completed" in event_types


def test_call_next_with_invalid_counter():
    staff_token = create_staff()

    response = client.post(
        "/api/queue/call-next/999999",
        headers={
            "Authorization": f"Bearer {staff_token}"
        }
    )

    assert response.status_code == 404
    assert response.json()["detail"] == (
        "Counter not found or inactive"
    )


def test_complete_invalid_token():
    staff_token = create_staff()

    response = client.post(
        "/api/queue/complete/999999",
        headers={
            "Authorization": f"Bearer {staff_token}"
        }
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Token not found"


def test_complete_token_that_is_not_serving():
    staff_token = create_staff()

    # Generate a new waiting token
    generated_token = generate_customer_token()

    token_id = generated_token["id"]

    assert generated_token["status"] == "waiting"

    # A waiting token cannot be completed directly
    response = client.post(
        f"/api/queue/complete/{token_id}",
        headers={
            "Authorization": f"Bearer {staff_token}"
        }
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Only serving tokens can be completed"
    )


def test_call_next_when_counter_is_already_serving():
    staff_token = create_staff()

    # Ensure a waiting token exists
    generate_customer_token()

    headers = {
        "Authorization": f"Bearer {staff_token}"
    }

    # First call should succeed
    first_response = client.post(
        "/api/queue/call-next/1",
        headers=headers
    )

    assert first_response.status_code == 200

    called_token = first_response.json()

    assert called_token["status"] == "serving"

    # Calling the same counter again must fail
    second_response = client.post(
        "/api/queue/call-next/1",
        headers=headers
    )

    assert second_response.status_code == 400
    assert second_response.json()["detail"] == (
        "This counter is already serving a customer"
    )

    # Clean up by completing the serving token
    token_id = get_token_id_by_number(
        called_token["token_number"]
    )

    cleanup_response = client.post(
        f"/api/queue/complete/{token_id}",
        headers=headers
    )

    assert cleanup_response.status_code == 200


def test_token_history_invalid_id():
    response = client.get(
        "/api/queue/history/999999"
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Token not found"
