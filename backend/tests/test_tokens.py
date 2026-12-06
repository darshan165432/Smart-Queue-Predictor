
import uuid

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def create_customer():
    email = f"token_customer_{uuid.uuid4().hex}@example.com"

    register_response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Token Test Customer",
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


def test_customer_can_generate_token():
    token = create_customer()

    response = client.post(
        "/api/tokens/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "customer_phone": "9876543210",
            "department_id": 1
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["customer_name"] == "Token Test Customer"
    assert data["department_id"] == 1
    assert data["status"] == "waiting"
    assert data["token_number"] > 0
    assert data["estimated_wait_minutes"] is not None
    assert data["estimated_wait_minutes"] >= 0
    assert data["estimated_wait_minutes"] is not None
    assert data["estimated_wait_minutes"] >= 0


def test_customer_can_view_own_tokens():
    token = create_customer()

    create_response = client.post(
        "/api/tokens/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "department_id": 1
        }
    )

    assert create_response.status_code == 200

    response = client.get(
        "/api/tokens/my-tokens",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200
    assert len(response.json()) >= 1


def test_customer_cannot_view_another_customer_token():
    first_customer_token = create_customer()
    second_customer_token = create_customer()

    create_response = client.post(
        "/api/tokens/",
        headers={
            "Authorization": f"Bearer {first_customer_token}"
        },
        json={
            "department_id": 1
        }
    )

    assert create_response.status_code == 200

    token_id = create_response.json()["id"]

    response = client.get(
        f"/api/tokens/{token_id}",
        headers={
            "Authorization": f"Bearer {second_customer_token}"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "You cannot access another customer's token"


def test_unauthenticated_user_cannot_generate_token():
    response = client.post(
        "/api/tokens/",
        json={
            "department_id": 1
        }
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"

def test_staff_can_view_all_tokens():
    from tests.test_authorization import create_staff_token

    staff_token = create_staff_token()

    response = client.get(
        "/api/tokens/",
        headers={
            "Authorization": f"Bearer {staff_token}"
        }
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_customer_cannot_view_all_tokens():
    customer_token = create_customer()

    response = client.get(
        "/api/tokens/",
        headers={
            "Authorization": f"Bearer {customer_token}"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Only staff and admins can perform this action"
    )
def test_token_rejects_invalid_department_id():
    customer_token = create_customer()

    response = client.post(
        "/api/tokens/",
        headers={
            "Authorization": f"Bearer {customer_token}"
        },
        json={
            "department_id": -1
        }
    )

    assert response.status_code == 422


def test_token_rejects_invalid_phone_number():
    customer_token = create_customer()

    response = client.post(
        "/api/tokens/",
        headers={
            "Authorization": f"Bearer {customer_token}"
        },
        json={
            "customer_phone": "123",
            "department_id": 1
        }
    )

    assert response.status_code == 422