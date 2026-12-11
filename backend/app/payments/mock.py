from uuid import UUID, uuid4


class MockPaymentProvider:
    def create_payment_intent(
        self,
        payment_id: UUID,
        amount_minor: int,
        currency: str,
    ) -> str:
        return f"mock_{payment_id.hex}_{amount_minor}_{currency}_{uuid4().hex[:12]}"
