from collections.abc import Callable
from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import api_error
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token")
DbSession = Annotated[Session, Depends(get_db)]


def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    session: DbSession,
) -> User:
    try:
        user_id: UUID = decode_access_token(token)
    except (jwt.PyJWTError, ValueError, KeyError) as exc:
        raise api_error(401, "invalid_token", "Authentication is required.") from exc

    user = session.scalar(select(User).where(User.id == user_id))
    if user is None:
        raise api_error(401, "invalid_token", "Authentication is required.")
    if user.account_status == "blocked":
        raise api_error(403, "account_blocked", "This account is blocked.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_roles(*roles: str) -> Callable:
    def role_dependency(user: CurrentUser) -> User:
        if user.role not in roles:
            raise api_error(403, "forbidden", "This role cannot perform this action.")
        if user.account_status != "approved":
            raise api_error(
                403, "account_pending", "This account is awaiting approval."
            )
        return user

    return role_dependency
