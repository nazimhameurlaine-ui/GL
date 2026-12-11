from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import api_error
from app.db.session import begin_immediate
from app.models import Category, Inventory, Product, User, VendorProfile
from app.schemas.catalog import ProductPage, ProductRead
from app.schemas.money import format_minor_units
from app.schemas.vendor import VendorProductWrite


def _vendor_id(session: Session, user_id: UUID) -> UUID:
    vendor_id = session.scalar(
        select(VendorProfile.id).where(VendorProfile.user_id == user_id)
    )
    if vendor_id is None:
        raise api_error(404, "not_found", "Vendor profile not found.")
    return vendor_id


def _product_read(
    product: Product,
    category: Category,
    inventory: Inventory | None,
) -> ProductRead:
    on_hand = inventory.on_hand if inventory else 0
    reserved = inventory.reserved if inventory else 0
    return ProductRead(
        id=product.id,
        name=product.name,
        vendor=product.vendor_display_name,
        category_id=category.id,
        category_slug=category.slug,
        category_name=category.name,
        price=format_minor_units(product.price_minor),
        currency=product.currency,
        stock=on_hand,
        available=on_hand - reserved,
        low_stock=product.low_stock_threshold,
        image=product.image_url,
        description=product.description,
        active=product.active,
    )


def list_vendor_products(
    session: Session, user_id: UUID, limit: int, offset: int
) -> ProductPage:
    vendor_id = _vendor_id(session, user_id)
    query = (
        select(Product, Category, Inventory)
        .join(Category, Product.category_id == Category.id)
        .outerjoin(Inventory, Product.id == Inventory.product_id)
        .where(Product.vendor_id == vendor_id)
    )
    rows = session.execute(
        query.order_by(Product.name, Product.id).limit(limit).offset(offset)
    ).all()
    total = session.scalar(
        select(func.count()).select_from(Product).where(Product.vendor_id == vendor_id)
    )
    return ProductPage(
        items=[
            _product_read(product, category, inventory)
            for product, category, inventory in rows
        ],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def create_vendor_product(
    session: Session,
    user: User,
    request: VendorProductWrite,
) -> ProductRead:
    begin_immediate(session)
    vendor_id = _vendor_id(session, user.id)
    category = session.get(Category, request.category_id)
    if category is None or not category.active:
        session.rollback()
        raise api_error(404, "not_found", "Active category not found.")
    product = Product(
        vendor_id=vendor_id,
        category_id=category.id,
        name=request.name.strip(),
        vendor_display_name=user.name,
        description=request.description.strip(),
        image_url=request.image_url.strip(),
        price_minor=int(Decimal(request.price) * 100),
        currency="DZD",
        active=request.active,
        low_stock_threshold=request.low_stock_threshold,
    )
    session.add(product)
    session.flush()
    inventory = Inventory(product_id=product.id, on_hand=0, reserved=0)
    session.add(inventory)
    session.commit()
    session.refresh(product)
    return _product_read(product, category, inventory)


def update_vendor_product(
    session: Session,
    user: User,
    product_id: UUID,
    request: VendorProductWrite,
) -> ProductRead:
    begin_immediate(session)
    vendor_id = _vendor_id(session, user.id)
    product = session.scalar(
        select(Product).where(
            Product.id == product_id,
            Product.vendor_id == vendor_id,
        )
    )
    if product is None:
        session.rollback()
        raise api_error(404, "not_found", "Product not found.")
    category = session.get(Category, request.category_id)
    if category is None or not category.active:
        session.rollback()
        raise api_error(404, "not_found", "Active category not found.")
    product.category_id = category.id
    product.name = request.name.strip()
    product.vendor_display_name = user.name
    product.description = request.description.strip()
    product.image_url = request.image_url.strip()
    product.price_minor = int(Decimal(request.price) * 100)
    product.active = request.active
    product.low_stock_threshold = request.low_stock_threshold
    session.commit()
    session.refresh(product)
    inventory = session.get(Inventory, product.id)
    return _product_read(product, category, inventory)
