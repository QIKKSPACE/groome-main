export interface PriceableProduct {
  price?: number | string | null;
  selling_price?: number | string | null;
  customer_final_price?: number | string | null;
  customer_facing_price?: number | string | null;
  mall_id?: string | number | null;
  mall_name?: string | null;
  is_mall_product?: boolean | null;
}

export interface ResolvedProductPricing {
  isMallProduct: boolean;
  /** Actual payable selling price (customer_final_price for mall, selling_price for normal). */
  sellingPrice: number;
  /** Strikethrough MRP (customer_facing_price for mall when > sellingPrice, otherwise null). */
  mrpPrice: number | null;
  /** Customer saving in currency units (mrpPrice - sellingPrice, or 0). */
  savingsAmount: number;
  /** Customer saving percentage rounded to integer (0 when no MRP discount). */
  savingsPercent: number;
}

function toValidNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Resolves display and cart pricing uniformly for both mall products and normal products.
 */
export function resolveProductPricing(
  product: PriceableProduct | null | undefined,
  options?: { forceMall?: boolean }
): ResolvedProductPricing {
  if (!product) {
    return {
      isMallProduct: Boolean(options?.forceMall),
      sellingPrice: 0,
      mrpPrice: null,
      savingsAmount: 0,
      savingsPercent: 0,
    };
  }

  const finalPrice = toValidNumber(product.customer_final_price);
  const facingPrice = toValidNumber(product.customer_facing_price);
  const hasMallIndicator = Boolean(
    options?.forceMall ||
      product.is_mall_product ||
      product.mall_id ||
      product.mall_name
  );

  const isMallProduct = hasMallIndicator || finalPrice !== null;

  if (isMallProduct) {
    const sellingPrice =
      finalPrice ??
      toValidNumber(product.selling_price) ??
      toValidNumber(product.price) ??
      0;

    const mrpPrice =
      facingPrice !== null && facingPrice > sellingPrice ? facingPrice : null;

    const savingsAmount = mrpPrice !== null ? mrpPrice - sellingPrice : 0;
    const savingsPercent =
      mrpPrice !== null && mrpPrice > 0
        ? Math.round((savingsAmount / mrpPrice) * 100)
        : 0;

    return {
      isMallProduct: true,
      sellingPrice,
      mrpPrice,
      savingsAmount,
      savingsPercent,
    };
  }

  const sellingPrice =
    toValidNumber(product.selling_price) ?? toValidNumber(product.price) ?? 0;

  return {
    isMallProduct: false,
    sellingPrice,
    mrpPrice: null,
    savingsAmount: 0,
    savingsPercent: 0,
  };
}
