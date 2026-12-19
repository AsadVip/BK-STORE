import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Gift, Search, X, AlertTriangle, Copy, Check } from "lucide-react";
import {
    useAdminProducts,
    useComboDeals,
    useCreateComboDeal,
    useUpdateComboDeal,
    useDeleteComboDeal,
    useToggleComboDealActive,
    type ComboDeal,
    type ComboDealItem,
} from "@/features/admin/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ImageUpload } from "@/components/admin/image-upload";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import { formatCurrency } from "@/lib/utils";

const SETUP_SQL = `create table if not exists public.combo_deals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  description text,
  badge_text text default 'COMBO DEAL',
  image_url text,
  items jsonb not null default '[]'::jsonb,
  original_price numeric(12, 2) not null default 0,
  combo_price numeric(12, 2) not null default 0,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.combo_deals enable row level security;

create policy "Public read active combo deals"
  on public.combo_deals for select using (is_active = true);

create policy "Admin manage combo deals"
  on public.combo_deals for all
  using (exists (select 1 from public.admin_users au where au.id = auth.uid() and au.is_active = true))
  with check (exists (select 1 from public.admin_users au where au.id = auth.uid() and au.is_active = true));

grant select on public.combo_deals to anon, authenticated;
grant insert, update, delete on public.combo_deals to authenticated;`;

function slugify(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 80);
}

interface ComboFormState {
    id?: string;
    title: string;
    slug: string;
    description: string;
    badge_text: string;
    image_url: string;
    original_price: string;
    combo_price: string;
    is_active: boolean;
    sort_order: string;
    items: ComboDealItem[];
}

const EMPTY_FORM: ComboFormState = {
    title: "",
    slug: "",
    description: "",
    badge_text: "COMBO DEAL",
    image_url: "",
    original_price: "",
    combo_price: "",
    is_active: true,
    sort_order: "0",
    items: [],
};

export default function AdminComboDealsPage() {
    const { data, isLoading, error } = useComboDeals(false);
    const { data: products = [] } = useAdminProducts();
    const createCombo = useCreateComboDeal();
    const updateCombo = useUpdateComboDeal();
    const deleteCombo = useDeleteComboDeal();
    const toggleActive = useToggleComboDealActive();
    const { toast } = useToast();

    const deals = data?.deals ?? [];
    const tableMissing = Boolean(data?.tableMissing);

    const [search, setSearch] = useState("");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [productSearch, setProductSearch] = useState("");
    const [form, setForm] = useState<ComboFormState>(EMPTY_FORM);
    const [copiedSql, setCopiedSql] = useState(false);

    const filteredDeals = useMemo(
        () =>
            deals.filter((d) =>
                `${d.title} ${d.slug} ${d.items.map((i) => i.product_name).join(" ")}`
                    .toLowerCase()
                    .includes(search.toLowerCase()),
            ),
        [deals, search],
    );

    const filteredProducts = useMemo(() => {
        const q = productSearch.trim().toLowerCase();
        return products
            .filter((p) => (q ? `${p.name} ${p.slug}`.toLowerCase().includes(q) : true))
            .slice(0, 30);
    }, [products, productSearch]);

    const itemsSum = useMemo(
        () => form.items.reduce((sum, item) => sum + (Number(item.unit_price) || 0) * item.quantity, 0),
        [form.items],
    );

    const openCreate = () => {
        setForm(EMPTY_FORM);
        setProductSearch("");
        setDialogOpen(true);
    };

    const openEdit = (deal: ComboDeal) => {
        setForm({
            id: deal.id,
            title: deal.title,
            slug: deal.slug,
            description: deal.description || "",
            badge_text: deal.badge_text || "",
            image_url: deal.image_url || "",
            original_price: deal.original_price > 0 ? String(deal.original_price) : "",
            combo_price: String(deal.combo_price),
            is_active: deal.is_active,
            sort_order: String(deal.sort_order ?? 0),
            items: deal.items.map((it) => ({ ...it })),
        });
        setProductSearch("");
        setDialogOpen(true);
    };

    const handleAddProduct = (p: any) => {
        const defaultVariant = p.variants?.[0] ?? null;
        const primaryImg =
            p.primary_image_url ||
            p.images?.find((img: any) => img.is_primary)?.url ||
            p.images?.[0]?.url ||
            null;
        const unitPrice = Number(defaultVariant?.price ?? p.base_price) || 0;

        setForm((prev) => {
            if (prev.items.some((i) => i.product_id === p.id && (i.variant_id || null) === (defaultVariant?.id || null))) {
                return prev;
            }
            return {
                ...prev,
                items: [
                    ...prev.items,
                    {
                        product_id: p.id,
                        product_slug: p.slug,
                        product_name: p.name,
                        variant_id: defaultVariant?.id ?? null,
                        variant_name: defaultVariant?.name ?? null,
                        sku: defaultVariant?.sku ?? `${p.slug}-default`,
                        unit_price: unitPrice,
                        image_url: primaryImg,
                        quantity: 1,
                    },
                ],
            };
        });
    };

    const handleVariantChange = (idx: number, variantId: string) => {
        setForm((prev) => {
            const current = prev.items[idx];
            if (!current) return prev;
            const prod = products.find((p) => p.id === current.product_id);
            const variant = prod?.variants?.find((v: any) => v.id === variantId) ?? null;
            if (!variant) return prev;
            const nextItems = [...prev.items];
            nextItems[idx] = {
                ...current,
                variant_id: variant.id ?? null,
                variant_name: variant.name ?? null,
                sku: variant.sku ?? current.sku,
                unit_price: Number(variant.price ?? prod?.base_price ?? current.unit_price) || 0,
            };
            return { ...prev, items: nextItems };
        });
    };

    const handleQuantityChange = (idx: number, qty: number) => {
        setForm((prev) => {
            const nextItems = [...prev.items];
            nextItems[idx] = { ...nextItems[idx], quantity: Math.max(1, Math.floor(qty) || 1) };
            return { ...prev, items: nextItems };
        });
    };

    const handleRemoveItem = (idx: number) => {
        setForm((prev) => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim()) {
            toast({ title: "Combo title required", variant: "destructive" });
            return;
        }
        if (form.items.length < 2) {
            toast({
                title: "Select at least 2 products",
                description: "A combo deal must include at least 2 products from your catalog.",
                variant: "destructive",
            });
            return;
        }
        const comboPriceNum = Number(form.combo_price);
        if (!Number.isFinite(comboPriceNum) || comboPriceNum <= 0) {
            toast({
                title: "Enter a valid Combo Sale Price",
                description: "Combo Sale Price must be greater than 0 PKR.",
                variant: "destructive",
            });
            return;
        }
        const originalPriceNum = form.original_price.trim() ? Number(form.original_price) : 0;
        const cleanSlug = slugify(form.slug || form.title) || `combo-${Date.now()}`;

        try {
            if (form.id) {
                await updateCombo.mutateAsync({
                    id: form.id,
                    title: form.title,
                    slug: cleanSlug,
                    description: form.description,
                    badge_text: form.badge_text,
                    image_url: form.image_url,
                    items: form.items,
                    original_price: Number.isFinite(originalPriceNum) ? originalPriceNum : 0,
                    combo_price: comboPriceNum,
                    is_active: form.is_active,
                    sort_order: Number(form.sort_order) || 0,
                });
                toast({ title: "Combo deal updated!", variant: "success" });
            } else {
                await createCombo.mutateAsync({
                    title: form.title,
                    slug: cleanSlug,
                    description: form.description,
                    badge_text: form.badge_text,
                    image_url: form.image_url,
                    items: form.items,
                    original_price: Number.isFinite(originalPriceNum) ? originalPriceNum : 0,
                    combo_price: comboPriceNum,
                    is_active: form.is_active,
                    sort_order: Number(form.sort_order) || 0,
                });
                toast({ title: "Combo deal created!", variant: "success" });
            }
            setDialogOpen(false);
        } catch (err) {
            toast({
                title: "Failed to save combo deal",
                description: err instanceof Error ? err.message : "Database error",
                variant: "destructive",
            });
        }
    };

    const handleDelete = async (deal: ComboDeal) => {
        if (!window.confirm(`Delete combo deal "${deal.title}"?`)) return;
        try {
            await deleteCombo.mutateAsync(deal.id);
            toast({ title: "Combo deal deleted", variant: "success" });
        } catch (err) {
            toast({
                title: "Delete failed",
                description: err instanceof Error ? err.message : "Error",
                variant: "destructive",
            });
        }
    };

    const handleCopySql = async () => {
        try {
            await navigator.clipboard.writeText(SETUP_SQL);
            setCopiedSql(true);
            toast({ title: "SQL copied to clipboard", variant: "success" });
            setTimeout(() => setCopiedSql(false), 2000);
        } catch {
            toast({ title: "Copy failed", description: "Please select and copy from the box.", variant: "destructive" });
        }
    };

    const originalNum = Number(form.original_price) || 0;
    const comboNum = Number(form.combo_price) || 0;
    const previewSavings = originalNum > comboNum && comboNum > 0 ? originalNum - comboNum : 0;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl font-semibold">Combo Deals</h1>
                    <p className="text-sm text-text-secondary">
                        Create custom product bundles and set your exact Combo Price manually (no automatic discounts).
                    </p>
                </div>
                <Button onClick={openCreate} disabled={tableMissing} className="gap-1.5">
                    <Plus className="h-4 w-4" /> Create Combo Deal
                </Button>
            </div>

            {tableMissing && (
                <Card className="border-amber-500/40 bg-amber-500/10">
                    <CardContent className="p-5 space-y-3">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                            <div className="space-y-1 flex-1 min-w-0">
                                <h2 className="font-semibold text-text-primary text-sm">
                                    One-time Supabase SQL setup required
                                </h2>
                                <p className="text-xs text-text-secondary">
                                    The <code className="font-mono text-text-primary">public.combo_deals</code> table does not exist yet. Run{" "}
                                    <code className="font-mono text-text-primary">supabase/sql/010_create_combo_deals.sql</code> once in your Supabase Dashboard &rarr; SQL Editor, then refresh this page.
                                </p>
                            </div>
                            <Button type="button" size="sm" variant="outline" onClick={handleCopySql} className="shrink-0 gap-1.5">
                                {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                {copiedSql ? "Copied" : "Copy SQL"}
                            </Button>
                        </div>
                        <pre className="max-h-48 overflow-auto rounded-lg bg-black/50 p-3 text-[11px] font-mono text-slate-200 border border-border">
                            {SETUP_SQL}
                        </pre>
                    </CardContent>
                </Card>
            )}

            {error && !tableMissing && (
                <Card className="border-rose-500/40 bg-rose-500/10">
                    <CardContent className="p-4 text-sm text-rose-300">
                        Failed to load combo deals: {error instanceof Error ? error.message : "Unknown error"}
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardContent className="p-4 space-y-4">
                    <div className="relative max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search combo deals..."
                            className="pl-9"
                        />
                    </div>

                    {isLoading ? (
                        <div className="space-y-2">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-14 w-full" />
                            ))}
                        </div>
                    ) : filteredDeals.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Combo</TableHead>
                                    <TableHead>Included Products</TableHead>
                                    <TableHead>Original Price</TableHead>
                                    <TableHead>Combo Price</TableHead>
                                    <TableHead>Active</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredDeals.map((deal) => (
                                    <TableRow key={deal.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="h-11 w-11 rounded-lg overflow-hidden bg-bg-secondary border border-border shrink-0 flex items-center justify-center">
                                                    {deal.image_url || deal.items[0]?.image_url ? (
                                                        <img
                                                            src={deal.image_url || deal.items[0]?.image_url || ""}
                                                            alt={deal.title}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <Gift className="h-4 w-4 text-text-secondary" />
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-sm text-text-primary">{deal.title}</p>
                                                    <p className="text-[11px] text-text-secondary font-mono">{deal.slug}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1">
                                                {deal.items.map((it, idx) => (
                                                    <Badge key={`${it.product_id}-${idx}`} variant="secondary" className="text-[11px]">
                                                        {it.quantity}&times; {it.product_name}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm text-text-secondary">
                                            {deal.original_price > 0 ? formatCurrency(deal.original_price) : "—"}
                                        </TableCell>
                                        <TableCell className="text-sm font-bold text-text-primary">
                                            {formatCurrency(deal.combo_price)}
                                        </TableCell>
                                        <TableCell>
                                            <Switch
                                                checked={deal.is_active}
                                                onCheckedChange={(checked) =>
                                                    toggleActive.mutate({ id: deal.id, is_active: checked })
                                                }
                                            />
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button size="sm" variant="outline" onClick={() => openEdit(deal)}>
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => handleDelete(deal)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <EmptyState
                            icon={Gift}
                            title="No combo deals yet"
                            description="Create your first custom combo bundle with your own chosen products and exact combo price."
                            action={
                                !tableMissing ? (
                                    <Button onClick={openCreate} className="gap-1.5">
                                        <Plus className="h-4 w-4" /> Create Combo Deal
                                    </Button>
                                ) : undefined
                            }
                        />
                    )}
                </CardContent>
            </Card>

            {/* Create / Edit Combo Deal Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{form.id ? "Edit Combo Deal" : "Create Combo Deal"}</DialogTitle>
                        <DialogDescription>
                            Choose 2 or more products and set the exact Combo Sale Price. No automatic discount will be applied.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSave} className="space-y-5">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="combo-title">Combo Title *</Label>
                                <Input
                                    id="combo-title"
                                    required
                                    value={form.title}
                                    onChange={(e) =>
                                        setForm((f) => ({
                                            ...f,
                                            title: e.target.value,
                                            slug: f.id ? f.slug : slugify(e.target.value),
                                        }))
                                    }
                                    placeholder="e.g. Executive Watch + Earbuds Duo"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="combo-slug">URL Slug</Label>
                                <Input
                                    id="combo-slug"
                                    value={form.slug}
                                    onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                                    placeholder="auto-generated"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="combo-badge">Badge Label (Optional)</Label>
                                <Input
                                    id="combo-badge"
                                    value={form.badge_text}
                                    onChange={(e) => setForm((f) => ({ ...f, badge_text: e.target.value }))}
                                    placeholder="e.g. LIMITED COMBO"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="combo-sort">Display Order</Label>
                                <Input
                                    id="combo-sort"
                                    type="number"
                                    value={form.sort_order}
                                    onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="combo-desc">Description (Optional)</Label>
                            <Textarea
                                id="combo-desc"
                                rows={2}
                                value={form.description}
                                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                                placeholder="Short note about what's included in this combo bundle..."
                            />
                        </div>

                        <ImageUpload
                            label="Combo Banner Image (Optional — if empty, product images are shown side by side)"
                            value={form.image_url}
                            onChange={(url) => setForm((f) => ({ ...f, image_url: url }))}
                            aspectClassName="aspect-[16/10]"
                        />

                        {/* Product Picker */}
                        <div className="space-y-3 rounded-xl border border-border p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label className="text-sm font-semibold">
                                    Select Products ({form.items.length} selected) *
                                </Label>
                                <span className="text-xs text-text-secondary">
                                    Reference sum: <strong className="text-text-primary">{formatCurrency(itemsSum)}</strong>
                                </span>
                            </div>

                            {form.items.length > 0 && (
                                <div className="space-y-2">
                                    {form.items.map((item, idx) => {
                                        const prod = products.find((p) => p.id === item.product_id);
                                        const variants = prod?.variants ?? [];
                                        return (
                                            <div
                                                key={`${item.product_id}-${idx}`}
                                                className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-bg-secondary p-2.5"
                                            >
                                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                                    {item.image_url && (
                                                        <img
                                                            src={item.image_url}
                                                            alt=""
                                                            className="h-9 w-9 rounded object-cover shrink-0"
                                                        />
                                                    )}
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-semibold text-text-primary truncate">
                                                            {item.product_name}
                                                        </p>
                                                        <p className="text-[11px] text-text-secondary">
                                                            {formatCurrency(item.unit_price)} each
                                                        </p>
                                                    </div>
                                                </div>

                                                {variants.length > 1 && (
                                                    <select
                                                        value={item.variant_id || ""}
                                                        onChange={(e) => handleVariantChange(idx, e.target.value)}
                                                        className="h-8 rounded-md border border-border bg-bg-primary px-2 text-xs text-text-primary"
                                                    >
                                                        {variants.map((v: any) => (
                                                            <option key={v.id} value={v.id}>
                                                                {v.name} ({formatCurrency(Number(v.price ?? prod?.base_price) || 0)})
                                                            </option>
                                                        ))}
                                                    </select>
                                                )}

                                                <Input
                                                    type="number"
                                                    min={1}
                                                    value={item.quantity}
                                                    onChange={(e) => handleQuantityChange(idx, Number(e.target.value))}
                                                    className="h-8 w-16 text-xs text-center"
                                                />
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => handleRemoveItem(idx)}
                                                    className="h-8 w-8 p-0 text-rose-400"
                                                >
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="space-y-2 pt-2 border-t border-border">
                                <Input
                                    value={productSearch}
                                    onChange={(e) => setProductSearch(e.target.value)}
                                    placeholder="Search catalog products to add..."
                                    className="h-9 text-xs"
                                />
                                <div className="max-h-40 overflow-y-auto grid sm:grid-cols-2 gap-1.5">
                                    {filteredProducts.map((p: any) => {
                                        const thumb = p.primary_image_url || p.images?.[0]?.url || "";
                                        return (
                                            <button
                                                key={p.id}
                                                type="button"
                                                onClick={() => handleAddProduct(p)}
                                                className="flex items-center gap-2 rounded-lg border border-border p-1.5 text-left hover:border-btn-primary transition-colors"
                                            >
                                                <div className="h-8 w-8 rounded bg-bg-secondary overflow-hidden shrink-0">
                                                    {thumb && <img src={thumb} alt="" className="h-full w-full object-cover" />}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-medium text-text-primary truncate">{p.name}</p>
                                                    <p className="text-[11px] text-text-secondary">
                                                        {formatCurrency(Number(p.base_price) || 0)}
                                                    </p>
                                                </div>
                                                <Plus className="h-3.5 w-3.5 text-btn-primary shrink-0 mr-1" />
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Manual Combo Pricing */}
                        <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-border p-4 bg-bg-secondary/40">
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <Label htmlFor="combo-original">Original / Compare-at Price (PKR)</Label>
                                    {itemsSum > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setForm((f) => ({ ...f, original_price: String(Math.round(itemsSum)) }))}
                                            className="text-[11px] font-semibold text-btn-primary hover:underline"
                                        >
                                            Fill sum ({formatCurrency(itemsSum)})
                                        </button>
                                    )}
                                </div>
                                <Input
                                    id="combo-original"
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={form.original_price}
                                    onChange={(e) => setForm((f) => ({ ...f, original_price: e.target.value }))}
                                    placeholder="Optional crossed-out price"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="combo-price">Exact Combo Sale Price (PKR) *</Label>
                                <Input
                                    id="combo-price"
                                    type="number"
                                    min="1"
                                    step="any"
                                    required
                                    value={form.combo_price}
                                    onChange={(e) => setForm((f) => ({ ...f, combo_price: e.target.value }))}
                                    placeholder="Exact price customer pays"
                                />
                            </div>

                            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                    <Switch
                                        id="combo-active"
                                        checked={form.is_active}
                                        onCheckedChange={(checked) => setForm((f) => ({ ...f, is_active: checked }))}
                                    />
                                    <Label htmlFor="combo-active">Active (visible on storefront)</Label>
                                </div>
                                {previewSavings > 0 && (
                                    <span className="font-semibold text-emerald-400">
                                        Customer saves {formatCurrency(previewSavings)} ({Math.round((previewSavings / originalNum) * 100)}% OFF)
                                    </span>
                                )}
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createCombo.isPending || updateCombo.isPending}
                            >
                                {createCombo.isPending || updateCombo.isPending
                                    ? "Saving..."
                                    : form.id
                                    ? "Save Changes"
                                    : "Create Combo Deal"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
