import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind class names intelligently (clsx + tailwind-merge).
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/**
 * Format a numeric amount as a currency string.
 */
export function formatCurrency(
    amount: number,
    currency: string = "PKR",
    locale: string = "en-PK",
): string {
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);
}

/**
 * Format an ISO date string into a readable date.
 */
export function formatDate(
    date: string | Date | null | undefined,
    opts: Intl.DateTimeFormatOptions = { year: "numeric", month: "short", day: "numeric" },
): string {
    if (!date) return "—";
    const d = typeof date === "string" ? new Date(date) : date;
    return new Intl.DateTimeFormat("en-US", opts).format(d);
}

/**
 * Generate a stable session id for guest carts/wishlists (stored in localStorage).
 */
export function getOrCreateSessionId(): string {
    const KEY = "bk_session_id";
    let id = localStorage.getItem(KEY);
    if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem(KEY, id);
    }
    return id;
}

/**
 * Truncate text with an ellipsis.
 */
export function truncate(text: string, max: number): string {
    return text.length > max ? `${text.slice(0, max)}…` : text;
}

/**
 * Compute the discounted price of a product/variant.
 * Handles both explicit compare_at_price and global flash sale percentage seamlessly without double discounting.
 */
export function computeSalePrice(
    basePrice: number | string,
    compareAtPrice?: number | string | null,
    flashSaleConfig?: { is_active?: boolean; discount_percentage?: number } | null,
): { isOnSale: boolean; salePrice: number; compareAt: number | null; discountPercent: number } {
    const safeBasePrice = Math.max(0, Number(basePrice) || 0);
    const numCompareAt = compareAtPrice !== undefined && compareAtPrice !== null ? Number(compareAtPrice) : null;
    let effectiveCompareAt = numCompareAt && numCompareAt > safeBasePrice ? numCompareAt : null;
    let salePrice = safeBasePrice;

    const flashActive = Boolean(flashSaleConfig?.is_active) && (Number(flashSaleConfig?.discount_percentage) || 0) > 0;
    const flashPct = flashActive ? (Number(flashSaleConfig?.discount_percentage) || 0) : 0;

    if (flashActive && flashPct > 0) {
        const original = effectiveCompareAt ?? safeBasePrice;
        const calculatedFlashPrice = Math.round(original * ((100 - flashPct) / 100));
        salePrice = Math.max(0, Math.min(safeBasePrice, calculatedFlashPrice));
        effectiveCompareAt = original;
    }

    if (effectiveCompareAt && effectiveCompareAt > salePrice && effectiveCompareAt > 0) {
        const discountPercent = Math.round(((effectiveCompareAt - salePrice) / effectiveCompareAt) * 100);
        return {
            isOnSale: true,
            salePrice,
            compareAt: effectiveCompareAt,
            discountPercent,
        };
    }

    return {
        isOnSale: false,
        salePrice: safeBasePrice,
        compareAt: effectiveCompareAt,
        discountPercent: 0,
    };
}

export interface VariantPriceLike {
    name?: string | null;
    price?: number | null;
    compare_at_price?: number | null;
    stock_quantity?: number | null;
    is_active?: boolean | null;
    deleted_at?: string | null;
}

export function isCustomVariantName(name?: string | null): boolean {
    if (!name) return false;
    const trimmed = name.trim().toLowerCase();
    return trimmed !== "" && trimmed !== "default" && trimmed !== "standard";
}

/**
 * Resolves a consistent basePrice + compareAtPrice across ProductCard, QuickView, and ProductPage.
 * Prevents hidden default ("Standard") variants or typoed single-variant prices (e.g. 1100 vs 11000)
 * from diverging from the catalog card price.
 */
export function resolveEffectiveVariantPricing(
    productBasePrice: number | string,
    productCompareAtPrice: number | string | null | undefined,
    variants: VariantPriceLike[] | null | undefined,
    selectedVariant?: VariantPriceLike | null,
): { basePrice: number; compareAtPrice: number | null } {
    const safeProductBase = Math.max(0, Number(productBasePrice) || 0);
    const safeProductCompare =
        productCompareAtPrice !== undefined && productCompareAtPrice !== null && Number(productCompareAtPrice) > 0
            ? Number(productCompareAtPrice)
            : null;

    const activeVariants = (variants ?? []).filter((v) => v && v.is_active !== false && !v.deleted_at);
    const customVariants = activeVariants.filter((v) => isCustomVariantName(v.name));
    const targetVariant = selectedVariant ?? (customVariants.length > 0 ? customVariants[0] : activeVariants[0]) ?? null;

    if (!targetVariant) {
        return { basePrice: safeProductBase, compareAtPrice: safeProductCompare };
    }

    const vPrice = Number(targetVariant.price) || 0;
    const vCompare =
        targetVariant.compare_at_price !== undefined && targetVariant.compare_at_price !== null && Number(targetVariant.compare_at_price) > 0
            ? Number(targetVariant.compare_at_price)
            : safeProductCompare;

    // Hidden default ("Standard"/"Default") single variant should never override product.base_price
    if (customVariants.length === 0 && !isCustomVariantName(targetVariant.name)) {
        return { basePrice: safeProductBase, compareAtPrice: safeProductCompare };
    }

    // Guard against obvious 10x data-entry typos when variant price is < 25% of product base price
    if (vPrice <= 0 || (safeProductBase > 0 && vPrice < safeProductBase * 0.25 && activeVariants.length === 1)) {
        return { basePrice: safeProductBase, compareAtPrice: safeProductCompare };
    }

    return {
        basePrice: vPrice,
        compareAtPrice: vCompare,
    };
}

/**
 * Sleep helper (for demos / loading states).
 */
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Build a query string from a params object.
 */
export function buildQueryString(params: Record<string, string | number | undefined | null>): string {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            sp.set(key, String(value));
        }
    });
    const qs = sp.toString();
    return qs ? `?${qs}` : "";
}
