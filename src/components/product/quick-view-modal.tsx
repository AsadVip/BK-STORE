import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Minus, ShoppingBag, Check } from "lucide-react";
import { useQuickView } from "@/lib/cart/use-quick-view-store";
import { useGuestCart } from "@/lib/cart/guest-cart";
import { useProductVariantsById, useProductDetailsById } from "@/features/catalog/api";
import { useFlashSaleSetting } from "@/features/admin/api";
import { computeSalePrice, formatCurrency, resolveEffectiveVariantPricing } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";
import { trackMetaViewContent, trackMetaAddToCart } from "@/lib/meta-pixel";

export function QuickViewModal() {
    const { product, isOpen, closeQuickView } = useQuickView();
    const addItem = useGuestCart((s) => s.addItem);
    const { toast } = useToast();
    const navigate = useNavigate();
    const { data: flashSale } = useFlashSaleSetting();

    const [quantity, setQuantity] = useState(1);
    const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
    const trackedOpenProductIdRef = useRef<string | null>(null);

    const { data: dbVariants = [] } = useProductVariantsById(product?.id);
    const { data: productDetails } = useProductDetailsById(product?.id);

    useEffect(() => {
        if (isOpen && product?.id) {
            if (trackedOpenProductIdRef.current !== product.id) {
                trackedOpenProductIdRef.current = product.id;
                const { basePrice: initialBase, compareAtPrice: initialCompare } = resolveEffectiveVariantPricing(
                    product.base_price,
                    product.compare_at_price,
                    dbVariants,
                );
                const { salePrice: initialPrice } = computeSalePrice(
                    initialBase,
                    initialCompare,
                    flashSale,
                );
                const contentId = product.slug || product.id;
                trackMetaViewContent({
                    id: contentId,
                    name: product.name,
                    price: initialPrice,
                    category: product.brand_name || null,
                });
            }
        } else if (!isOpen) {
            trackedOpenProductIdRef.current = null;
        }
    }, [isOpen, product?.id]);

    useEffect(() => {
        if (dbVariants && dbVariants.length > 0) {
            setSelectedVariantId(dbVariants[0].id);
        } else {
            setSelectedVariantId(null);
        }
        setQuantity(1);
    }, [product?.id, dbVariants]);

    if (!product) return null;

    const activeVariant = dbVariants.find((v: any) => v.id === selectedVariantId) || dbVariants[0] || null;
    const { basePrice, compareAtPrice: rawCompareAt } = resolveEffectiveVariantPricing(
        product.base_price,
        product.compare_at_price,
        dbVariants,
        activeVariant,
    );
    const activeImage = activeVariant?.image_url || product.primary_image_url;
    const activeSku = activeVariant?.sku || `${product.slug}-default`;

    const { isOnSale, salePrice, compareAt, discountPercent } = computeSalePrice(basePrice, rawCompareAt, flashSale);

    const outOfStock = activeVariant
        ? (activeVariant as any).stock_quantity <= 0
        : !product.in_stock;

    const displayDescription =
        (productDetails as any)?.description ||
        (product as any)?.description ||
        "Crafted with precision, high-grade materials, and timeless elegance. Verified build quality with fast cash on delivery across Pakistan.";

    const handleAddToCart = () => {
        const variantName = activeVariant
            ? activeVariant.name || activeVariant.title || activeVariant.sku || "Selected Variant"
            : null;
        const contentId = product.slug || product.id;

        addItem({
            variant_id: activeVariant?.id || product.id,
            product_id: product.id,
            product_slug: product.slug,
            product_name: product.name,
            variant_name: variantName,
            sku: activeSku,
            unit_price: salePrice,
            image_url: activeImage,
            quantity: quantity,
        });
        trackMetaAddToCart({
            id: contentId,
            name: product.name,
            unitPrice: salePrice,
            quantity,
        });
        toast({
            title: "Added to Cart",
            description: `${product.name} ${variantName ? `(${variantName})` : ""}`,
            variant: "success",
        });
        closeQuickView();
    };

    const handleBuyNow = () => {
        const variantName = activeVariant
            ? activeVariant.name || activeVariant.title || activeVariant.sku || "Selected Variant"
            : null;
        const contentId = product.slug || product.id;

        addItem({
            variant_id: activeVariant?.id || product.id,
            product_id: product.id,
            product_slug: product.slug,
            product_name: product.name,
            variant_name: variantName,
            sku: activeSku,
            unit_price: salePrice,
            image_url: activeImage,
            quantity: quantity,
        });
        trackMetaAddToCart({
            id: contentId,
            name: product.name,
            unitPrice: salePrice,
            quantity,
        });
        closeQuickView();
        navigate("/checkout");
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-black/85 backdrop-blur-md"
                        onClick={closeQuickView}
                    />

                    {/* Modal Window */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl neon-card shadow-2xl"
                    >
                        {/* Close button */}
                        <button
                            type="button"
                            onClick={closeQuickView}
                            className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-neon-sky/40 bg-[#040B1E]/90 text-white transition-all hover:bg-neon-cyan hover:text-slate-950 hover:scale-110 active:scale-95 shadow-md"
                            aria-label="Close modal"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <div className="grid md:grid-cols-2 gap-5 sm:gap-6 p-5 sm:p-8">
                            {/* Product Image */}
                            <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#030816] border border-neon-sky/25">
                                {activeImage ? (
                                    <img
                                        src={activeImage}
                                        alt={product.name}
                                        className="h-full w-full object-cover object-center transition-all duration-300"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center font-display text-2xl text-chrome font-black">
                                        BK STORE
                                    </div>
                                )}

                                {discountPercent > 0 && !outOfStock && (
                                    <span className="absolute top-3 left-3 bg-gradient-to-r from-[#0A4BFF] to-[#00C8FF] text-white text-xs font-extrabold px-2.5 py-1 rounded-full shadow-neon border border-neon-cyan/50">
                                        −{discountPercent}% OFF
                                    </span>
                                )}

                                {outOfStock && (
                                    <span className="absolute top-3 left-3 bg-slate-900 text-slate-200 text-xs font-bold px-2.5 py-1 rounded-full border border-slate-700">
                                        Out of Stock
                                    </span>
                                )}
                            </div>

                            {/* Product Details & Actions */}
                            <div className="flex flex-col justify-between space-y-4">
                                <div>
                                    <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-neon-cyan">
                                        {product.brand_name || "BK COLLECTION"}
                                    </span>
                                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white mt-1 leading-snug">
                                        {product.name}
                                    </h2>

                                    {/* Price Display */}
                                    <div className="mt-2.5 flex items-baseline gap-2.5 flex-wrap">
                                        <span className="font-sans text-xl sm:text-2xl font-extrabold text-neon-cyan">
                                            {formatCurrency(salePrice)}
                                        </span>
                                        {isOnSale && compareAt && compareAt > salePrice && (
                                            <span className="text-sm font-medium text-slate-400 line-through">
                                                {formatCurrency(compareAt)}
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-3 text-xs sm:text-sm text-text-secondary leading-relaxed line-clamp-3 font-medium">
                                        {displayDescription}
                                    </p>

                                    {/* Dynamic Product Variants */}
                                    {dbVariants && dbVariants.length > 0 && (
                                        <div className="mt-4 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                                    Available Variants ({dbVariants.length})
                                                </label>
                                                {activeVariant && (
                                                    <span className="text-[11px] font-mono text-text-secondary">
                                                        SKU: {activeSku}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap gap-2 pt-0.5">
                                                {dbVariants.map((variant: any) => {
                                                    const isSelected = selectedVariantId === variant.id;
                                                    const isVarOutOfStock = variant.stock_quantity <= 0;
                                                    const variantLabel =
                                                        variant.name ||
                                                        variant.title ||
                                                        variant.option_values?.name ||
                                                        variant.sku ||
                                                        "Option";

                                                    return (
                                                        <button
                                                            key={variant.id}
                                                            type="button"
                                                            onClick={() => setSelectedVariantId(variant.id)}
                                                            className={`group relative h-10 px-3.5 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 border ${
                                                                isSelected
                                                                    ? "btn-electric text-white border-neon-cyan shadow-neon"
                                                                    : "bg-[#050E24] text-slate-200 border-neon-sky/30 hover:border-neon-cyan"
                                                            } ${isVarOutOfStock ? "opacity-55" : ""}`}
                                                        >
                                                            <span>{variantLabel}</span>
                                                            {variant.price && variant.price !== product.base_price && (
                                                                <span className="text-[10px] opacity-80">
                                                                    ({formatCurrency(variant.price)})
                                                                </span>
                                                            )}
                                                            {isSelected && <Check className="h-3.5 w-3.5 text-white" />}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Quantity Selector */}
                                    <div className="mt-4 flex items-center gap-4">
                                        <label className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                            Quantity:
                                        </label>
                                        <div className="flex items-center rounded-xl border border-neon-sky/35 bg-[#040B1D]">
                                            <button
                                                type="button"
                                                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                                className="flex h-9 w-9 items-center justify-center text-slate-300 hover:text-neon-cyan transition-colors"
                                                aria-label="Decrease quantity"
                                            >
                                                <Minus className="h-4 w-4" />
                                            </button>
                                            <span className="w-8 text-center font-mono text-sm font-bold text-white">
                                                {quantity}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setQuantity(quantity + 1)}
                                                className="flex h-9 w-9 items-center justify-center text-slate-300 hover:text-neon-cyan transition-colors"
                                                aria-label="Increase quantity"
                                            >
                                                <Plus className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="space-y-2.5 pt-4 border-t border-neon-sky/20">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        <button
                                            type="button"
                                            onClick={handleAddToCart}
                                            disabled={outOfStock}
                                            className="w-full rounded-full btn-electric font-display font-extrabold text-white h-11 sm:h-12 text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50"
                                        >
                                            <ShoppingBag className="h-4 w-4" /> Add to Cart
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleBuyNow}
                                            disabled={outOfStock}
                                            className="w-full rounded-full btn-chrome font-display font-black h-11 sm:h-12 text-xs uppercase tracking-wider flex items-center justify-center disabled:opacity-50"
                                        >
                                            Buy Now
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
