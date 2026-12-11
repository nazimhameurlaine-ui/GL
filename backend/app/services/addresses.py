from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import api_error
from app.db.session import begin_immediate
from app.models import Address
from app.schemas.address import AddressCreate


def list_addresses(
    session: Session, user_id: UUID, limit: int, offset: int
) -> list[Address]:
    return list(
        session.scalars(
            select(Address)
            .where(Address.user_id == user_id)
            .order_by(Address.created_at.desc(), Address.id)
            .limit(limit)
            .offset(offset)
        )
    )


def create_address(session: Session, user_id: UUID, request: AddressCreate) -> Address:
    begin_immediate(session)
    if request.is_default:
        session.query(Address).filter(Address.user_id == user_id).update(
            {Address.is_default: False}
        )
    address = Address(user_id=user_id, **request.model_dump())
    session.add(address)
    session.commit()
    session.refresh(address)
    return address


def update_address(
    session: Session,
    user_id: UUID,
    address_id: UUID,
    request: AddressCreate,
) -> Address:
    begin_immediate(session)
    address = session.scalar(
        select(Address).where(Address.id == address_id, Address.user_id == user_id)
    )
    if address is None:
        session.rollback()
        raise api_error(404, "not_found", "Address not found.")
    if request.is_default:
        session.query(Address).filter(Address.user_id == user_id).update(
            {Address.is_default: False}
        )
    for key, value in request.model_dump().items():
        setattr(address, key, value)
    session.commit()
    session.refresh(address)
    return address


def delete_address(session: Session, user_id: UUID, address_id: UUID) -> None:
    begin_immediate(session)
    address = session.scalar(
        select(Address).where(Address.id == address_id, Address.user_id == user_id)
    )
    if address is None:
        session.rollback()
        raise api_error(404, "not_found", "Address not found.")
    session.delete(address)
    session.commit()
