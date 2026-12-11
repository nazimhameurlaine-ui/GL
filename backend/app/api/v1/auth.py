from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm

from app.core.dependencies import CurrentUser, DbSession
from app.schemas.auth import RegisterRequest, TokenUserRead, UserRead
from app.services.auth import issue_token, register_user

router = APIRouter(tags=["auth"])


@router.post(
    "/auth/register",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
)
def register(request: RegisterRequest, session: DbSession) -> UserRead:
    return register_user(session, request)


@router.post("/auth/token", response_model=TokenUserRead)
def login(
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
    session: DbSession,
) -> TokenUserRead:
    token, user = issue_token(session, form.username, form.password)
    return TokenUserRead(access_token=token, user=UserRead.model_validate(user))


@router.get("/me", response_model=UserRead)
def get_profile(user: CurrentUser) -> UserRead:
    return user
