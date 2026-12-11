from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.orders import PaymentRead


class PaymentWebhookEvent(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_id: str = Field(min_length=1, max_length=255)
    provider_reference: str = Field(min_length=1, max_length=255)
    status: Literal["paid", "failed"]
    amount: str = Field(pattern=r"^\d+(?:\.\d{1,2})?$", max_length=20)
    currency: str = Field(min_length=3, max_length=3)


class PaymentWebhookResult(BaseModel):
    received: bool = True
    duplicate: bool = False


class RefundRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reason: str = Field(min_length=1, max_length=500)


class PaymentRetryRead(PaymentRead):
    pass


class PaymentAdminRead(PaymentRead):
    order_id: UUID
