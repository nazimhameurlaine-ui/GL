from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.errors import api_error
from app.models import Category, Inventory, Product
from app.schemas.catalog import CategoryPage, ProductPage, ProductRead
from app.schemas.money import format_minor_units


def list_categories(session: Session, limit: int, offset: int) -> CategoryPage:
    statement = (
        select(Category)
        .where(Category.active.is_(True))
        .order_by(Category.name, Category.id)
        .limit(limit)
        .offset(offset)
    )
    categories = list(session.scalars(statement))
    total = session.scalar(
        select(func.count()).select_from(Category).where(Category.active.is_(True))
    )
    return CategoryPage(
        items=categories,
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def _product_row(session: Session, product_id: UUID):
    return session.execute(
        select(Product, Category, Inventory)
        .join(Category, Product.category_id == Category.id)
        .outerjoin(Inventory, Product.id == Inventory.product_id)
        .where(
            Product.id == product_id,
            Product.active.is_(True),
            Category.active.is_(True),
        )
    ).first()


def _product_schema(product: Product, category: Category, inventory: Inventory | None):
    on_hand = inventory.on_hand if inventory is not None else 0
    reserved = inventory.reserved if inventory is not None else 0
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


def list_products(
    session: Session,
    limit: int,
    offset: int,
    search: str | None,
    category_slug: str | None,
) -> ProductPage:
    filters = [Product.active.is_(True), Category.active.is_(True)]
    if category_slug:
        filters.append(Category.slug == category_slug)
    if search:
        term = f"%{search.strip()}%"
        filters.append(
            or_(
                Product.name.ilike(term),
                Product.description.ilike(term),
                Product.vendor_display_name.ilike(term),
            )
        )
    query = (
        select(Product, Category, Inventory)
        .join(Category, Product.category_id == Category.id)
        .outerjoin(Inventory, Product.id == Inventory.product_id)
        .where(*filters)
    )
    rows = session.execute(
        query.order_by(Product.name, Product.id).limit(limit).offset(offset)
    ).all()
    total = session.scalar(
        select(func.count())
        .select_from(Product)
        .join(Category, Product.category_id == Category.id)
        .where(*filters)
    )
    return ProductPage(
        items=[
            _product_schema(product, category, inventory)
            for product, category, inventory in rows
        ],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def get_product(session: Session, product_id: UUID) -> ProductRead:
    row = _product_row(session, product_id)
    if row is None:
        raise api_error(404, "not_found", "Product not found.")
    product, category, inventory = row
    return _product_schema(product, category, inventory)
