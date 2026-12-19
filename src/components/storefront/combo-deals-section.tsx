import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Gift, ShoppingBag } from "lucide-react";
import { useComboDeals, type ComboDeal } from "@/features/admin/api";
import { useGuestCart } from "@/lib/cart/guest-cart";
import { trackMetaAddToCart } from "@/lib/meta-pixel";
import { useToast } from "@/components/ui/use-toast";
import { formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Splits an exact Admin-set combo_price across the bundle's real catalog items
 * so order_items retain valid product/variant UUIDs and the cart subtotal matches combo_price.
 */
function allocateComboUnitPrices(deal: ComboDeal): number[] {
    const items = deal.items;
    if (!items.length) return [];

    const totalTarget = Math.max(0, Number(deal.combo_price) || 0);
    const weights = items.map((it) => Math.max(0, (Number(it.unit_price) || 0) * it.quantity));
    const totalWeight = weights.reduce((s, w) => s + w, 0);
    const totalQty = items.reduce((s, it) => s + it.quantity, 0);

    let allocatedSum = 0;
    return items.map((it, idx) => {
        const isLast = idx === items.length - 1;
        if (isLast) {
            const remaining = Math.max(0, totalTarget - allocatedSum);
            return it.quantity === 1
                ? Math.round(remaining * 100) / 100
                : Math.round((remaining / it.quantity) * 100) / 100;
        }
        const ratio = totalWeight > 0 ? weights[idx] / totalWeight : it.quantity / Math.max(1, totalQty);
        const rawLine = totalTarget * ratio;
        const unit = Math.round(rawLine / it.quantity);
        allocatedSum += unit * it.quantity;
        return unit;
    });
}

export function ComboDealsSection() {
    const { data, isLoading } = useComboDeals(true);
    const addItem = useGuestCart((s) => s.addItem);
    const couponCode = useGuestCart((s) => s.couponCode);
    const removeCoupon = useGuestCart((s) => s.removeCoupon);
    const { toast } = useToast();
    const navigate = useNavigate();

    const deals = data?.deals ?? [];

    const handleAddCombo = (deal: ComboDeal, goToCheckout = false) => {
        if (!deal.items.length) return;

        // Ensure no legacy auto-COMBO25 coupon stacks on top of the Admin's exact combo price
        if (couponCode === "COMBO25") {
            removeCoupon();
        }

        const unitPrices = allocateComboUnitPrices(deal);

        deal.items.forEach((item, idx) => {
            const unitPrice = unitPrices[idx] ?? 0;
            const comboLabel = item.variant_name
                ? `${item.variant_name} · Combo: ${deal.title}`
                : `Combo: ${deal.title}`;

            addItem({
                variant_id: item.variant_id || item.product_id,
                product_id: item.product_id,
                product_slug: item.product_slug,
                product_name: item.product_name,
                variant_name: comboLabel,
                sku: item.sku || `${item.product_slug || item.product_id}-combo`,
                unit_price: unitPrice,
                image_url: item.image_url || deal.image_url || null,
                quantity: item.quantity,
            });

            trackMetaAddToCart({
                id: item.product_slug || item.product_id,
                name: item.product_name,
                unitPrice,
                quantity: item.quantity,
            });
        });

        toast({
            title: "Combo Added to Cart!",
            description: `${deal.title} — ${formatCurrency(deal.combo_price)}`,
            variant: "success",
        });

        if (goToCheckout) {
            navigate("/checkout");
        }
    };

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-72 rounded-3xl" />
                ))}
            </div>
        );
    }

    if (!deals.length) {
        return (
            <div className="rounded-3xl neon-card p-8 sm:p-12 text-center space-y-4">
                <Gift className="h-12 w-12 text-neon-cyan mx-auto" />
                <h2 className="font-display text-xl sm:text-2xl font-black text-white">
                    No Combo Deals Active Right Now
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary max-w-md mx-auto">
                    Check back soon for new curated bundles, or explore our full collection below.
                </p>
                <Link
                    to="/shop"
                    className="inline-flex items-center gap-2 rounded-full btn-chrome px-7 py-3 font-display text-xs font-black uppercase tracking-wider"
                >
                    Browse All Products <ArrowRight className="h-4 w-4" />
                </Link>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {deals.map((deal) => {
                const origPrice = Number(deal.original_price) || 0;
                const comboPrice = Number(deal.combo_price) || 0;
                const hasSavings = origPrice > comboPrice && comboPrice > 0;
                const savings = hasSavings ? origPrice - comboPrice : 0;
                const savingsPct = hasSavings ? Math.round((savings / origPrice) * 100) : 0;

                return (
                    <div
                        key={deal.id}
                        className="rounded-3xl neon-card neon-card-hover p-5 flex flex-col justify-between gap-4"
                    >
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                {deal.badge_text && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0A4BFF] to-[#00C8FF] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                                        {deal.badge_text}
                                    </span>
                                )}
                                {hasSavings && savingsPct > 0 && (
                                    <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                                        −{savingsPct}% OFF
                                    </span>
                                )}
                            </div>

                            <h3 className="font-display text-base sm:text-xl font-black text-white leading-snug">
                                {deal.title}
                            </h3>
                            {deal.description && (
                                <p className="text-xs text-text-secondary leading-relaxed">{deal.description}</p>
                            )}
                        </div>

                        {/* Visual: Admin Banner Image OR Included Product Grid */}
                        {deal.image_url ? (
                            <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden border border-neon-sky/20 bg-[#020612]">
                                <img
                                    src={deal.image_url}
                                    alt={deal.title}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        ) : (
                            <div
                                className={`grid gap-2.5 ${
                                    deal.items.length >= 3 ? "grid-cols-3" : "grid-cols-2"
                                }`}
                            >
                                {deal.items.slice(0, 3).map((item, idx) => {
                                    const img = (
                                        <div className="aspect-square rounded-xl overflow-hidden bg-[#020612] mb-1.5">
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.product_name}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-[10px] text-neon-cyan font-bold">
                                                    BK
                                                </div>
                                            )}
                                        </div>
                                    );
                                    const cardBody = (
                                        <>
                                            {img}
                                            <p className="text-[11px] font-bold text-white line-clamp-1">
                                                {item.quantity > 1 ? `${item.quantity}× ` : ""}
                                                {item.product_name}
                                            </p>
                                        </>
                                    );
                                    return item.product_slug ? (
                                        <Link
                                            key={`${item.product_id}-${idx}`}
                                            to={`/product/${item.product_slug}`}
                                            className="rounded-2xl border border-neon-sky/20 bg-[#040B1D] p-2 hover:border-neon-cyan transition-colors"
                                        >
                                            {cardBody}
                                        </Link>
                                    ) : (
                                        <div
                                            key={`${item.product_id}-${idx}`}
                                            className="rounded-2xl border border-neon-sky/20 bg-[#040B1D] p-2"
                                        >
                                            {cardBody}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Included items summary pills */}
                        <div className="flex flex-wrap gap-1.5">
                            {deal.items.map((item, idx) => (
                                <span
                                    key={`pill-${item.product_id}-${idx}`}
                                    className="inline-flex items-center gap-1 rounded-full border border-neon-sky/25 bg-[#040B1D] px-2.5 py-0.5 text-[11px] text-slate-200 font-medium"
                                >
                                    <Check className="h-3 w-3 text-neon-cyan shrink-0" />
                                    {item.quantity > 1 ? `${item.quantity}× ` : ""}
                                    {item.product_name}
                                    {item.variant_name ? ` (${item.variant_name})` : ""}
                                </span>
                            ))}
                        </div>

                        {/* Exact Admin Pricing & Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neon-sky/15">
                            <div>
                                <div className="flex items-baseline gap-2 flex-wrap">
                                    <span className="font-display text-xl sm:text-2xl font-black text-neon-cyan">
                                        {formatCurrency(comboPrice)}
                                    </span>
                                    {hasSavings && (
                                        <span className="text-xs text-slate-400 line-through">
                                            {formatCurrency(origPrice)}
                                        </span>
                                    )}
                                </div>
                                {hasSavings ? (
                                    <p className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 mt-0.5">
                                        <Check className="h-3 w-3" /> Save {formatCurrency(savings)} · Free Delivery
                                    </p>
                                ) : (
                                    <p className="text-[11px] font-medium text-text-secondary mt-0.5">
                                        Free Cash on Delivery nationwide
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => handleAddCombo(deal, false)}
                                    className="inline-flex items-center gap-1.5 rounded-full btn-electric px-4 py-2.5 text-xs font-black uppercase tracking-wider"
                                >
                                    <ShoppingBag className="h-3.5 w-3.5" /> Add
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleAddCombo(deal, true)}
                                    className="inline-flex items-center gap-1.5 rounded-full btn-chrome px-5 py-2.5 text-xs font-black uppercase tracking-wider"
                                >
                                    Order Now <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
