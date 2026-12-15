import crypto from "node:crypto";

const DEFAULT_PIXEL_ID = "4588120094838819";
const GRAPH_API_VERSION = "v21.0";

function sha256(value) {
    if (typeof value !== "string") return undefined;
    const normalized = value.trim().toLowerCase();
    if (!normalized) return undefined;
    return crypto.createHash("sha256").update(normalized).digest("hex");
}

function normalizePhone(raw) {
    if (typeof raw !== "string") return undefined;
    let digits = raw.replace(/[^\d+]/g, "");
    if (!digits) return undefined;
    if (digits.startsWith("+")) {
        digits = digits.slice(1);
    } else if (digits.startsWith("00")) {
        digits = digits.slice(2);
    } else if (digits.startsWith("0") && digits.length === 11) {
        // Normalize Pakistani 03XXXXXXXXX to 923XXXXXXXXX
        digits = `92${digits.slice(1)}`;
    }
    return digits ? crypto.createHash("sha256").update(digits).digest("hex") : undefined;
}

function parseCookies(cookieHeader) {
    const cookies = {};
    if (typeof cookieHeader !== "string" || !cookieHeader) return cookies;
    for (const part of cookieHeader.split(";")) {
        const idx = part.indexOf("=");
        if (idx === -1) continue;
        const k = part.slice(0, idx).trim();
        const v = part.slice(idx + 1).trim();
        if (k) cookies[k] = decodeURIComponent(v);
    }
    return cookies;
}

function cleanObject(obj) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
        if (v !== undefined && v !== null && v !== "") {
            out[k] = v;
        }
    }
    return out;
}

export async function handler(event) {
    const headers = {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
    };

    if (event.httpMethod === "OPTIONS") {
        return { statusCode: 204, headers, body: "" };
    }

    if (event.httpMethod !== "POST") {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ ok: false, error: "Method not allowed" }),
        };
    }

    const accessToken =
        process.env.META_CAPI_ACCESS_TOKEN ||
        process.env.FACEBOOK_CAPI_ACCESS_TOKEN ||
        "";
    const pixelId = process.env.META_PIXEL_ID || DEFAULT_PIXEL_ID;
    const testEventCode = process.env.META_TEST_EVENT_CODE || "";

    let body;
    try {
        body = JSON.parse(event.body || "{}");
    } catch {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ ok: false, error: "Invalid JSON body" }),
        };
    }

    const eventName = typeof body.event_name === "string" ? body.event_name.trim() : "";
    const eventId = typeof body.event_id === "string" ? body.event_id.trim() : "";
    if (!eventName || !eventId) {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ ok: false, error: "event_name and event_id are required" }),
        };
    }

    if (!accessToken) {
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                ok: false,
                skipped: true,
                reason: "META_CAPI_ACCESS_TOKEN environment variable is not configured in Netlify",
            }),
        };
    }

    const reqHeaders = event.headers || {};
    const clientIp =
        reqHeaders["x-nf-client-connection-ip"] ||
        (typeof reqHeaders["x-forwarded-for"] === "string"
            ? reqHeaders["x-forwarded-for"].split(",")[0].trim()
            : undefined);
    const clientUa = reqHeaders["user-agent"] || reqHeaders["User-Agent"];
    const cookies = parseCookies(reqHeaders["cookie"] || reqHeaders["Cookie"] || "");

    const rawUser = body.user_data && typeof body.user_data === "object" ? body.user_data : {};

    const hashedEm = sha256(rawUser.em);
    const hashedPh = normalizePhone(rawUser.ph);
    const hashedFn = sha256(rawUser.fn);
    const hashedLn = sha256(rawUser.ln);
    const hashedCt = sha256(rawUser.ct);
    const hashedCountry = sha256(rawUser.country || "pk");

    const userData = cleanObject({
        client_ip_address: clientIp,
        client_user_agent: clientUa,
        fbp: rawUser.fbp || cookies._fbp,
        fbc: rawUser.fbc || cookies._fbc,
        em: hashedEm ? [hashedEm] : undefined,
        ph: hashedPh ? [hashedPh] : undefined,
        fn: hashedFn ? [hashedFn] : undefined,
        ln: hashedLn ? [hashedLn] : undefined,
        ct: hashedCt ? [hashedCt] : undefined,
        country: hashedCountry ? [hashedCountry] : undefined,
        external_id: rawUser.external_id ? [sha256(String(rawUser.external_id))] : undefined,
    });

    const rawCustom = body.custom_data && typeof body.custom_data === "object" ? body.custom_data : {};
    const customData = cleanObject({
        ...rawCustom,
        currency: rawCustom.currency || (rawCustom.value !== undefined ? "PKR" : undefined),
    });

    const eventPayload = {
        event_name: eventName,
        event_time:
            typeof body.event_time === "number" && Number.isFinite(body.event_time)
                ? Math.floor(body.event_time)
                : Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: "website",
        event_source_url:
            typeof body.event_source_url === "string" && body.event_source_url
                ? body.event_source_url
                : "https://bktajir.com/",
        user_data: userData,
        ...(Object.keys(customData).length > 0 ? { custom_data: customData } : {}),
    };

    const metaBody = {
        data: [eventPayload],
        ...(testEventCode ? { test_event_code: testEventCode } : {}),
    };

    try {
        const res = await fetch(
            `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(metaBody),
            },
        );
        const result = await res.json().catch(() => ({}));
        if (!res.ok) {
            return {
                statusCode: 502,
                headers,
                body: JSON.stringify({ ok: false, status: res.status, meta: result }),
            };
        }
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ ok: true, event_id: eventId, meta: result }),
        };
    } catch (err) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : "Failed to forward CAPI event",
            }),
        };
    }
}
