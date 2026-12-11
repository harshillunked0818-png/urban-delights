function toIso(value: any): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export function rowToOrder(row: any) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    orderType: row.order_type,
    tableNumber: row.table_number ?? undefined,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    deliveryAddress: row.delivery_address ?? undefined,
    items: row.items ?? [],
    subtotal: Number(row.subtotal),
    tax: Number(row.tax),
    deliveryFee: Number(row.delivery_fee),
    discount: Number(row.discount),
    total: Number(row.total),
    status: row.status,
    createdAt: toIso(row.created_at),
    estimatedMinutes: row.estimated_minutes,
    notes: row.notes ?? undefined,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    paymentId: row.payment_id ?? undefined,
    claimedAt: toIso(row.claimed_at),
    paidAt: toIso(row.paid_at),
    paidToUpiId: row.paid_to_upi_id ?? undefined,
    paymentVerifiedByOwner: row.payment_verified_by_owner,
  };
}

/**
 * Stripped view safe to return to unauthenticated callers: order status,
 * items and totals only — never customer PII or payment references.
 */
export function rowToPublicOrder(row: any) {
  // Strip free-text fields (specialInstructions can contain gate codes,
  // landmarks, alternate phone numbers) — public callers only need
  // name/price/quantity/options.
  const items = (Array.isArray(row.items) ? row.items : []).map((item: any) => {
    const { specialInstructions: _stripped, ...rest } = item ?? {};
    return rest;
  });
  return {
    id: row.id,
    orderNumber: row.order_number,
    orderType: row.order_type,
    tableNumber: row.table_number ?? undefined,
    items,
    subtotal: Number(row.subtotal),
    tax: Number(row.tax),
    deliveryFee: Number(row.delivery_fee),
    discount: Number(row.discount),
    total: Number(row.total),
    status: row.status,
    createdAt: toIso(row.created_at),
    estimatedMinutes: row.estimated_minutes,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
  };
}

export function rowToWaiterCall(row: any) {
  return {
    id: row.id,
    tableNumber: row.table_number,
    type: row.type,
    message: row.message ?? undefined,
    timestamp: toIso(row.created_at),
    resolved: row.resolved,
  };
}

/** DB row → client MenuItem shape (plus owner-only status/sortOrder). */
export function rowToMenuItem(row: any) {
  return {
    id: row.id,
    name: row.name,
    hindiName: row.hindi_name ?? undefined,
    category: row.category,
    price: Number(row.price),
    description: row.description ?? "",
    image: row.image ?? "",
    isVeg: row.is_veg,
    isJainAvailable: row.is_jain_available,
    spiceLevel: row.spice_level,
    isChefSpecial: row.is_chef_special,
    isBestSeller: row.is_best_seller,
    prepTimeMinutes: row.prep_time_minutes,
    calories: row.calories ?? undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    options: Array.isArray(row.options) ? row.options : undefined,
    status: row.status,
    sortOrder: row.sort_order,
  };
}

export function rowToSettings(row: any, full: boolean) {
  // Public view (full=false): only what customers need to pay — business
  // name, UPI ID, bank name, scanner and accepted methods. The owner's
  // personal phone, account-holder name and settlement note are never
  // exposed to anonymous visitors.
  const base = {
    businessName: row.business_name,
    upiId: row.upi_id,
    bankName: row.bank_name,
    scannerImageUrl: row.scanner_image_url || "",
    acceptUpi: row.accept_upi,
    acceptCash: row.accept_cash,
    acceptCardAtCounter: row.accept_card_at_counter,
  };
  if (!full) return base;
  return {
    ...base,
    accountHolderName: row.account_holder_name,
    accountNumber: row.account_number,
    ifsc: row.ifsc,
    ownerPhone: row.owner_phone,
    settlementNote: row.settlement_note,
  };
}
