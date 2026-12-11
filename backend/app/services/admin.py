from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import api_error
from app.core.security import hash_password
from app.db.session import begin_immediate
from app.models import (
    Category,
    DriverProfile,
    Inventory,
    Order,
    Product,
    User,
    VendorProfile,
)
from app.schemas.admin import (
    AdminProductWrite,
    AdminUserPage,
    AdminUserRead,
    CategoryWrite,
    SalesSummary,
    StaffCreate,
)
from app.schemas.catalog import CategoryPage, ProductPage, ProductRead
from app.schemas.money import format_minor_units
from app.services.vendor_products import _product_read


def list_users(
    session: Session,
    limit: int,
    offset: int,
    role: str | None,
    account_status: str | None,
) -> AdminUserPage:
    filters = []
    if role:
        filters.append(User.role == role)
    if account_status:
        filters.append(User.account_status == account_status)
    users = list(
        session.scalars(
            select(User)
            .where(*filters)
            .order_by(User.created_at.desc(), User.id)
            .limit(limit)
            .offset(offset)
        )
    )
    total = session.scalar(select(func.count()).select_from(User).where(*filters))
    return AdminUserPage(
        items=[AdminUserRead.model_validate(user) for user in users],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def create_staff(session: Session, request: StaffCreate) -> AdminUserRead:
    email = str(request.email).strip().lower()
    begin_immediate(session)
    if session.scalar(select(User.id).where(User.email == email)) is not None:
        session.rollback()
        raise api_error(
            409, "email_in_use", "An account with this email already exists."
        )
    user = User(
        email=email,
        password_hash=hash_password(request.password),
        name=request.name.strip(),
        phone=request.phone.strip(),
        role=request.role,
        account_status="approved",
    )
    session.add(user)
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise api_error(
            409, "email_in_use", "An account with this email already exists."
        ) from exc
    session.refresh(user)
    return AdminUserRead.model_validate(user)


def approve_user(session: Session, user_id: UUID) -> AdminUserRead:
    begin_immediate(session)
    user = session.get(User, user_id)
    if user is None:
        session.rollback()
        raise api_error(404, "not_found", "User not found.")
    if user.role not in {"vendor", "driver"} or user.account_status != "pending":
        session.rollback()
        raise api_error(
            409,
            "invalid_account_state",
            "Only pending vendors and drivers can be approved.",
        )
    user.account_status = "approved"
    if user.role == "vendor":
        profile = session.scalar(
            select(VendorProfile).where(VendorProfile.user_id == user.id)
        )
    else:
        profile = session.scalar(
            select(DriverProfile).where(DriverProfile.user_id == user.id)
        )
    if profile is None:
        session.rollback()
        raise api_error(
            409,
            "profile_missing",
            "The pending account has no required role profile.",
        )
    profile.approval_status = "approved"
    session.commit()
    session.refresh(user)
    return AdminUserRead.model_validate(user)


def block_user(
    session: Session,
    user_id: UUID,
    admin: User,
) -> AdminUserRead:
    begin_immediate(session)
    user = session.get(User, user_id)
    if user is None:
        session.rollback()
        raise api_error(404, "not_found", "User not found.")
    if user.id == admin.id:
        session.rollback()
        raise api_error(
            409, "self_block_forbidden", "An admin cannot block their own account."
        )
    user.account_status = "blocked"
    if user.role == "vendor":
        profile = session.scalar(
            select(VendorProfile).where(VendorProfile.user_id == user.id)
        )
    elif user.role == "driver":
        profile = session.scalar(
            select(DriverProfile).where(DriverProfile.user_id == user.id)
        )
    else:
        profile = None
    if profile is not None:
        profile.approval_status = "blocked"
    session.commit()
    session.refresh(user)
    return AdminUserRead.model_validate(user)


def list_admin_categories(session: Session, limit: int, offset: int) -> CategoryPage:
    categories = list(
        session.scalars(
            select(Category)
            .order_by(Category.name, Category.id)
            .limit(limit)
            .offset(offset)
        )
    )
    total = session.scalar(select(func.count()).select_from(Category))
    return CategoryPage(
        items=categories,
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def create_category(session: Session, request: CategoryWrite) -> Category:
    begin_immediate(session)
    category = Category(
        name=request.name.strip(),
        slug=request.slug,
        active=request.active,
    )
    session.add(category)
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise api_error(
            409, "category_conflict", "Category name or slug already exists."
        ) from exc
    session.refresh(category)
    return category


def update_category(
    session: Session, category_id: UUID, request: CategoryWrite
) -> Category:
    begin_immediate(session)
    category = session.get(Category, category_id)
    if category is None:
        session.rollback()
        raise api_error(404, "not_found", "Category not found.")
    category.name = request.name.strip()
    category.slug = request.slug
    category.active = request.active
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise api_error(
            409, "category_conflict", "Category name or slug already exists."
        ) from exc
    session.refresh(category)
    return category


def list_admin_products(session: Session, limit: int, offset: int) -> ProductPage:
    rows = session.execute(
        select(Product, Category, Inventory)
        .join(Category, Product.category_id == Category.id)
        .outerjoin(Inventory, Product.id == Inventory.product_id)
        .order_by(Product.name, Product.id)
        .limit(limit)
        .offset(offset)
    ).all()
    total = session.scalar(select(func.count()).select_from(Product))
    return ProductPage(
        items=[
            _product_read(product, category, inventory)
            for product, category, inventory in rows
        ],
        total=total or 0,
        limit=limit,
        offset=offset,
    )


def _admin_product(
    session: Session,
    request: AdminProductWrite,
    product: Product | None = None,
) -> ProductRead:
    vendor = session.get(VendorProfile, request.vendor_id)
    category = session.get(Category, request.category_id)
    if vendor is None or category is None:
        session.rollback()
        raise api_error(404, "not_found", "Vendor profile or category not found.")
    if product is None:
        product = Product(
            vendor_id=vendor.id,
            category_id=category.id,
            name=request.name.strip(),
            vendor_display_name=request.vendor_display_name.strip(),
            description=request.description.strip(),
            image_url=request.image_url.strip(),
            price_minor=int(Decimal(request.price) * 100),
            currency=get_settings().currency,
            active=request.active,
            low_stock_threshold=request.low_stock_threshold,
        )
        session.add(product)
        session.flush()
        inventory = Inventory(product_id=product.id, on_hand=0, reserved=0)
        session.add(inventory)
    else:
        product.vendor_id = vendor.id
        product.category_id = category.id
        product.name = request.name.strip()
        product.vendor_display_name = request.vendor_display_name.strip()
        product.description = request.description.strip()
        product.image_url = request.image_url.strip()
        product.price_minor = int(Decimal(request.price) * 100)
        product.active = request.active
        product.low_stock_threshold = request.low_stock_threshold
        inventory = session.get(Inventory, product.id)
    session.commit()
    session.refresh(product)
    if inventory is None:
        inventory = session.get(Inventory, product.id)
    return _product_read(product, category, inventory)


def create_admin_product(session: Session, request: AdminProductWrite) -> ProductRead:
    begin_immediate(session)
    return _admin_product(session, request)


def update_admin_product(
    session: Session,
    product_id: UUID,
    request: AdminProductWrite,
) -> ProductRead:
    begin_immediate(session)
    product = session.get(Product, product_id)
    if product is None:
        session.rollback()
        raise api_error(404, "not_found", "Product not found.")
    return _admin_product(session, request, product)


def sales_summary(session: Session) -> SalesSummary:
    delivered = session.scalar(
        select(func.count()).select_from(Order).where(Order.status == "delivered")
    )
    gross_minor = session.scalar(
        select(func.coalesce(func.sum(Order.total_minor), 0)).where(
            Order.status == "delivered"
        )
    )
    return SalesSummary(
        delivered_orders=delivered or 0,
        gross_sales=format_minor_units(gross_minor or 0),
        currency=get_settings().currency,
    )
