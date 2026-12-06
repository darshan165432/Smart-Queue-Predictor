
from datetime import datetime, date
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class TokenCreate(BaseModel):
    customer_name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    customer_phone: Optional[str] = Field(
        default=None,
        min_length=10,
        max_length=15,
        pattern=r"^[0-9+]+$"
    )

    department_id: int = Field(gt=0)


class TokenResponse(BaseModel):
    id: int
    token_number: int
    customer_name: Optional[str]
    customer_phone: Optional[str]
    department_id: int
    counter_id: Optional[int]
    status: str
    estimated_wait_minutes: Optional[int]
    service_date: date
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
def test_token_rejects_invalid_department_id():
    customer_token = create_customer()

    response = client.post(
        "/api/tokens/",
        headers={"Authorization": f"Bearer {customer_token}"},
        json={"department_id": -1}
    )

    assert response.status_code == 422


def test_token_rejects_invalid_phone_number():
    customer_token = create_customer()

    response = client.post(
        "/api/tokens/",
        headers={"Authorization": f"Bearer {customer_token}"},
        json={
            "customer_phone": "123",
            "department_id": 1
        }
    )

    assert response.status_code == 422