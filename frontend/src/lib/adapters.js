export function toUser(user) {
  return {
    ...user,
    role: user.role === "stock_manager" ? "stock" : user.role,
  };
}

export function toCategory(category) {
  return { id: category.slug, apiId: category.id, name: category.name };
}

export function toProduct(product) {
  return {
    id: product.id,
    name: product.name,
    vendor: product.vendor,
    categoryId: product.category_slug,
    categoryName: product.category_name,
    price: Number(product.price),
    stock: product.available,
    lowStock: product.low_stock,
    image: product.image || "/placeholder.svg",
    description: product.description,
  };
}

export function toOrder(order) {
  return {
    id: order.id,
    customer: order.customer,
    address: order.address,
    status: order.status,
    items: order.items.map((item) => ({
      productId: item.product_id,
      productName: item.product_name,
      quantity: item.quantity,
      unitPrice: Number(item.unit_price),
      lineTotal: Number(item.line_total),
    })),
    subtotal: Number(order.subtotal),
    fee: Number(order.fee),
    total: Number(order.total),
    paymentMethod: order.payment.method,
    paymentStatus: order.payment.status,
    paymentId: order.payment.id,
    paymentReference: order.payment.provider_reference,
    driverId: order.driver_id,
    plannedDate: order.planned_date,
    createdAt: order.created_at,
    statusHistory: [],
  };
}

export function toDelivery(delivery) {
  return { ...toOrder(delivery.order), deliveryId: delivery.id };
}

export function toStockLevel(level) {
  return {
    productId: level.product_id,
    name: level.product_name,
    categoryName: level.category_name,
    stock: level.on_hand,
    available: level.available,
    reserved: level.reserved,
    lowStock: level.low_stock_threshold,
  };
}

export function toMovement(movement) {
  return {
    id: movement.id,
    productId: movement.product_id,
    productName: movement.product_name,
    quantity: movement.quantity_delta,
    reason: movement.reason,
    date: movement.created_at,
    author: movement.author,
  };
}
