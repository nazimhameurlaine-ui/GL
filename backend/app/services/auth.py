from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import api_error
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import begin_immediate
from app.models import Address, DriverProfile, User, VendorProfile
from app.schemas.auth import RegisterRequest


def register_user(session: Session, request: RegisterRequest) -> User:
    email = str(request.email).strip().lower()
    begin_immediate(session)
    if session.scalar(select(User.id).where(User.email == email)) is not None:
        session.rollback()
        raise api_error(
            409, "email_in_use", "An account with this email already exists."
        )

    status = "approved" if request.role == "shopper" else "pending"
    user = User(
        email=email,
        password_hash=hash_password(request.password),
        name=request.name.strip(),
        phone=request.phone.strip(),
        role=request.role,
        account_status=status,
    )
    session.add(user)
    session.flush()

    if request.role == "vendor":
        session.add(
            VendorProfile(
                user_id=user.id,
                approval_status="pending",
                pickup_address=request.address.strip(),
            )
        )
    elif request.role == "driver":
        session.add(
            DriverProfile(
                user_id=user.id,
                approval_status="pending",
            )
        )
        session.add(
            Address(
                user_id=user.id,
                label="Adresse",
                recipient_name=user.name,
                phone=user.phone,
                address_text=request.address.strip(),
            )
        )
    else:
        session.add(
            Address(
                user_id=user.id,
                label="Adresse",
                recipient_name=user.name,
                phone=user.phone,
                address_text=request.address.strip(),
                is_default=True,
            )
        )
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise api_error(
            409, "email_in_use", "An account with this email already exists."
        ) from exc
    session.refresh(user)
    return user


def issue_token(session: Session, email: str, password: str) -> tuple[str, User]:
    user = session.scalar(select(User).where(User.email == email.strip().lower()))
    if user is None or not verify_password(password, user.password_hash):
        raise api_error(401, "invalid_credentials", "Email or password is incorrect.")
    if user.account_status == "blocked":
        raise api_error(403, "account_blocked", "This account is blocked.")
    return create_access_token(user.id), user
