import { supabase } from "@/lib/supabase/client";
import { computeSalePrice, resolveEffectiveVariantPricing } from "@/lib/utils";
import type { FlashSaleConfig } from "@/features/admin/api";

const SITE_URL = "https://bktajir.com";

export interface ExportProductRow {
    id: string;
    name: string;
    slug: string;
    description: string;
    status: string;
    base_price: number;
    compare_at_price: number | null;
    effective_sale_price: number;
    effective_compare_at: number | null;
    discount_percent: number;
    currency: string;
    brand_name: string;
    category_names: string[];
    category_ids: string[];
    primary_image_url: string | null;
    images: { id?: string; url: string; alt_text?: string | null; is_primary: boolean; sort_order: number }[];
    variants: {
        id?: string;
        name: string;
        sku: string;
        price: number;
        compare_at_price: number | null;
        stock_quantity: number;
        is_active: boolean;
        image_url: string | null;
        option_values?: Record<string, unknown>;
    }[];
    total_stock: number;
    in_stock: boolean;
    is_new_arrival: boolean;
    is_best_seller: boolean;
    is_featured: boolean;
    product_url: string;
    created_at: string;
    updated_at: string;
}

export interface FullExportPayload {
    exported_at: string;
    source: "bk-store-bktajir";
    site_url: string;
    flash_sale: FlashSaleConfig | null;
    categories: any[];
    brands: any[];
    products: ExportProductRow[];
    combo_deals: any[];
    banners: any[];
    coupons: any[];
    discount_campaigns: any[];
    store_sales: any[];
    store_settings: any[];
    shipping_methods: any[];
    reviews: any[];
    seo_metadata: any[];
    orders?: any[];
    order_items?: any[];
    customers?: any[];
}

export interface FetchExportOptions {
    includeOrdersAndCustomers?: boolean;
    flashSale?: FlashSaleConfig | null;
}

function sanitizeFirebaseKey(raw: string): string {
    const cleaned = String(raw || "item")
        .trim()
        .replace(/[.$#[\]/]/g, "_")
        .replace(/\s+/g, "_");
    return cleaned || "item";
}

function csvEscape(value: unknown): string {
    if (value === null || value === undefined) return "";
    const str = String(value);
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function stripHtml(text: string): string {
    return (text || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function safeSelectAll(table: string): Promise<any[]> {
    return (supabase.from(table as never) as any)
        .select("*")
        .then(({ data, error }: { data: any[] | null; error: any }) => {
            if (error) {
                console.warn(`Export notice for table "${table}":`, error.message);
                return [];
            }
            return data ?? [];
        })
        .catch(() => []);
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function dateStamp(): string {
    return new Date().toISOString().slice(0, 10);
}

/**
 * Fetches live, accurate catalog + store data from Supabase ready for Firebase & multi-platform exports.
 */
export async function fetchFullExportData(options: FetchExportOptions = {}): Promise<FullExportPayload> {
    const { includeOrdersAndCustomers = false, flashSale = null } = options;

    const [
        rawProducts,
        rawImages,
        rawVariants,
        rawProductCategories,
        categories,
        brands,
        comboDeals,
        banners,
        coupons,
        campaigns,
        storeSales,
        storeSettings,
        shippingMethods,
        reviews,
        seoMetadata,
        orders,
        orderItems,
        customers,
    ] = await Promise.all([
        safeSelectAll("products"),
        safeSelectAll("product_images"),
        safeSelectAll("product_variants"),
        safeSelectAll("product_categories"),
        safeSelectAll("categories"),
        safeSelectAll("brands"),
        safeSelectAll("combo_deals"),
        safeSelectAll("banners"),
        safeSelectAll("coupons"),
        safeSelectAll("discount_campaigns"),
        safeSelectAll("store_sales"),
        safeSelectAll("store_settings"),
        safeSelectAll("shipping_methods"),
        safeSelectAll("reviews"),
        safeSelectAll("seo_metadata"),
        includeOrdersAndCustomers ? safeSelectAll("orders") : Promise.resolve([]),
        includeOrdersAndCustomers ? safeSelectAll("order_items") : Promise.resolve([]),
        includeOrdersAndCustomers ? safeSelectAll("profiles") : Promise.resolve([]),
    ]);

    const brandMap = new Map<string, string>();
    brands.forEach((b: any) => brandMap.set(String(b.id), String(b.name || "BK Store")));

    const catMap = new Map<string, string>();
    categories.forEach((c: any) => catMap.set(String(c.id), String(c.name || c.slug || "")));

    const imagesByProduct = new Map<string, any[]>();
    rawImages.forEach((img: any) => {
        const pid = String(img.product_id);
        const list = imagesByProduct.get(pid) ?? [];
        list.push(img);
        imagesByProduct.set(pid, list);
    });

    const variantsByProduct = new Map<string, any[]>();
    rawVariants.forEach((v: any) => {
        if (v.deleted_at) return;
        const pid = String(v.product_id);
        const list = variantsByProduct.get(pid) ?? [];
        list.push(v);
        variantsByProduct.set(pid, list);
    });

    const catIdsByProduct = new Map<string, string[]>();
    rawProductCategories.forEach((pc: any) => {
        const pid = String(pc.product_id);
        const list = catIdsByProduct.get(pid) ?? [];
        list.push(String(pc.category_id));
        catIdsByProduct.set(pid, list);
    });

    const activeFlash =
        flashSale ??
        (() => {
            const latest = [...storeSales]
                .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())[0];
            if (!latest) return null;
            return {
                is_active: Boolean(latest.is_active),
                sale_title: latest.sale_title || "",
                discount_percentage: Number(latest.discount_percentage) || 0,
                badge_text: latest.badge_text || "",
                ends_at: latest.ends_at || "",
            };
        })();

    const products: ExportProductRow[] = rawProducts
        .filter((p: any) => !p.deleted_at)
        .map((p: any) => {
            const pid = String(p.id);
            const pImages = (imagesByProduct.get(pid) ?? [])
                .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0))
                .map((img: any, idx: number) => ({
                    id: img.id,
                    url: String(img.url || ""),
                    alt_text: img.alt_text ?? p.name,
                    is_primary: Boolean(img.is_primary),
                    sort_order: Number(img.sort_order ?? idx),
                }))
                .filter((i) => i.url);

            const pVariants = (variantsByProduct.get(pid) ?? [])
                .filter((v: any) => v.is_active !== false)
                .map((v: any) => ({
                    id: v.id,
                    name: String(v.name || v.title || "Standard"),
                    sku: String(v.sku || `${p.slug}-default`),
                    price: Number(v.price ?? p.base_price) || 0,
                    compare_at_price:
                        v.compare_at_price !== null && v.compare_at_price !== undefined
                            ? Number(v.compare_at_price)
                            : p.compare_at_price !== null && p.compare_at_price !== undefined
                            ? Number(p.compare_at_price)
                            : null,
                    stock_quantity: Number(v.stock_quantity ?? 0),
                    is_active: v.is_active !== false,
                    image_url:
                        v.image_url ||
                        (v.option_values && typeof v.option_values === "object"
                            ? (v.option_values as any).image_url || null
                            : null),
                    option_values: v.option_values && typeof v.option_values === "object" ? v.option_values : {},
                }));

            const { basePrice, compareAtPrice } = resolveEffectiveVariantPricing(
                p.base_price,
                p.compare_at_price,
                pVariants,
            );
            const { salePrice, compareAt, discountPercent } = computeSalePrice(
                basePrice,
                compareAtPrice,
                activeFlash,
            );

            const primaryUrl =
                p.primary_image_url || pImages.find((i) => i.is_primary)?.url || pImages[0]?.url || null;

            const totalStock =
                pVariants.length > 0
                    ? pVariants.reduce((sum, v) => sum + Math.max(0, v.stock_quantity), 0)
                    : 50;
            const inStock = pVariants.length > 0 ? pVariants.some((v) => v.stock_quantity > 0) : true;
            const catIds = catIdsByProduct.get(pid) ?? [];
            const catNames = catIds.map((cid) => catMap.get(cid)).filter(Boolean) as string[];
            const brandName = p.brand_id ? brandMap.get(String(p.brand_id)) || "BK Store" : "BK Store";

            return {
                id: pid,
                name: String(p.name || ""),
                slug: String(p.slug || pid),
                description: String(p.description || ""),
                status: String(p.status || "published"),
                base_price: Number(p.base_price) || 0,
                compare_at_price:
                    p.compare_at_price !== null && p.compare_at_price !== undefined
                        ? Number(p.compare_at_price)
                        : null,
                effective_sale_price: salePrice,
                effective_compare_at: compareAt,
                discount_percent: discountPercent,
                currency: String(p.currency || "PKR").toUpperCase(),
                brand_name: brandName,
                category_names: catNames,
                category_ids: catIds,
                primary_image_url: primaryUrl,
                images: pImages,
                variants: pVariants,
                total_stock: totalStock,
                in_stock: inStock,
                is_new_arrival: Boolean(p.is_new_arrival),
                is_best_seller: Boolean(p.is_best_seller),
                is_featured: Boolean(p.is_featured),
                product_url: `${SITE_URL}/product/${p.slug || pid}`,
                created_at: p.created_at || new Date().toISOString(),
                updated_at: p.updated_at || new Date().toISOString(),
            };
        });

    const payload: FullExportPayload = {
        exported_at: new Date().toISOString(),
        source: "bk-store-bktajir",
        site_url: SITE_URL,
        flash_sale: activeFlash,
        categories,
        brands,
        products,
        combo_deals: comboDeals,
        banners,
        coupons,
        discount_campaigns: campaigns,
        store_sales: storeSales,
        store_settings: storeSettings,
        shipping_methods: shippingMethods,
        reviews,
        seo_metadata: seoMetadata,
    };

    if (includeOrdersAndCustomers) {
        payload.orders = orders;
        payload.order_items = orderItems;
        payload.customers = customers;
    }

    return payload;
}

/** 1. Firebase Realtime Database JSON (direct Import JSON compatible!) */
export function buildFirebaseRtdbJson(data: FullExportPayload): string {
    const toNodeMap = (rows: any[] | undefined, keyField = "id") => {
        const map: Record<string, any> = {};
        (rows ?? []).forEach((row, idx) => {
            const k = sanitizeFirebaseKey(row?.[keyField] || row?.slug || `item_${idx}`);
            map[k] = row;
        });
        return map;
    };

    const productsNode: Record<string, any> = {};
    data.products.forEach((p) => {
        const key = sanitizeFirebaseKey(p.slug || p.id);
        const variantsMap: Record<string, any> = {};
        p.variants.forEach((v, i) => {
            variantsMap[sanitizeFirebaseKey(v.id || v.sku || `v_${i}`)] = v;
        });
        const imagesMap: Record<string, any> = {};
        p.images.forEach((img, i) => {
            imagesMap[`img_${i}`] = img;
        });
        productsNode[key] = {
            ...p,
            variants: variantsMap,
            images: imagesMap,
            image_urls: p.images.map((i) => i.url),
        };
    });

    const rtdb: Record<string, any> = {
        _meta: {
            exported_at: data.exported_at,
            source: data.source,
            site_url: data.site_url,
            format: "firebase-realtime-database",
            total_products: data.products.length,
        },
        products: productsNode,
        categories: toNodeMap(data.categories, "id"),
        brands: toNodeMap(data.brands, "id"),
        combo_deals: toNodeMap(data.combo_deals, "slug"),
        banners: toNodeMap(data.banners, "id"),
        coupons: toNodeMap(data.coupons, "code"),
        store_sales: toNodeMap(data.store_sales, "id"),
        shipping_methods: toNodeMap(data.shipping_methods, "id"),
        reviews: toNodeMap(data.reviews, "id"),
        seo_metadata: toNodeMap(data.seo_metadata, "id"),
        flash_sale: data.flash_sale,
    };

    if (data.orders) rtdb.orders = toNodeMap(data.orders, "order_number");
    if (data.order_items) rtdb.order_items = toNodeMap(data.order_items, "id");
    if (data.customers) rtdb.customers = toNodeMap(data.customers, "id");

    return JSON.stringify(rtdb, null, 2);
}

/** 2. Cloud Firestore structured JSON */
export function buildFirestoreJson(data: FullExportPayload): string {
    const toDocs = (rows: any[] | undefined, keyField = "id") => {
        const docs: Record<string, any> = {};
        (rows ?? []).forEach((row, idx) => {
            docs[sanitizeFirebaseKey(row?.[keyField] || row?.slug || `doc_${idx}`)] = row;
        });
        return docs;
    };

    const collections: Record<string, Record<string, any>> = {
        products: toDocs(data.products, "slug"),
        categories: toDocs(data.categories, "id"),
        brands: toDocs(data.brands, "id"),
        combo_deals: toDocs(data.combo_deals, "slug"),
        banners: toDocs(data.banners, "id"),
        coupons: toDocs(data.coupons, "code"),
        discount_campaigns: toDocs(data.discount_campaigns, "id"),
        store_sales: toDocs(data.store_sales, "id"),
        shipping_methods: toDocs(data.shipping_methods, "id"),
        reviews: toDocs(data.reviews, "id"),
        seo_metadata: toDocs(data.seo_metadata, "id"),
    };

    if (data.orders) collections.orders = toDocs(data.orders, "order_number");
    if (data.order_items) collections.order_items = toDocs(data.order_items, "id");
    if (data.customers) collections.customers = toDocs(data.customers, "id");

    return JSON.stringify(
        {
            format: "cloud-firestore-collections",
            exported_at: data.exported_at,
            site_url: data.site_url,
            total_products: data.products.length,
            collections,
        },
        null,
        2,
    );
}

/** Ready-to-run Node.js script for importing Firestore JSON via firebase-admin */
export const FIRESTORE_IMPORT_SCRIPT = `// Run locally: npm install firebase-admin && node import-firestore.mjs
import fs from "node:fs";
import admin from "firebase-admin";

const serviceAccount = JSON.parse(fs.readFileSync("./serviceAccountKey.json", "utf8"));
const dump = JSON.parse(fs.readFileSync("./bk-store-firestore.json", "utf8"));

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

for (const [colName, docs] of Object.entries(dump.collections)) {
  let batch = db.batch();
  let count = 0;
  for (const [docId, docData] of Object.entries(docs)) {
    batch.set(db.collection(colName).doc(docId), docData, { merge: true });
    count++;
    if (count % 450 === 0) {
      await batch.commit();
      batch = db.batch();
    }
  }
  if (count % 450 !== 0) await batch.commit();
  console.log("Imported", colName, count, "docs");
}
console.log("Firestore import complete!");`;

/** 3. Meta / Facebook Commerce Manager Catalog CSV (id matches Meta Pixel content_ids = slug!) */
export function buildMetaCatalogCsv(data: FullExportPayload): string {
    const headers = [
        "id",
        "title",
        "description",
        "availability",
        "condition",
        "price",
        "sale_price",
        "link",
        "image_link",
        "additional_image_link",
        "brand",
        "product_type",
        "inventory",
    ];
    const rows = data.products
        .filter((p) => p.status === "published")
        .map((p) => {
            const regularPrice = p.effective_compare_at && p.effective_compare_at > p.effective_sale_price
                ? p.effective_compare_at
                : p.effective_sale_price;
            const hasSale = p.effective_compare_at && p.effective_compare_at > p.effective_sale_price;
            const additional = p.images
                .map((i) => i.url)
                .filter((u) => u && u !== p.primary_image_url)
                .slice(0, 10)
                .join(",");
            return [
                p.slug,
                p.name,
                stripHtml(p.description || p.name).slice(0, 4900),
                p.in_stock ? "in stock" : "out of stock",
                "new",
                `${regularPrice.toFixed(2)} ${p.currency}`,
                hasSale ? `${p.effective_sale_price.toFixed(2)} ${p.currency}` : "",
                p.product_url,
                p.primary_image_url || "",
                additional,
                p.brand_name || "BK Store",
                p.category_names.join(" > ") || "Accessories",
                p.total_stock,
            ]
                .map(csvEscape)
                .join(",");
        });
    return [headers.join(","), ...rows].join("\n");
}

/** 4. Shopify Product Import CSV */
export function buildShopifyCsv(data: FullExportPayload): string {
    const headers = [
        "Handle",
        "Title",
        "Body (HTML)",
        "Vendor",
        "Type",
        "Tags",
        "Published",
        "Option1 Name",
        "Option1 Value",
        "Variant SKU",
        "Variant Inventory Qty",
        "Variant Price",
        "Variant Compare At Price",
        "Image Src",
        "Image Position",
        "Variant Image",
        "Status",
    ];
    const rows: string[] = [];

    data.products.forEach((p) => {
        const variants = p.variants.length > 0
            ? p.variants
            : [{ name: "Standard", sku: `${p.slug}-default`, price: p.base_price, compare_at_price: p.compare_at_price, stock_quantity: p.total_stock, is_active: true, image_url: p.primary_image_url }];
        const images = p.images.length > 0
            ? p.images
            : p.primary_image_url
            ? [{ url: p.primary_image_url, sort_order: 0, is_primary: true }]
            : [];
        const maxRows = Math.max(variants.length, images.length, 1);
        const tags = [
            p.is_featured ? "featured" : "",
            p.is_best_seller ? "best-seller" : "",
            p.is_new_arrival ? "new-arrival" : "",
            ...p.category_names,
        ]
            .filter(Boolean)
            .join(", ");

        for (let i = 0; i < maxRows; i++) {
            const v = variants[i];
            const img = images[i];
            const priceCalc = v
                ? computeSalePrice(v.price, v.compare_at_price ?? p.compare_at_price, data.flash_sale)
                : null;
            rows.push(
                [
                    p.slug,
                    i === 0 ? p.name : "",
                    i === 0 ? p.description : "",
                    i === 0 ? p.brand_name : "",
                    i === 0 ? p.category_names[0] || "" : "",
                    i === 0 ? tags : "",
                    i === 0 ? (p.status === "published" ? "TRUE" : "FALSE") : "",
                    i === 0 ? (variants.length > 1 || variants[0].name !== "Standard" ? "Option" : "Title") : "",
                    v ? v.name : "",
                    v ? v.sku : "",
                    v ? v.stock_quantity : "",
                    priceCalc ? priceCalc.salePrice.toFixed(2) : "",
                    priceCalc?.compareAt ? priceCalc.compareAt.toFixed(2) : "",
                    img ? img.url : "",
                    img ? i + 1 : "",
                    v?.image_url || "",
                    i === 0 ? (p.status === "published" ? "active" : "draft") : "",
                ]
                    .map(csvEscape)
                    .join(","),
            );
        }
    });

    return [headers.join(","), ...rows].join("\n");
}

/** 5. WooCommerce Product Import CSV */
export function buildWooCommerceCsv(data: FullExportPayload): string {
    const headers = [
        "Type",
        "SKU",
        "Name",
        "Published",
        "Short description",
        "Description",
        "In stock?",
        "Stock",
        "Regular price",
        "Sale price",
        "Categories",
        "Images",
        "Parent",
        "Attribute 1 name",
        "Attribute 1 value(s)",
    ];
    const rows: string[] = [];

    data.products.forEach((p) => {
        const isVariable = p.variants.length > 1;
        const imgList = p.images.map((i) => i.url).join(", ") || p.primary_image_url || "";
        const cats = p.category_names.join(", ");
        const regular = p.effective_compare_at && p.effective_compare_at > p.effective_sale_price
            ? p.effective_compare_at
            : p.effective_sale_price;
        const sale = p.effective_compare_at && p.effective_compare_at > p.effective_sale_price
            ? p.effective_sale_price
            : "";

        rows.push(
            [
                isVariable ? "variable" : "simple",
                p.slug,
                p.name,
                p.status === "published" ? 1 : 0,
                stripHtml(p.description).slice(0, 200),
                p.description,
                p.in_stock ? 1 : 0,
                p.total_stock,
                isVariable ? "" : regular.toFixed(2),
                isVariable ? "" : (sale !== "" ? Number(sale).toFixed(2) : ""),
                cats,
                imgList,
                "",
                isVariable ? "Option" : "",
                isVariable ? p.variants.map((v) => v.name).join(", ") : "",
            ]
                .map(csvEscape)
                .join(","),
        );

        if (isVariable) {
            p.variants.forEach((v) => {
                const vc = computeSalePrice(v.price, v.compare_at_price ?? p.compare_at_price, data.flash_sale);
                const vReg = vc.compareAt && vc.compareAt > vc.salePrice ? vc.compareAt : vc.salePrice;
                const vSale = vc.compareAt && vc.compareAt > vc.salePrice ? vc.salePrice : "";
                rows.push(
                    [
                        "variation",
                        v.sku,
                        `${p.name} - ${v.name}`,
                        1,
                        "",
                        "",
                        v.stock_quantity > 0 ? 1 : 0,
                        v.stock_quantity,
                        vReg.toFixed(2),
                        vSale !== "" ? Number(vSale).toFixed(2) : "",
                        "",
                        v.image_url || "",
                        p.slug,
                        "Option",
                        v.name,
                    ]
                        .map(csvEscape)
                        .join(","),
                );
            });
        }
    });

    return [headers.join(","), ...rows].join("\n");
}

/** 6. Generic Flat Products CSV (Excel / Google Sheets / Custom Importers) */
export function buildProductsCsv(data: FullExportPayload): string {
    const headers = [
        "id",
        "slug",
        "name",
        "status",
        "currency",
        "base_price",
        "compare_at_price",
        "live_sale_price",
        "discount_percent",
        "total_stock",
        "in_stock",
        "brand",
        "categories",
        "variants",
        "primary_image_url",
        "all_image_urls",
        "product_url",
        "description",
    ];
    const rows = data.products.map((p) =>
        [
            p.id,
            p.slug,
            p.name,
            p.status,
            p.currency,
            p.base_price,
            p.compare_at_price ?? "",
            p.effective_sale_price,
            p.discount_percent,
            p.total_stock,
            p.in_stock ? "true" : "false",
            p.brand_name,
            p.category_names.join(" | "),
            p.variants.map((v) => `${v.name}: ${v.price} (qty ${v.stock_quantity})`).join(" | "),
            p.primary_image_url || "",
            p.images.map((i) => i.url).join(" | "),
            p.product_url,
            stripHtml(p.description),
        ]
            .map(csvEscape)
            .join(","),
    );
    return [headers.join(","), ...rows].join("\n");
}

/** 7. Portable SQL Export (CREATE + INSERT statements for PostgreSQL/Supabase) */
function sqlValue(v: unknown): string {
    if (v === null || v === undefined) return "NULL";
    if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
    if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
    if (typeof v === "object") return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
    return `'${String(v).replace(/'/g, "''")}'`;
}

export function buildSqlBackup(data: FullExportPayload): string {
    const lines: string[] = [
        `-- BK Store (bktajir.com) Database Backup`,
        `-- Exported: ${data.exported_at}`,
        `-- Products: ${data.products.length} | Categories: ${data.categories.length} | Brands: ${data.brands.length}`,
        `BEGIN;`,
        ``,
    ];

    const emitTable = (tableName: string, rows: any[], conflictCol = "id") => {
        if (!rows || rows.length === 0) return;
        lines.push(`-- ${tableName} (${rows.length} rows)`);
        rows.forEach((row) => {
            const cols = Object.keys(row);
            if (!cols.length) return;
            lines.push(
                `INSERT INTO public.${tableName} (${cols.join(", ")}) VALUES (${cols.map((c) => sqlValue(row[c])).join(", ")}) ON CONFLICT (${conflictCol}) DO NOTHING;`,
            );
        });
        lines.push("");
    };

    emitTable("categories", data.categories);
    emitTable("brands", data.brands);
    emitTable("combo_deals", data.combo_deals, "slug");
    emitTable("shipping_methods", data.shipping_methods);
    emitTable("coupons", data.coupons);
    emitTable("store_sales", data.store_sales);
    emitTable("banners", data.banners);

    lines.push(`-- products (${data.products.length} rows)`);
    data.products.forEach((p) => {
        const cols = ["id", "name", "slug", "description", "status", "base_price", "compare_at_price", "currency", "primary_image_url", "is_new_arrival", "is_best_seller", "is_featured"];
        const vals = [p.id, p.name, p.slug, p.description, p.status, p.base_price, p.compare_at_price, p.currency, p.primary_image_url, p.is_new_arrival, p.is_best_seller, p.is_featured];
        lines.push(
            `INSERT INTO public.products (${cols.join(", ")}) VALUES (${vals.map(sqlValue).join(", ")}) ON CONFLICT (slug) DO NOTHING;`,
        );
    });

    lines.push("", "COMMIT;");
    return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Database JSON Import Parser & Safe Upsert into Supabase
// ---------------------------------------------------------------------------

export interface ParsedImportData {
    formatDetected: string;
    categories: any[];
    brands: any[];
    products: any[];
    combo_deals: any[];
}

function normalizeCollectionArray(input: unknown): any[] {
    if (!input) return [];
    if (Array.isArray(input)) return input;
    if (typeof input === "object") return Object.values(input as Record<string, any>);
    return [];
}

/** Parses BK Store Full JSON, Firebase Realtime DB JSON, or Firestore JSON cleanly. */
export function parseImportJson(rawText: string): ParsedImportData {
    const json = JSON.parse(rawText);
    if (!json || typeof json !== "object") {
        throw new Error("Invalid JSON file: root must be an object.");
    }

    const root = json.collections && typeof json.collections === "object" ? json.collections : json;
    const formatDetected = json.collections
        ? "Cloud Firestore JSON"
        : json._meta?.format === "firebase-realtime-database"
        ? "Firebase Realtime Database JSON"
        : json.source === "bk-store-bktajir"
        ? "BK Store Full Backup JSON"
        : "Generic JSON";

    return {
        formatDetected,
        categories: normalizeCollectionArray(root.categories),
        brands: normalizeCollectionArray(root.brands),
        products: normalizeCollectionArray(root.products),
        combo_deals: normalizeCollectionArray(root.combo_deals),
    };
}

export interface ImportResult {
    categoriesImported: number;
    brandsImported: number;
    productsImported: number;
    comboDealsImported: number;
    errors: string[];
}

export async function importDataToSupabase(
    parsed: ParsedImportData,
    selections: { categories: boolean; brands: boolean; products: boolean; combo_deals: boolean },
    onProgress?: (msg: string) => void,
): Promise<ImportResult> {
    const result: ImportResult = {
        categoriesImported: 0,
        brandsImported: 0,
        productsImported: 0,
        comboDealsImported: 0,
        errors: [],
    };

    if (selections.categories && parsed.categories.length > 0) {
        onProgress?.(`Importing ${parsed.categories.length} categories...`);
        for (const c of parsed.categories) {
            if (!c?.name || !c?.slug) continue;
            const { error } = await (supabase.from("categories" as never) as any).upsert(
                {
                    ...(c.id ? { id: c.id } : {}),
                    name: c.name,
                    slug: c.slug,
                    description: c.description ?? null,
                    image_url: c.image_url ?? null,
                },
                { onConflict: "slug" },
            );
            if (error) result.errors.push(`Category "${c.name}": ${error.message}`);
            else result.categoriesImported++;
        }
    }

    if (selections.brands && parsed.brands.length > 0) {
        onProgress?.(`Importing ${parsed.brands.length} brands...`);
        for (const b of parsed.brands) {
            if (!b?.name || !b?.slug) continue;
            const { error } = await (supabase.from("brands" as never) as any).upsert(
                {
                    ...(b.id ? { id: b.id } : {}),
                    name: b.name,
                    slug: b.slug,
                },
                { onConflict: "slug" },
            );
            if (error) result.errors.push(`Brand "${b.name}": ${error.message}`);
            else result.brandsImported++;
        }
    }

    if (selections.products && parsed.products.length > 0) {
        onProgress?.(`Importing ${parsed.products.length} products...`);
        for (const p of parsed.products) {
            const name = p?.name || p?.title;
            const slug = p?.slug || p?.handle;
            if (!name || !slug) continue;

            const { data: saved, error } = await (supabase.from("products" as never) as any)
                .upsert(
                    {
                        ...(p.id ? { id: p.id } : {}),
                        name,
                        slug,
                        description: p.description ?? null,
                        status: p.status || "published",
                        base_price: Number(p.base_price ?? p.price) || 0,
                        compare_at_price:
                            p.compare_at_price !== null && p.compare_at_price !== undefined && p.compare_at_price !== ""
                                ? Number(p.compare_at_price)
                                : null,
                        currency: p.currency || "PKR",
                        primary_image_url: p.primary_image_url ?? null,
                        is_new_arrival: Boolean(p.is_new_arrival),
                        is_best_seller: Boolean(p.is_best_seller),
                        is_featured: Boolean(p.is_featured),
                    },
                    { onConflict: "slug" },
                )
                .select("id")
                .single();

            if (error || !saved?.id) {
                result.errors.push(`Product "${name}": ${error?.message || "Upsert failed"}`);
                continue;
            }

            const pid = saved.id;
            const imgs = normalizeCollectionArray(p.images);
            if (imgs.length > 0) {
                await supabase.from("product_images").delete().eq("product_id", pid);
                const imgRows = imgs
                    .map((img: any, idx: number) => ({
                        product_id: pid,
                        url: typeof img === "string" ? img : img.url,
                        storage_path: typeof img === "string" ? img : img.url,
                        alt_text: name,
                        is_primary: typeof img === "object" ? Boolean(img.is_primary) : idx === 0,
                        sort_order: typeof img === "object" ? Number(img.sort_order ?? idx) : idx,
                    }))
                    .filter((i) => i.url);
                if (imgRows.length > 0) {
                    await supabase.from("product_images").insert(imgRows as never);
                }
            }

            const vars = normalizeCollectionArray(p.variants);
            if (vars.length > 0) {
                for (let idx = 0; idx < vars.length; idx++) {
                    const v = vars[idx];
                    const row = {
                        product_id: pid,
                        title: v.name || v.title || "Standard",
                        name: v.name || v.title || "Standard",
                        sku: v.sku || `${slug}-imp-${idx + 1}`,
                        price: Number(v.price ?? p.base_price) || 0,
                        compare_at_price:
                            v.compare_at_price !== null && v.compare_at_price !== undefined
                                ? Number(v.compare_at_price)
                                : null,
                        stock_quantity: Number(v.stock_quantity ?? 50),
                        is_active: v.is_active !== false,
                        option_values: v.image_url ? { image_url: v.image_url } : (v.option_values || {}),
                    };
                    if (v.id) {
                        const { error: vErr } = await (supabase.from("product_variants" as never) as any)
                            .upsert({ id: v.id, ...row }, { onConflict: "id" });
                        if (vErr) await supabase.from("product_variants").insert(row as never);
                    } else {
                        await supabase.from("product_variants").insert(row as never);
                    }
                }
            }

            result.productsImported++;
        }
    }

    if (selections.combo_deals && parsed.combo_deals.length > 0) {
        onProgress?.(`Importing ${parsed.combo_deals.length} combo deals...`);
        for (const d of parsed.combo_deals) {
            if (!d?.title || !d?.slug) continue;
            const { error } = await (supabase.from("combo_deals" as never) as any).upsert(
                {
                    title: d.title,
                    slug: d.slug,
                    description: d.description ?? null,
                    badge_text: d.badge_text ?? null,
                    image_url: d.image_url ?? null,
                    items: Array.isArray(d.items) ? d.items : [],
                    original_price: Number(d.original_price) || 0,
                    combo_price: Number(d.combo_price) || 0,
                    is_active: d.is_active !== false,
                    sort_order: Number(d.sort_order) || 0,
                },
                { onConflict: "slug" },
            );
            if (error) result.errors.push(`Combo "${d.title}": ${error.message}`);
            else result.comboDealsImported++;
        }
    }

    onProgress?.("");
    return result;
}
