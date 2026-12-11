from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends

from app.core.dependencies import DbSession, require_roles
from app.models import User
from app.schemas.orders import PaymentRead
from app.schemas.payments import RefundRequest
from app.services.payments import record_refund, verify_bank_transfer

router = APIRouter(prefix="/admin/payments", tags=["admin payments"])
Admin = Annotated[User, Depends(require_roles("admin"))]


@router.post("/{payment_id}/verify-transfer", response_model=PaymentRead)
def post_verify_transfer(
    payment_id: UUID,
    session: DbSession,
    admin: Admin,
) -> PaymentRead:
    return verify_bank_transfer(session, payment_id, admin)


@router.post("/{payment_id}/refund", response_model=PaymentRead)
def post_refund(
    payment_id: UUID,
    request: RefundRequest,
    session: DbSession,
    admin: Admin,
) -> PaymentRead:
    return record_refund(session, payment_id, admin, request.reason)
