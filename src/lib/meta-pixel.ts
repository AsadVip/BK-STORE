import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const META_PIXEL_ID = "4588120094838819";

declare global {
    interface Window {
        fbq?: (...args: unknown[]) => void;
    }
}

export interface MetaPixelContentItem {
    id: string;
    quantity: number;
    item_price?: number;
}

// Initialized with the initial document URL because index.html already fires the first PageView.
let lastTrackedPath: string | null =
    typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : null;

function callFbq(...args: unknown[]) {
    if (typeof window !== "undefined" && typeof window.fbq === "function") {
        window.fbq(...args);
    }
}

/**
 * Tracks Meta Pixel `PageView` events on React Router SPA navigations
 * without duplicating the initial PageView fired by index.html (and safe under StrictMode).
 */
export function useMetaPixelPageView() {
    const location = useLocation();

    useEffect(() => {
        const currentPath = `${location.pathname}${location.search}`;
        if (lastTrackedPath === currentPath) {
            return;
        }
        lastTrackedPath = currentPath;
        callFbq("track", "PageView");
    }, [location.pathname, location.search]);
}

/** Track `ViewContent` when a user views a product page or quick-view modal. */
export function trackMetaViewContent(params: {
    id: string;
    name: string;
    price: number;
    category?: string | null;
}) {
    callFbq("track", "ViewContent", {
        content_ids: [params.id],
        content_name: params.name,
        content_category: params.category || undefined,
        content_type: "product",
        value: Number(params.price) || 0,
        currency: "PKR",
    });
}

/** Track `AddToCart` when a user adds a product or buys now. */
export function trackMetaAddToCart(params: {
    id: string;
    name: string;
    unitPrice: number;
    quantity: number;
}) {
    const qty = Math.max(1, Number(params.quantity) || 1);
    const price = Number(params.unitPrice) || 0;
    callFbq("track", "AddToCart", {
        content_ids: [params.id],
        content_name: params.name,
        content_type: "product",
        contents: [{ id: params.id, quantity: qty, item_price: price }],
        value: price * qty,
        currency: "PKR",
    });
}

/** Track `InitiateCheckout` when a user enters the checkout page. */
export function trackMetaInitiateCheckout(params: {
    items: Array<{ product_id: string; quantity: number; unit_price: number }>;
    total: number;
}) {
    if (!params.items.length) return;
    const contents: MetaPixelContentItem[] = params.items.map((item) => ({
        id: item.product_id,
        quantity: item.quantity,
        item_price: item.unit_price,
    }));
    callFbq("track", "InitiateCheckout", {
        content_ids: params.items.map((i) => i.product_id),
        contents,
        num_items: params.items.reduce((sum, i) => sum + i.quantity, 0),
        value: Number(params.total) || 0,
        currency: "PKR",
    });
}

/** Track `Purchase` when an order is successfully placed. */
export function trackMetaPurchase(params: {
    orderNumber: string;
    items: Array<{ product_id: string; quantity: number; unit_price: number }>;
    total: number;
}) {
    const contents: MetaPixelContentItem[] = params.items.map((item) => ({
        id: item.product_id,
        quantity: item.quantity,
        item_price: item.unit_price,
    }));
    callFbq(
        "track",
        "Purchase",
        {
            content_ids: params.items.map((i) => i.product_id),
            contents,
            content_type: "product",
            num_items: params.items.reduce((sum, i) => sum + i.quantity, 0),
            value: Number(params.total) || 0,
            currency: "PKR",
            order_id: params.orderNumber,
        },
        { eventID: params.orderNumber },
    );
}

/** Track `Search` when a user searches the catalog. */
export function trackMetaSearch(searchString: string) {
    const q = searchString.trim();
    if (!q) return;
    callFbq("track", "Search", {
        search_string: q,
    });
}

/** Track `Contact` when a user clicks Order on WhatsApp. */
export function trackMetaContact() {
    callFbq("track", "Contact");
}
