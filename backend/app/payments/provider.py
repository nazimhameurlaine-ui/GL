from typing import Protocol
from uuid import UUID


class PaymentProviderError(Exception):
    pass


class PaymentProvider(Protocol):
    def create_payment_intent(
        self,
        payment_id: UUID,
        amount_minor: int,
        currency: str,
    ) -> str: ...
