from __future__ import annotations

from uuid import NAMESPACE_URL, uuid5

from sqlalchemy import select

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import SessionLocal, begin_immediate
from app.models import (
    Category,
    DriverProfile,
    Inventory,
    Product,
    StockMovement,
    User,
    VendorProfile,
)

CATEGORIES = [
    ("alimentation", "Alimentation"),
    ("maison", "Maison"),
    ("beaute", "Beauté"),
    ("electronique", "Électronique"),
    ("mode", "Mode"),
]

PRODUCT_NAMES = [
    ("Huile d’olive 1L", "alimentation", 1650, 12),
    ("Miel pur 500g", "alimentation", 2200, 3),
    ("Café torréfié", "alimentation", 980, 0),
    ("Farine complète", "alimentation", 450, 24),
    ("Lampe de table", "maison", 3200, 8),
    ("Set de couverts", "maison", 2800, 2),
    ("Plaid coton", "maison", 3900, 15),
    ("Panier en osier", "maison", 2100, 0),
    ("Savon naturel", "beaute", 600, 20),
    ("Crème hydratante", "beaute", 1450, 5),
    ("Huile essentielle", "beaute", 850, 18),
    ("Peigne artisanal", "beaute", 700, 9),
    ("Chargeur rapide", "electronique", 2400, 7),
    ("Écouteurs sans fil", "electronique", 5600, 4),
    ("Sac cabas", "mode", 1800, 11),
    ("Chèche tissé", "mode", 2600, 1),
]
VENDOR_NAMES = ["Atelier Atlas", "Maison Dzair", "Les Vergers du Sud"]

DEMO_ACCOUNTS = [
    ("shopper", "client@demo.test", "Amine Client", "approved"),
    ("vendor", "vendeur@demo.test", "Vendeur Démo", "pending"),
    ("driver", "livreur@demo.test", "Yacine Livreur", "pending"),
    ("warehouse", "magasin@demo.test", "Sara Magasin", "approved"),
    ("stock_manager", "stock@demo.test", "Nabil Stock", "approved"),
    ("admin", "admin@demo.test", "Lina Admin", "approved"),
]


def deterministic_id(kind: str, name: str) -> str:
    return str(uuid5(NAMESPACE_URL, f"ecom2026:{kind}:{name}"))


def required_password(role: str) -> str:
    setting = getattr(get_settings(), f"demo_{role}_password")
    if setting is None:
        raise RuntimeError(
            f"Set DEMO_{role.upper()}_PASSWORD before running the development seed."
        )
    return setting.get_secret_value()


def seed() -> None:
    if get_settings().app_env != "development":
        raise RuntimeError("The demo seed is available only in development.")

    with SessionLocal() as session:
        begin_immediate(session)

        for role, email, name, status in DEMO_ACCOUNTS:
            user = session.scalar(select(User).where(User.email == email))
            if user is None:
                user = User(
                    id=uuid5(NAMESPACE_URL, f"ecom2026:demo:{role}"),
                    email=email,
                    password_hash=hash_password(required_password(role)),
                    name=name,
                    phone="0555000000",
                    role=role,
                    account_status=status,
                )
                session.add(user)
                session.flush()
            elif user.role != role:
                raise RuntimeError(
                    f"Demo email {email} is already assigned another role."
                )

            if role == "vendor":
                profile = session.scalar(
                    select(VendorProfile).where(VendorProfile.user_id == user.id)
                )
                if profile is None:
                    session.add(
                        VendorProfile(
                            user_id=user.id,
                            approval_status=status,
                            pickup_address="Alger",
                        )
                    )
            elif role == "driver":
                profile = session.scalar(
                    select(DriverProfile).where(DriverProfile.user_id == user.id)
                )
                if profile is None:
                    session.add(
                        DriverProfile(
                            user_id=user.id,
                            approval_status=status,
                            available=True,
                        )
                    )

        session.flush()
        vendor_user = session.scalar(
            select(User).where(User.email == "vendeur@demo.test")
        )
        vendor = session.scalar(
            select(VendorProfile).where(VendorProfile.user_id == vendor_user.id)
        )

        categories_by_slug: dict[str, Category] = {}
        for slug, name in CATEGORIES:
            category = session.scalar(select(Category).where(Category.slug == slug))
            if category is None:
                category = Category(
                    id=uuid5(NAMESPACE_URL, f"ecom2026:category:{slug}"),
                    slug=slug,
                    name=name,
                    active=True,
                )
                session.add(category)
                session.flush()
            categories_by_slug[slug] = category

        for index, (name, category_slug, price_dzd, initial_stock) in enumerate(
            PRODUCT_NAMES
        ):
            product_id = uuid5(NAMESPACE_URL, f"ecom2026:product:p{index + 1}")
            product = session.get(Product, product_id)
            if product is None:
                product = Product(
                    id=product_id,
                    vendor_id=vendor.id,
                    category_id=categories_by_slug[category_slug].id,
                    name=name,
                    vendor_display_name=VENDOR_NAMES[index % len(VENDOR_NAMES)],
                    description="Produit sélectionné avec soin auprès d’une boutique locale.",
                    image_url="/placeholder.svg",
                    price_minor=price_dzd * 100,
                    currency="DZD",
                    active=True,
                    low_stock_threshold=5,
                )
                session.add(product)
                session.flush()
            else:
                product.name = name
                product.category_id = categories_by_slug[category_slug].id
                product.vendor_display_name = VENDOR_NAMES[index % len(VENDOR_NAMES)]
                product.description = (
                    "Produit sélectionné avec soin auprès d’une boutique locale."
                )
                product.image_url = "/placeholder.svg"
                product.price_minor = price_dzd * 100
                product.active = True
                product.low_stock_threshold = 5

            inventory = session.get(Inventory, product_id)
            if inventory is None:
                inventory = Inventory(
                    product_id=product_id,
                    on_hand=initial_stock,
                    reserved=0,
                )
                session.add(inventory)
                if initial_stock:
                    session.add(
                        StockMovement(
                            product_id=product_id,
                            changed_by=None,
                            quantity_delta=initial_stock,
                            reason="Initial seed stock",
                        )
                    )
            else:
                delta = initial_stock - inventory.on_hand
                if initial_stock < inventory.reserved:
                    raise RuntimeError(
                        f"Seed stock for {name} is below its currently reserved quantity."
                    )
                if delta:
                    inventory.on_hand = initial_stock
                    session.add(
                        StockMovement(
                            product_id=product_id,
                            changed_by=None,
                            quantity_delta=delta,
                            reason="Seed stock synchronization",
                        )
                    )

        session.commit()


if __name__ == "__main__":
    seed()
