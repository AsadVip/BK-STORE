import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const META_PIXEL_ID = "4588120094838819";
const CAPI_ENDPOINT = "/.netlify/functions/meta-capi";

declare global {
    interface Window {
        fbq?: (...args: unknown[]) => void;
        __metaInitialPageViewId?: string;
        __metaInitialPageViewSentCapi?: boolean;
    }
}

export interface MetaPixelContentItem {
    id: string;
    quantity: number;
    item_price?: number;
}

export interface MetaUserContext {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    city?: string;
    country?: string;
    externalId?: string;
}

// Initialized with the initial document URL because index.html already fires the first browser PageView.
let lastTrackedPath: string | null =
    typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : null;

let lastSearchKey = "";
let lastSearchAt = 0;

function generateEventId(prefix: string): string {
    const rand = Math.random().toString(36).slice(2, 10);
    return `${prefix}_${Date.now()}_${rand}`;
}

function getCookie(name: string): string | undefined {
    if (typeof document === "undefined") return undefined;
    const prefix = `${name}=`;
    for (const part of document.cookie.split(";")) {
        const trimmed = part.trim();
        if (trimmed.startsWith(prefix)) {
            return decodeURIComponent(trimmed.slice(prefix.length));
        }
    }
    return undefined;
}

function getFbc(): string | undefined {
    const cookieVal = getCookie("_fbc");
    if (cookieVal) return cookieVal;
    if (typeof window === "undefined") return undefined;
    const fbclid = new URLSearchParams(window.location.search).get("fbclid");
    if (!fbclid) return undefined;
    return `fb.1.${Date.now()}.${fbclid}`;
}

function callFbq(
    eventName: string,
    params?: Record<string, unknown>,
    options?: { eventID?: string },
) {
    if (typeof window === "undefined" || typeof window.fbq !== "function") return;
    if (params && options) {
        window.fbq("track", eventName, params, options);
    } else if (params) {
        window.fbq("track", eventName, params);
    } else if (options) {
        window.fbq("track", eventName, {}, options);
    } else {
        window.fbq("track", eventName);
    }
}

function sendServerEvent(
    eventName: string,
    eventId: string,
    customData?: Record<string, unknown>,
    user?: MetaUserContext,
) {
    if (typeof window === "undefined" || typeof fetch !== "function") return;

    const payload = {
        event_name: eventName,
        event_id: eventId,
        event_time: Math.floor(Date.now() / 1000),
        event_source_url: window.location.href,
        custom_data: customData,
        user_data: {
            fbp: getCookie("_fbp"),
            fbc: getFbc(),
            em: user?.email,
            ph: user?.phone,
            fn: user?.firstName,
            ln: user?.lastName,
            ct: user?.city,
            country: user?.country || "PK",
            external_id: user?.externalId,
        },
    };

    try {
        void fetch(CAPI_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            keepalive: true,
        }).catch(() => {});
    } catch {
        // Non-blocking: telemetry must never interfere with storefront UX
    }
}

/**
 * Tracks Meta Pixel `PageView` events on React Router SPA navigations
 * and dispatches matching server CAPI `PageView` events with shared `event_id` deduplication.
 */
export function useMetaPixelPageView() {
    const location = useLocation();

    useEffect(() => {
        if (
            typeof window !== "undefined" &&
            window.__metaInitialPageViewId &&
            !window.__metaInitialPageViewSentCapi
        ) {
            window.__metaInitialPageViewSentCapi = true;
            sendServerEvent("PageView", window.__metaInitialPageViewId);
        }

        const currentPath = `${location.pathname}${location.search}`;
        if (lastTrackedPath === currentPath) {
            return;
        }
        lastTrackedPath = currentPath;
        const eventId = generateEventId("pv");
        callFbq("PageView", {}, { eventID: eventId });
        sendServerEvent("PageView", eventId);
    }, [location.pathname, location.search]);
}

/** Track `ViewContent` when a user views a product page or quick-view modal. */
export function trackMetaViewContent(params: {
    id: string;
    name: string;
    price: number;
    category?: string | null;
}) {
    const eventId = generateEventId("vc");
    const customData: Record<string, unknown> = {
        content_ids: [params.id],
        content_name: params.name,
        content_category: params.category || undefined,
        content_type: "product",
        value: Number(params.price) || 0,
        currency: "PKR",
    };
    callFbq("ViewContent", customData, { eventID: eventId });
    sendServerEvent("ViewContent", eventId, customData);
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
    const eventId = generateEventId("atc");
    const customData: Record<string, unknown> = {
        content_ids: [params.id],
        content_name: params.name,
        content_type: "product",
        contents: [{ id: params.id, quantity: qty, item_price: price }],
        value: price * qty,
        currency: "PKR",
    };
    callFbq("AddToCart", customData, { eventID: eventId });
    sendServerEvent("AddToCart", eventId, customData);
}

/** Track `InitiateCheckout` when a user enters the checkout page. */
export function trackMetaInitiateCheckout(params: {
    items: Array<{ product_id: string; product_slug?: string; sku?: string; quantity: number; unit_price: number }>;
    total: number;
}) {
    if (!params.items.length) return;
    const resolveId = (item: { product_id: string; product_slug?: string; sku?: string }) =>
        item.product_slug || item.product_id;
    const contents: MetaPixelContentItem[] = params.items.map((item) => ({
        id: resolveId(item),
        quantity: item.quantity,
        item_price: item.unit_price,
    }));
    const eventId = generateEventId("ic");
    const customData: Record<string, unknown> = {
        content_ids: params.items.map(resolveId),
        contents,
        content_type: "product",
        num_items: params.items.reduce((sum, i) => sum + i.quantity, 0),
        value: Number(params.total) || 0,
        currency: "PKR",
    };
    callFbq("InitiateCheckout", customData, { eventID: eventId });
    sendServerEvent("InitiateCheckout", eventId, customData);
}

/** Track `Purchase` when an order is successfully placed, with shared `event_id` for CAPI deduplication. */
export function trackMetaPurchase(params: {
    orderNumber: string;
    items: Array<{ product_id: string; product_slug?: string; sku?: string; quantity: number; unit_price: number }>;
    total: number;
    userData?: MetaUserContext;
}) {
    const resolveId = (item: { product_id: string; product_slug?: string; sku?: string }) =>
        item.product_slug || item.product_id;
    const contents: MetaPixelContentItem[] = params.items.map((item) => ({
        id: resolveId(item),
        quantity: item.quantity,
        item_price: item.unit_price,
    }));
    const eventId = params.orderNumber || generateEventId("purchase");
    const customData: Record<string, unknown> = {
        content_ids: params.items.map(resolveId),
        contents,
        content_type: "product",
        num_items: params.items.reduce((sum, i) => sum + i.quantity, 0),
        value: Number(params.total) || 0,
        currency: "PKR",
        order_id: params.orderNumber,
    };
    callFbq("Purchase", customData, { eventID: eventId });
    sendServerEvent("Purchase", eventId, customData, params.userData);
}

/** Track `Search` when a user searches the catalog. */
export function trackMetaSearch(searchString: string) {
    const q = searchString.trim();
    if (!q) return;
    const now = Date.now();
    if (q.toLowerCase() === lastSearchKey && now - lastSearchAt < 2500) {
        return;
    }
    lastSearchKey = q.toLowerCase();
    lastSearchAt = now;

    const eventId = generateEventId("search");
    const customData: Record<string, unknown> = {
        search_string: q,
    };
    callFbq("Search", customData, { eventID: eventId });
    sendServerEvent("Search", eventId, customData);
}

/** Track `Contact` when a user clicks WhatsApp, phone, email, or submits contact inquiry. */
export function trackMetaContact(channel = "whatsapp") {
    const eventId = generateEventId("contact");
    const customData: Record<string, unknown> = {
        content_category: channel,
    };
    callFbq("Contact", customData, { eventID: eventId });
    sendServerEvent("Contact", eventId, customData);
}
