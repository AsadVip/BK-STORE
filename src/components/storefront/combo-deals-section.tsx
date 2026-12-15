import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Gift, Headphones, Plus, ShoppingBag, Sparkles, Watch, ArrowRight } from "lucide-react";
import { useProducts } from "@/features/catalog/api";
import { useFlashSaleSetting } from "@/features/admin/api";
import { useGuestCart } from "@/lib/cart/guest-cart";
import { trackMetaAddToCart } from "@/lib/meta-pixel";
import { useToast } from "@/components/ui/use-toast";
import { computeSalePrice, formatCurrency } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const COMBO_DISCOUNT_PERCENT = 25;
const COMBO_COUPON_CODE = "COMBO25";

function isEarbudProduct(name: string, slug: string): boolean {
    const s = `${name} ${slug}`.toLowerCase();
    return s.includes("earbud") || s.includes("ebud") || s.includes("hkt") || s.includes("audio") || s.includes("airpod");
}

function isShoeProduct(name: string, slug: string): boolean {
    const s = `${name} ${slug}`.toLowerCase();
    return s.includes("shoe") || s.includes("sneaker") || s.includes("loafer");
}

export function ComboDealsSection() {
    const { data, isLoading } = useProducts({ page: 1, pageSize: 40, sort: "popular" });
    const { data: flashSale } = useFlashSaleSetting();
    const addItem = useGuestCart((s) => s.addItem);
    const setCoupon = useGuestCart((s) => s.setCoupon);
    const { toast } = useToast();
    const navigate = useNavigate();

    const { watches, earbuds } = useMemo(() => {
        const items = (data?.items ?? []).filter((p) => p.in_stock);
        const eb = items.filter((p) => isEarbudProduct(p.name, p.slug));
        const wt = items.filter((p) => !isEarbudProduct(p.name, p.slug) && !isShoeProduct(p.name, p.slug));
        return { watches: wt, earbuds: eb };
    }, [data?.items]);

    const curatedCombos = useMemo(() => {
        if (!watches.length || !earbuds.length) return [];
        const pairs: Array<{ id: string; title: string; subtitle: string; watch: typeof watches[0]; earbud: typeof earbuds[0] }> = [];
        const count = Math.min(4, Math.max(watches.length, earbuds.length));
        for (let i = 0; i < count; i++) {
            const watch = watches[i % watches.length];
            const earbud = earbuds[i % earbuds.length];
            pairs.push({
                id: `combo-${watch.id}-${earbud.id}`,
                title: `${watch.name} + ${earbud.name}`,
                subtitle: "Signature Watch & Wireless Earbuds Duo",
                watch,
                earbud,
            });
        }
        return pairs;
    }, [watches, earbuds]);

    const [selectedWatchId, setSelectedWatchId] = useState<string>("");
    const [selectedEarbudId, setSelectedEarbudId] = useState<string>("");

    const activeWatch = watches.find((w) => w.id === selectedWatchId) || watches[0] || null;
    const activeEarbud = earbuds.find((e) => e.id === selectedEarbudId) || earbuds[0] || null;

    const getEffectivePrice = (p: typeof watches[0]) =>
        computeSalePrice(p.base_price, p.compare_at_price, flashSale).salePrice;

    const handleAddCombo = (
        watch: typeof watches[0],
        earbud: typeof earbuds[0],
        goToCheckout = false,
    ) => {
        const watchPrice = getEffectivePrice(watch);
        const earbudPrice = getEffectivePrice(earbud);

        addItem({
            variant_id: watch.id,
            product_id: watch.id,
            product_slug: watch.slug,
            product_name: watch.name,
            variant_name: "Combo Edition",
            sku: `${watch.slug}-default`,
            unit_price: watchPrice,
            image_url: watch.primary_image_url,
            quantity: 1,
        });

        addItem({
            variant_id: earbud.id,
            product_id: earbud.id,
            product_slug: earbud.slug,
            product_name: earbud.name,
            variant_name: "Combo Edition",
            sku: `${earbud.slug}-default`,
            unit_price: earbudPrice,
            image_url: earbud.primary_image_url,
            quantity: 1,
        });

        setCoupon(COMBO_COUPON_CODE, COMBO_DISCOUNT_PERCENT);

        trackMetaAddToCart({
            id: watch.slug || watch.id,
            name: watch.name,
            unitPrice: watchPrice,
            quantity: 1,
        });
        trackMetaAddToCart({
            id: earbud.slug || earbud.id,
            name: earbud.name,
            unitPrice: earbudPrice,
            quantity: 1,
        });

        toast({
            title: "Combo Added — Extra 25% OFF Applied!",
            description: `${watch.name} + ${earbud.name} added with code ${COMBO_COUPON_CODE}.`,
            variant: "success",
        });

        if (goToCheckout) {
            navigate("/checkout");
        }
    };

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-72 rounded-3xl" />
                ))}
            </div>
        );
    }

    if (!watches.length || !earbuds.length) {
        return (
            <div className="rounded-3xl neon-card p-8 text-center space-y-4">
                <Gift className="h-12 w-12 text-neon-cyan mx-auto" />
                <h2 className="font-display text-2xl font-black text-white">Watch + Earbuds Combo Deals</h2>
                <p className="text-sm text-text-secondary max-w-md mx-auto">
                    Add any Watch &amp; Wireless Earbuds to your cart and use code <span className="font-mono font-bold text-neon-cyan">COMBO25</span> at checkout for an instant 25% OFF.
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

    const customWatchPrice = activeWatch ? getEffectivePrice(activeWatch) : 0;
    const customEarbudPrice = activeEarbud ? getEffectivePrice(activeEarbud) : 0;
    const customOriginal = customWatchPrice + customEarbudPrice;
    const customFinal = Math.round(customOriginal * (1 - COMBO_DISCOUNT_PERCENT / 100));

    return (
        <div className="space-y-10">
            {/* Interactive Build Your Own Combo */}
            {activeWatch && activeEarbud && (
                <section className="rounded-3xl neon-card p-5 sm:p-8 relative overflow-hidden">
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(0,210,255,0.16),transparent_60%)]" />
                    <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-center">
                        <div className="lg:col-span-7 space-y-5">
                            <div>
                                <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-neon-cyan bg-neon-blue/15 border border-neon-cyan/35 px-3 py-1 rounded-full">
                                    <Sparkles className="h-3.5 w-3.5" /> Build Your Own Duo
                                </span>
                                <h2 className="mt-2 font-display text-xl sm:text-3xl font-black text-white">
                                    Pair Any Watch + Earbuds for{" "}
                                    <span className="text-neon-cyan">25% OFF</span>
                                </h2>
                                <p className="mt-1 text-xs sm:text-sm text-text-secondary">
                                    Select your favourite timepiece and wireless earbuds below. Coupon <span className="font-mono font-bold text-neon-cyan">COMBO25</span> applies automatically.
                                </p>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label htmlFor="combo-watch-select" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-neon-cyan">
                                        <Watch className="h-3.5 w-3.5" /> 1. Choose Watch
                                    </label>
                                    <select
                                        id="combo-watch-select"
                                        value={activeWatch.id}
                                        onChange={(e) => setSelectedWatchId(e.target.value)}
                                        className="w-full h-11 rounded-xl border border-neon-sky/35 bg-[#040B1D] px-3 text-xs sm:text-sm font-semibold text-white focus:border-neon-cyan focus:outline-none"
                                    >
                                        {watches.map((w) => (
                                            <option key={w.id} value={w.id} className="bg-[#040B1D] text-white">
                                                {w.name} — {formatCurrency(getEffectivePrice(w))}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="combo-earbud-select" className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-neon-cyan">
                                        <Headphones className="h-3.5 w-3.5" /> 2. Choose Earbuds
                                    </label>
                                    <select
                                        id="combo-earbud-select"
                                        value={activeEarbud.id}
                                        onChange={(e) => setSelectedEarbudId(e.target.value)}
                                        className="w-full h-11 rounded-xl border border-neon-sky/35 bg-[#040B1D] px-3 text-xs sm:text-sm font-semibold text-white focus:border-neon-cyan focus:outline-none"
                                    >
                                        {earbuds.map((eb) => (
                                            <option key={eb.id} value={eb.id} className="bg-[#040B1D] text-white">
                                                {eb.name} — {formatCurrency(getEffectivePrice(eb))}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 pt-1">
                                <div>
                                    <p className="text-[11px] uppercase tracking-wider text-text-secondary font-bold">Combo Total (25% OFF)</p>
                                    <div className="flex items-baseline gap-2">
                                        <span className="font-display text-2xl sm:text-3xl font-black text-neon-cyan">
                                            {formatCurrency(customFinal)}
                                        </span>
                                        <span className="text-sm text-slate-400 line-through">
                                            {formatCurrency(customOriginal)}
                                        </span>
                                        <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                                            Save {formatCurrency(customOriginal - customFinal)}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2.5 sm:ml-auto">
                                    <button
                                        type="button"
                                        onClick={() => handleAddCombo(activeWatch, activeEarbud, false)}
                                        className="inline-flex items-center gap-2 rounded-full btn-electric px-5 py-3 text-xs font-black uppercase tracking-wider"
                                    >
                                        <ShoppingBag className="h-4 w-4" /> Add Combo
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleAddCombo(activeWatch, activeEarbud, true)}
                                        className="inline-flex items-center gap-2 rounded-full btn-chrome px-6 py-3 text-xs font-black uppercase tracking-wider"
                                    >
                                        Order Combo Now <ArrowRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Visual Duo Preview */}
                        <div className="lg:col-span-5 grid grid-cols-2 gap-3 items-center relative">
                            <Link
                                to={`/product/${activeWatch.slug}`}
                                className="group rounded-2xl border border-neon-sky/30 bg-[#040B1D] p-2.5 text-center hover:border-neon-cyan transition-colors"
                            >
                                <div className="aspect-square rounded-xl overflow-hidden bg-[#020612] mb-2">
                                    {activeWatch.primary_image_url ? (
                                        <img
                                            src={activeWatch.primary_image_url}
                                            alt={activeWatch.name}
                                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-neon-cyan font-bold text-xs">Watch</div>
                                    )}
                                </div>
                                <p className="text-xs font-bold text-white line-clamp-1">{activeWatch.name}</p>
                                <p className="text-[11px] font-extrabold text-neon-cyan mt-0.5">{formatCurrency(customWatchPrice)}</p>
                            </Link>

                            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-[#0A4BFF] to-[#00D2FF] text-white shadow-[0_0_16px_rgba(0,210,255,0.65)] border border-white/40">
                                <Plus className="h-4 w-4" />
                            </div>

                            <Link
                                to={`/product/${activeEarbud.slug}`}
                                className="group rounded-2xl border border-neon-sky/30 bg-[#040B1D] p-2.5 text-center hover:border-neon-cyan transition-colors"
                            >
                                <div className="aspect-square rounded-xl overflow-hidden bg-[#020612] mb-2">
                                    {activeEarbud.primary_image_url ? (
                                        <img
                                            src={activeEarbud.primary_image_url}
                                            alt={activeEarbud.name}
                                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-neon-cyan font-bold text-xs">Earbuds</div>
                                    )}
                                </div>
                                <p className="text-xs font-bold text-white line-clamp-1">{activeEarbud.name}</p>
                                <p className="text-[11px] font-extrabold text-neon-cyan mt-0.5">{formatCurrency(customEarbudPrice)}</p>
                            </Link>
                        </div>
                    </div>
                </section>
            )}

            {/* Curated Ready-Made Combos Grid */}
            <section className="space-y-5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                        <h3 className="font-display text-xl sm:text-2xl font-black text-white">
                            Best-Selling <span className="text-neon-cyan">Watch + Earbuds</span> Bundles
                        </h3>
                        <p className="text-xs sm:text-sm text-text-secondary">
                            Limited-time New Year combo pricing with free nationwide Cash on Delivery.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {curatedCombos.map((combo) => {
                        const wPrice = getEffectivePrice(combo.watch);
                        const ePrice = getEffectivePrice(combo.earbud);
                        const origTotal = wPrice + ePrice;
                        const finalTotal = Math.round(origTotal * (1 - COMBO_DISCOUNT_PERCENT / 100));
                        const savings = origTotal - finalTotal;

                        return (
                            <div key={combo.id} className="rounded-3xl neon-card neon-card-hover p-5 flex flex-col justify-between gap-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0A4BFF] to-[#00C8FF] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                                            −25% COMBO DEAL
                                        </span>
                                        <h4 className="mt-2 font-display text-base sm:text-lg font-black text-white leading-snug">
                                            {combo.title}
                                        </h4>
                                        <p className="text-xs text-text-secondary mt-0.5">{combo.subtitle}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <Link
                                        to={`/product/${combo.watch.slug}`}
                                        className="rounded-2xl border border-neon-sky/20 bg-[#040B1D] p-2 hover:border-neon-cyan transition-colors"
                                    >
                                        <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#020612] mb-1.5">
                                            {combo.watch.primary_image_url && (
                                                <img
                                                    src={combo.watch.primary_image_url}
                                                    alt={combo.watch.name}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover"
                                                />
                                            )}
                                        </div>
                                        <p className="text-[11px] font-bold text-white line-clamp-1">{combo.watch.name}</p>
                                    </Link>
                                    <Link
                                        to={`/product/${combo.earbud.slug}`}
                                        className="rounded-2xl border border-neon-sky/20 bg-[#040B1D] p-2 hover:border-neon-cyan transition-colors"
                                    >
                                        <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#020612] mb-1.5">
                                            {combo.earbud.primary_image_url && (
                                                <img
                                                    src={combo.earbud.primary_image_url}
                                                    alt={combo.earbud.name}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover"
                                                />
                                            )}
                                        </div>
                                        <p className="text-[11px] font-bold text-white line-clamp-1">{combo.earbud.name}</p>
                                    </Link>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neon-sky/15">
                                    <div>
                                        <div className="flex items-baseline gap-2">
                                            <span className="font-display text-xl font-black text-neon-cyan">
                                                {formatCurrency(finalTotal)}
                                            </span>
                                            <span className="text-xs text-slate-400 line-through">
                                                {formatCurrency(origTotal)}
                                            </span>
                                        </div>
                                        <p className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 mt-0.5">
                                            <Check className="h-3 w-3" /> Save {formatCurrency(savings)} • Free Delivery
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => handleAddCombo(combo.watch, combo.earbud, true)}
                                        className="inline-flex items-center gap-1.5 rounded-full btn-chrome px-5 py-2.5 text-xs font-black uppercase tracking-wider"
                                    >
                                        Claim 25% OFF <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
