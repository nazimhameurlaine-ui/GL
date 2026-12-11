import hashlib
from typing import Annotated

from fastapi import APIRouter, Header, Request
from pydantic import ValidationError

from app.core.dependencies import DbSession
from app.core.errors import api_error
from app.schemas.payments import PaymentWebhookEvent, PaymentWebhookResult
from app.services.payments import process_payment_webhook, verify_webhook_signature

router = APIRouter(tags=["webhooks"])


@router.post("/webhooks/payments", response_model=PaymentWebhookResult)
async def payment_webhook(
    request: Request,
    session: DbSession,
    signature: Annotated[str | None, Header(alias="X-Payment-Signature")] = None,
    timestamp: Annotated[str | None, Header(alias="X-Payment-Timestamp")] = None,
) -> PaymentWebhookResult:
    body = await request.body()
    verify_webhook_signature(body, signature, timestamp)
    try:
        event = PaymentWebhookEvent.model_validate_json(body)
    except ValidationError as exc:
        raise api_error(
            422, "invalid_webhook_payload", "Webhook payload is invalid."
        ) from exc
    duplicate = process_payment_webhook(
        session,
        event,
        hashlib.sha256(body).hexdigest(),
    )
    return PaymentWebhookResult(duplicate=duplicate)
