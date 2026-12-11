from app.core.config import get_settings
from app.db.session import SessionLocal
from app.schemas.admin import StaffCreate
from app.services.admin import create_staff


def main() -> None:
    settings = get_settings()
    if (
        settings.staff_name is None
        or settings.staff_email is None
        or settings.staff_password is None
        or settings.staff_role is None
    ):
        raise RuntimeError(
            "Set STAFF_NAME, STAFF_EMAIL, STAFF_PASSWORD and STAFF_ROLE in the environment or .env."
        )
    request = StaffCreate(
        name=settings.staff_name,
        email=settings.staff_email,
        password=settings.staff_password.get_secret_value(),
        role=settings.staff_role,
        phone=settings.staff_phone,
    )
    with SessionLocal() as session:
        user = create_staff(session, request)
    print(f"Created {user.role} account {user.email} ({user.id}).")


if __name__ == "__main__":
    main()
