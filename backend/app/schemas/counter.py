
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CounterCreate(BaseModel):
    name: str = Field(
        min_length=2,
        max_length=100
    )

    counter_number: int = Field(
        gt=0
    )

    department_id: int = Field(
        gt=0
    )


class CounterResponse(BaseModel):
    id: int
    name: str
    counter_number: int
    department_id: int
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
