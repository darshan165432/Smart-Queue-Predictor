
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


# Data required to create a department
class DepartmentCreate(BaseModel):
    name: str = Field(
        min_length=2,
        max_length=100
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500
    )


# Data returned by the API
class DepartmentResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
