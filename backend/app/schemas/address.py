from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class AddressCreate(BaseModel):
    label: str = Field(default="Adresse", min_length=1, max_length=80)
    recipient_name: str = Field(min_length=1, max_length=160)
    phone: str = Field(min_length=1, max_length=40)
    address_text: str = Field(min_length=8, max_length=2000)
    city: str = Field(default="", max_length=120)
    postal_code: str = Field(default="", max_length=24)
    is_default: bool = False


class AddressRead(AddressCreate):
    model_config = ConfigDict(from_attributes=True)

    id: UUID


class AddressPage(BaseModel):
    items: list[AddressRead]
    limit: int
    offset: int
