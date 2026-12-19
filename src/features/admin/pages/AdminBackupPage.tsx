import { useRef, useState } from "react";
import {
    DatabaseBackup,
    Table,
    RefreshCw,
    Shield,
    FileText,
    Download,
    Upload,
    Flame,
    FileSpreadsheet,
    ShoppingBag,
    Store,
    Copy,
    Check,
    Loader2,
    Code2,
    Share2,
    AlertTriangle,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useFlashSaleSetting } from "@/features/admin/api";
import {
    buildFirebaseRtdbJson,
    buildFirestoreJson,
    buildMetaCatalogCsv,
    buildProductsCsv,
    buildShopifyCsv,
    buildSqlBackup,
    buildWooCommerceCsv,
    dateStamp,
    fetchFullExportData,
    FIRESTORE_IMPORT_SCRIPT,
    importDataToSupabase,
    parseImportJson,
    triggerFileDownload,
    type FullExportPayload,
    type ParsedImportData,
} from "@/lib/export/database-export";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/use-toast";
import { Table as UITable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const TABLES = [
    "profiles",
    "addresses",
    "categories",
    "brands",
    "products",
    "product_variants",
    "product_images",
    "combo_deals",
    "orders",
    "order_items",
    "payments",
    "coupons",
    "discount_campaigns",
    "store_sales",
    "banners",
    "reviews",
    "shipping_methods",
    "tax_rules",
    "notification_templates",
    "notifications",
    "media_assets",
    "store_settings",
    "seo_metadata",
    "audit_logs",
];

type ExportFormat =
    | "firebase_rtdb"
    | "firestore"
    | "meta_csv"
    | "shopify_csv"
    | "woocommerce_csv"
    | "products_csv"
    | "full_json"
    | "sql";

export default function AdminBackupPage() {
    const qc = useQueryClient();
    const { toast } = useToast();
    const { data: flashSale } = useFlashSaleSetting();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [includeOrders, setIncludeOrders] = useState(false);
    const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
    const [copiedScript, setCopiedScript] = useState(false);

    // Import state
    const [parsedImport, setParsedImport] = useState<ParsedImportData | null>(null);
    const [importFileName, setImportFileName] = useState("");
    const [importError, setImportError] = useState("");
    const [importing, setImporting] = useState(false);
    const [importProgress, setImportProgress] = useState("");
    const [importChoices, setImportChoices] = useState({
        categories: true,
        brands: true,
        products: true,
        combo_deals: true,
    });

    const { data: counts, isLoading, refetch, isFetching } = useQuery({
        queryKey: ["admin-table-counts"],
        queryFn: async () => {
            const results = await Promise.all(
                TABLES.map(async (table) => {
                    try {
                        const { count, error } = await (supabase.from(table as never) as any).select("*", {
                            count: "exact",
                            head: true,
                        });
                        if (error) return { table, count: 0, missing: true };
                        return { table, count: count ?? 0, missing: false };
                    } catch {
                        return { table, count: 0, missing: true };
                    }
                }),
            );
            return results;
        },
        staleTime: 60 * 1000,
    });

    const totalRows = (counts ?? []).reduce((sum, t) => sum + t.count, 0);

    const runExport = async (format: ExportFormat) => {
        setExportingFormat(format);
        try {
            const payload: FullExportPayload = await fetchFullExportData({
                includeOrdersAndCustomers: includeOrders || format === "full_json" || format === "sql",
                flashSale,
            });
            const stamp = dateStamp();

            switch (format) {
                case "firebase_rtdb":
                    triggerFileDownload(
                        buildFirebaseRtdbJson(payload),
                        `bk-store-firebase-rtdb-${stamp}.json`,
                        "application/json;charset=utf-8",
                    );
                    break;
                case "firestore":
                    triggerFileDownload(
                        buildFirestoreJson(payload),
                        `bk-store-firestore-${stamp}.json`,
                        "application/json;charset=utf-8",
                    );
                    break;
                case "meta_csv":
                    triggerFileDownload(
                        buildMetaCatalogCsv(payload),
                        `bk-store-meta-catalog-${stamp}.csv`,
                        "text/csv;charset=utf-8",
                    );
                    break;
                case "shopify_csv":
                    triggerFileDownload(
                        buildShopifyCsv(payload),
                        `bk-store-shopify-${stamp}.csv`,
                        "text/csv;charset=utf-8",
                    );
                    break;
                case "woocommerce_csv":
                    triggerFileDownload(
                        buildWooCommerceCsv(payload),
                        `bk-store-woocommerce-${stamp}.csv`,
                        "text/csv;charset=utf-8",
                    );
                    break;
                case "products_csv":
                    triggerFileDownload(
                        buildProductsCsv(payload),
                        `bk-store-products-${stamp}.csv`,
                        "text/csv;charset=utf-8",
                    );
                    break;
                case "full_json":
                    triggerFileDownload(
                        JSON.stringify(payload, null, 2),
                        `bk-store-full-backup-${stamp}.json`,
                        "application/json;charset=utf-8",
                    );
                    break;
                case "sql":
                    triggerFileDownload(
                        buildSqlBackup(payload),
                        `bk-store-backup-${stamp}.sql`,
                        "application/sql;charset=utf-8",
                    );
                    break;
            }

            toast({
                title: "Export Ready!",
                description: `Downloaded ${payload.products.length} products with live prices, variants & images.`,
                variant: "success",
            });
        } catch (err) {
            toast({
                title: "Export Failed",
                description: err instanceof Error ? err.message : "Could not generate export file.",
                variant: "destructive",
            });
        } finally {
            setExportingFormat(null);
        }
    };

    const handleCopyFirestoreScript = async () => {
        try {
            await navigator.clipboard.writeText(FIRESTORE_IMPORT_SCRIPT);
            setCopiedScript(true);
            toast({ title: "Firestore import script copied!", variant: "success" });
            setTimeout(() => setCopiedScript(false), 2000);
        } catch {
            toast({ title: "Copy failed", variant: "destructive" });
        }
    };

    const handleSelectImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImportError("");
        setParsedImport(null);
        setImportFileName(file.name);

        try {
            const text = await file.text();
            const parsed = parseImportJson(text);
            if (
                parsed.categories.length === 0 &&
                parsed.brands.length === 0 &&
                parsed.products.length === 0 &&
                parsed.combo_deals.length === 0
            ) {
                throw new Error("No categories, brands, products, or combo_deals found in this JSON file.");
            }
            setParsedImport(parsed);
            setImportChoices({
                categories: parsed.categories.length > 0,
                brands: parsed.brands.length > 0,
                products: parsed.products.length > 0,
                combo_deals: parsed.combo_deals.length > 0,
            });
        } catch (err) {
            setImportError(err instanceof Error ? err.message : "Invalid JSON file.");
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleRunImport = async () => {
        if (!parsedImport) return;
        setImporting(true);
        setImportError("");
        try {
            const res = await importDataToSupabase(parsedImport, importChoices, setImportProgress);
            qc.invalidateQueries({ queryKey: ["admin-table-counts"] });
            qc.invalidateQueries({ queryKey: ["admin-products"] });
            qc.invalidateQueries({ queryKey: ["products"] });
            qc.invalidateQueries({ queryKey: ["combo-deals"] });
            qc.invalidateQueries({ queryKey: ["categories"] });

            if (res.errors.length > 0) {
                setImportError(`Completed with ${res.errors.length} warning(s): ${res.errors.slice(0, 3).join(" | ")}`);
            }
            toast({
                title: "Database Import Complete",
                description: `Products: ${res.productsImported}, Categories: ${res.categoriesImported}, Brands: ${res.brandsImported}, Combos: ${res.comboDealsImported}`,
                variant: res.errors.length > 0 ? "default" : "success",
            });
            setParsedImport(null);
            setImportFileName("");
        } catch (err) {
            setImportError(err instanceof Error ? err.message : "Import failed.");
        } finally {
            setImporting(false);
            setImportProgress("");
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl font-semibold">Database Export, Import &amp; Backup</h1>
                    <p className="text-sm text-text-secondary">
                        Download Firebase-ready databases and platform-ready product listings, or import JSON backups directly.
                    </p>
                </div>
                <Button variant="outline" className="gap-2" onClick={() => refetch()} disabled={isFetching}>
                    <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
                    Refresh Counts
                </Button>
            </div>

            {/* Info cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Card>
                    <CardContent className="p-5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-btn-primary/10 text-btn-primary">
                            <DatabaseBackup className="h-5 w-5" />
                        </div>
                        <p className="mt-3 text-2xl font-semibold">{TABLES.length}</p>
                        <p className="text-sm text-text-secondary">Database Tables</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-btn-primary/10 text-btn-primary">
                            <Table className="h-5 w-5" />
                        </div>
                        <p className="mt-3 text-2xl font-semibold">{isLoading ? "…" : totalRows.toLocaleString()}</p>
                        <p className="text-sm text-text-secondary">Total Rows</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-btn-primary/10 text-btn-primary">
                            <Shield className="h-5 w-5" />
                        </div>
                        <p className="mt-3 text-2xl font-semibold">Supabase</p>
                        <p className="text-sm text-text-secondary">Managed PostgreSQL</p>
                    </CardContent>
                </Card>
            </div>

            {/* ── 1. FIREBASE READY DATABASE EXPORT ── */}
            <Card className="border-amber-500/35">
                <CardContent className="p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold">
                                <Flame className="h-5 w-5 text-amber-500" />
                                Firebase-Ready Database Export
                            </h2>
                            <p className="text-xs sm:text-sm text-text-secondary">
                                All products include accurate live prices, variants, stock, categories, brands, and image URLs — formatted for direct Firebase import.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 rounded-lg border border-border bg-bg-secondary px-3 py-2">
                            <Switch
                                id="include-orders-toggle"
                                checked={includeOrders}
                                onCheckedChange={setIncludeOrders}
                            />
                            <Label htmlFor="include-orders-toggle" className="text-xs font-medium cursor-pointer">
                                Include Orders &amp; Customers
                            </Label>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-border bg-bg-secondary/60 p-4 flex flex-col justify-between gap-3">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="font-semibold text-sm text-text-primary">Firebase Realtime Database</h3>
                                    <Badge variant="success">Direct Import</Badge>
                                </div>
                                <p className="mt-1 text-xs text-text-secondary">
                                    Sanitized keys (<code className="font-mono">.$#[]/</code> removed). Ready for Firebase Console &rarr; Realtime Database &rarr; &vellip; &rarr; <strong>Import JSON</strong>.
                                </p>
                            </div>
                            <Button
                                onClick={() => runExport("firebase_rtdb")}
                                disabled={exportingFormat !== null}
                                className="w-full gap-2 bg-amber-600 hover:bg-amber-700 text-white font-bold"
                            >
                                {exportingFormat === "firebase_rtdb" ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Download className="h-4 w-4" />
                                )}
                                Download Firebase RTDB JSON
                            </Button>
                        </div>

                        <div className="rounded-xl border border-border bg-bg-secondary/60 p-4 flex flex-col justify-between gap-3">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="font-semibold text-sm text-text-primary">Cloud Firestore Collections</h3>
                                    <Badge variant="secondary">JSON + Script</Badge>
                                </div>
                                <p className="mt-1 text-xs text-text-secondary">
                                    Structured <code className="font-mono">collections.&lt;name&gt;.&lt;docId&gt;</code> JSON ready for Firebase Admin SDK bulk import.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    onClick={() => runExport("firestore")}
                                    disabled={exportingFormat !== null}
                                    variant="outline"
                                    className="flex-1 gap-2 font-semibold"
                                >
                                    {exportingFormat === "firestore" ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Download className="h-4 w-4" />
                                    )}
                                    Firestore JSON
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleCopyFirestoreScript}
                                    className="gap-1.5"
                                    title="Copy Node.js firebase-admin import script"
                                >
                                    {copiedScript ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                    {copiedScript ? "Copied" : "Script"}
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* ── 2. OTHER PLATFORMS READY-MADE PRODUCT EXPORTS ── */}
            <Card>
                <CardContent className="p-6 space-y-4">
                    <div>
                        <h2 className="flex items-center gap-2 font-serif text-lg font-semibold">
                            <Share2 className="h-5 w-5 text-btn-primary" />
                            Other Platforms — Ready-Made Product Listings
                        </h2>
                        <p className="text-xs sm:text-sm text-text-secondary">
                            One-click accurate feeds including live prices, discounts, variants, stock quantities, categories, and image URLs.
                        </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <Button
                            variant="outline"
                            onClick={() => runExport("meta_csv")}
                            disabled={exportingFormat !== null}
                            className="h-auto py-3.5 px-4 flex flex-col items-start gap-1 text-left"
                        >
                            <span className="flex items-center gap-2 font-bold text-sm">
                                {exportingFormat === "meta_csv" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4 text-blue-500" />}
                                Meta / Facebook Catalog CSV
                            </span>
                            <span className="text-[11px] font-normal text-text-secondary">
                                Matches Pixel content_ids (slug) + PKR prices
                            </span>
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => runExport("shopify_csv")}
                            disabled={exportingFormat !== null}
                            className="h-auto py-3.5 px-4 flex flex-col items-start gap-1 text-left"
                        >
                            <span className="flex items-center gap-2 font-bold text-sm">
                                {exportingFormat === "shopify_csv" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Store className="h-4 w-4 text-emerald-500" />}
                                Shopify Import CSV
                            </span>
                            <span className="text-[11px] font-normal text-text-secondary">
                                Multi-variant SKUs, compare price &amp; images
                            </span>
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => runExport("woocommerce_csv")}
                            disabled={exportingFormat !== null}
                            className="h-auto py-3.5 px-4 flex flex-col items-start gap-1 text-left"
                        >
                            <span className="flex items-center gap-2 font-bold text-sm">
                                {exportingFormat === "woocommerce_csv" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Store className="h-4 w-4 text-purple-500" />}
                                WooCommerce CSV
                            </span>
                            <span className="text-[11px] font-normal text-text-secondary">
                                Simple &amp; variable products with variations
                            </span>
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => runExport("products_csv")}
                            disabled={exportingFormat !== null}
                            className="h-auto py-3.5 px-4 flex flex-col items-start gap-1 text-left"
                        >
                            <span className="flex items-center gap-2 font-bold text-sm">
                                {exportingFormat === "products_csv" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4 text-cyan-500" />}
                                All Products CSV (Excel)
                            </span>
                            <span className="text-[11px] font-normal text-text-secondary">
                                Flat spreadsheet for Sheets, Daraz or custom use
                            </span>
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => runExport("full_json")}
                            disabled={exportingFormat !== null}
                            className="h-auto py-3.5 px-4 flex flex-col items-start gap-1 text-left"
                        >
                            <span className="flex items-center gap-2 font-bold text-sm">
                                {exportingFormat === "full_json" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Code2 className="h-4 w-4 text-slate-400" />}
                                Full Backup JSON
                            </span>
                            <span className="text-[11px] font-normal text-text-secondary">
                                Complete catalog, orders, settings &amp; combos
                            </span>
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => runExport("sql")}
                            disabled={exportingFormat !== null}
                            className="h-auto py-3.5 px-4 flex flex-col items-start gap-1 text-left"
                        >
                            <span className="flex items-center gap-2 font-bold text-sm">
                                {exportingFormat === "sql" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 text-amber-500" />}
                                Export SQL Backup
                            </span>
                            <span className="text-[11px] font-normal text-text-secondary">
                                PostgreSQL / Supabase INSERT statements
                            </span>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* ── 3. DIRECT DATABASE IMPORT (JSON) ── */}
            <Card>
                <CardContent className="p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold">
                                <Upload className="h-5 w-5 text-btn-primary" />
                                Direct Database Import (JSON)
                            </h2>
                            <p className="text-xs sm:text-sm text-text-secondary">
                                Upload a Firebase Realtime DB JSON, Firestore JSON, or BK Store Backup JSON to safely upsert records into Supabase.
                            </p>
                        </div>

                        <div>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".json,application/json"
                                onChange={handleSelectImportFile}
                                className="hidden"
                            />
                            <Button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={importing}
                                className="gap-2"
                            >
                                <Upload className="h-4 w-4" />
                                Select JSON File to Import
                            </Button>
                        </div>
                    </div>

                    {importError && (
                        <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>{importError}</span>
                        </div>
                    )}

                    {parsedImport && (
                        <div className="rounded-xl border border-border bg-bg-secondary/60 p-4 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <p className="text-sm font-semibold text-text-primary">{importFileName}</p>
                                    <p className="text-xs text-text-secondary">
                                        Detected format: <strong className="text-text-primary">{parsedImport.formatDetected}</strong>
                                    </p>
                                </div>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                        setParsedImport(null);
                                        setImportFileName("");
                                    }}
                                >
                                    Clear
                                </Button>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                {([
                                    { key: "products", label: "Products", count: parsedImport.products.length },
                                    { key: "categories", label: "Categories", count: parsedImport.categories.length },
                                    { key: "brands", label: "Brands", count: parsedImport.brands.length },
                                    { key: "combo_deals", label: "Combo Deals", count: parsedImport.combo_deals.length },
                                ] as const).map((item) => (
                                    <label
                                        key={item.key}
                                        className="flex items-center gap-2 rounded-lg border border-border bg-bg-primary p-2.5 cursor-pointer"
                                    >
                                        <Checkbox
                                            checked={importChoices[item.key]}
                                            disabled={item.count === 0}
                                            onCheckedChange={(c) =>
                                                setImportChoices((prev) => ({ ...prev, [item.key]: c === true }))
                                            }
                                        />
                                        <span>
                                            {item.label}: <strong>{item.count}</strong>
                                        </span>
                                    </label>
                                ))}
                            </div>

                            <div className="flex items-center justify-between gap-3 flex-wrap">
                                <span className="text-xs text-text-secondary">
                                    {importProgress || "Existing records with matching slugs/IDs are safely updated."}
                                </span>
                                <Button onClick={handleRunImport} disabled={importing} className="gap-2">
                                    {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                    {importing ? "Importing…" : "Start Import Now"}
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Backup documentation */}
            <Card>
                <CardContent className="p-6">
                    <h2 className="mb-4 flex items-center gap-2 font-serif text-lg font-semibold">
                        <FileText className="h-5 w-5" />
                        Backup Instructions
                    </h2>
                    <div className="space-y-4 text-sm text-text-secondary">
                        <p>
                            Your live database is hosted on Supabase managed PostgreSQL. Use the export buttons above for instant Firebase, Meta Catalog, Shopify, WooCommerce, Excel, JSON, or SQL backups.
                        </p>
                        <div className="rounded-lg border border-border bg-bg-secondary p-4">
                            <p className="mb-2 font-medium text-text-primary">Import into Firebase Realtime Database:</p>
                            <ol className="list-inside list-decimal space-y-1 text-xs sm:text-sm">
                                <li>Click <strong>Download Firebase RTDB JSON</strong> above.</li>
                                <li>Open Firebase Console &rarr; <strong>Realtime Database</strong>.</li>
                                <li>Click the <strong>&vellip;</strong> menu &rarr; <strong>Import JSON</strong> and select the downloaded file.</li>
                            </ol>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Table row counts */}
            <Card>
                <CardContent className="p-6">
                    <h2 className="mb-4 flex items-center gap-2 font-serif text-lg font-semibold">
                        <Table className="h-5 w-5" />
                        Table Row Counts
                    </h2>
                    {isLoading ? (
                        <div className="space-y-3">
                            {Array.from({ length: 8 }).map((_, i) => (
                                <Skeleton key={i} className="h-10 w-full rounded-lg" />
                            ))}
                        </div>
                    ) : (
                        <UITable>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Table Name</TableHead>
                                    <TableHead className="text-right">Row Count</TableHead>
                                    <TableHead className="text-right">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {(counts ?? []).map((t) => (
                                    <TableRow key={t.table}>
                                        <TableCell className="font-mono text-sm">{t.table}</TableCell>
                                        <TableCell className="text-right font-semibold">{t.count.toLocaleString()}</TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant={t.missing ? "warning" : t.count > 0 ? "success" : "secondary"}>
                                                {t.missing ? "Not created" : t.count > 0 ? "Active" : "Empty"}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </UITable>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
