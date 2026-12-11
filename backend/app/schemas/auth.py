from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

Role = Literal["shopper", "vendor", "driver", "warehouse", "stock_manager", "admin"]


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    phone: str = Field(min_length=1, max_length=40)
    role: Literal["shopper", "vendor", "driver"] = "shopper"
    address: str = Field(min_length=8, max_length=2000)


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    email: str
    phone: str
    role: Role
    account_status: Literal["pending", "approved", "blocked"]


class TokenRead(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"


class TokenUserRead(TokenRead):
    user: UserRead
