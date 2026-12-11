from functools import lru_cache
from typing import Literal

from pydantic import EmailStr, Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_SECRET_KEY = "development-only-change-me-use-a-long-random-key"
DEFAULT_WEBHOOK_SECRET = "development-webhook-secret-change-me-before-deploy"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Ecom 2026 API"
    app_env: Literal["development", "test", "production"] = "development"
    database_url: str = "sqlite:///./ecom2026.db"
    secret_key: str = DEFAULT_SECRET_KEY
    access_token_expire_minutes: int = Field(default=60, gt=0)
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    delivery_fee_minor_units: int = Field(default=40000, ge=0)
    currency: str = "DZD"
    webhook_secret: str = DEFAULT_WEBHOOK_SECRET
    webhook_timestamp_tolerance_seconds: int = Field(default=300, gt=0)
    demo_shopper_password: SecretStr | None = None
    demo_vendor_password: SecretStr | None = None
    demo_driver_password: SecretStr | None = None
    demo_warehouse_password: SecretStr | None = None
    demo_stock_manager_password: SecretStr | None = None
    demo_admin_password: SecretStr | None = None
    staff_name: str | None = None
    staff_email: EmailStr | None = None
    staff_phone: str = ""
    staff_password: SecretStr | None = None
    staff_role: Literal["warehouse", "stock_manager", "admin"] | None = None


@lru_cache
def get_settings() -> Settings:
    return Settings()
