from uuid import UUID

from fastapi import APIRouter, Query, Response, status

from app.core.dependencies import CurrentUser, DbSession
from app.schemas.address import AddressCreate, AddressPage, AddressRead
from app.services.addresses import (
    create_address,
    delete_address,
    list_addresses,
    update_address,
)

router = APIRouter(prefix="/me/addresses", tags=["addresses"])


@router.get("", response_model=AddressPage)
def get_addresses(
    user: CurrentUser,
    session: DbSession,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> AddressPage:
    return AddressPage(
        items=list_addresses(session, user.id, limit, offset),
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=AddressRead, status_code=status.HTTP_201_CREATED)
def post_address(
    request: AddressCreate, user: CurrentUser, session: DbSession
) -> AddressRead:
    return create_address(session, user.id, request)


@router.put("/{address_id}", response_model=AddressRead)
def put_address(
    address_id: UUID,
    request: AddressCreate,
    user: CurrentUser,
    session: DbSession,
) -> AddressRead:
    return update_address(session, user.id, address_id, request)


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_address(address_id: UUID, user: CurrentUser, session: DbSession) -> Response:
    delete_address(session, user.id, address_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
