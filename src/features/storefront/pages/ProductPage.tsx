import { useEffect, useState, useMemo, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSEO } from "@/lib/seo";
import {
    Heart,
    Minus,
    Plus,
    ShoppingCart,
    Star,
    Truck,
    ShieldCheck,
    MapPin,
    Phone,
    Mail,
    Clock,
    Award,
    ZoomIn,
    Eye,
    ShoppingBag,
    X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useProduct, useProductReviews } from "@/features/catalog/api";
import { useFlashSaleSetting } from "@/features/admin/api";
import { useGuestCart } from "@/lib/cart/guest-cart";
import { useGuestWishlist } from "@/lib/cart/guest-wishlist";
import { useAuth } from "@/app/providers/AuthProvider";
import { supabase } from "@/lib/supabase/client";
import { cn, computeSalePrice, formatCurrency, formatDate, resolveEffectiveVariantPricing } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/use-toast";
import { WhyChooseUsComparison } from "@/components/storefront/why-choose-us";
import { HearFromCustomers } from "@/components/storefront/hear-from-customers";
import { YouMayAlsoLike, recordProductView } from "@/components/product/you-may-also-like";
import { SimpleLoader } from "@/components/ui/simple-loader";
import { trackMetaViewContent, trackMetaAddToCart, trackMetaContact } from "@/lib/meta-pixel";

function getVariantImageUrl(variant: unknown): string | null {
    if (!variant || typeof variant !== "object") return null;
    const v = variant as { image_url?: unknown; option_values?: unknown };
    if (typeof v.image_url === "string" && v.image_url) return v.image_url;
    if (v.option_values && typeof v.option_values === "object") {
        const ovUrl = (v.option_values as { image_url?: unknown }).image_url;
        if (typeof ovUrl === "string" && ovUrl) return ovUrl;
    }
    return null;
}

function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
    return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24">
            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
        </svg>
    );
}

function AnimatedCounter({ end, duration = 1800, suffix = "" }: { end: number; duration?: number; suffix?: string }) {
    const [count, setCount] = useState(0);
    const [started, setStarted] = useState(false);

    const handleViewportEnter = () => {
        if (started) return;
        setStarted(true);
        let startTimestamp: number | null = null;
        const step = (timestamp: number) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(easeProgress * end));
            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                setCount(end);
            }
        };
        window.requestAnimationFrame(step);
    };

    return (
        <motion.span onViewportEnter={handleViewportEnter} viewport={{ once: true }}>
            {count.toLocaleString()}
            {suffix}
        </motion.span>
    );
}

const STORE_REVIEWS_MOCK = [
    {
        id: "sr-1",
        author: "Ranareyan",
        date: "07/21/2026",
        rating: 5,
        comment: "Excellent service! Delivered well-packaged item in perfect condition with fast shipping.",
        productName: "Sabr Unique Watch",
    },
    {
        id: "sr-2",
        author: "Hamza Malik",
        date: "07/15/2026",
        rating: 5,
        comment: "Top-notch build quality and finish. Highly recommended store for luxury accessories in Pakistan.",
        productName: "Executive Strap Automatic",
    },
    {
        id: "sr-3",
        author: "Usman Tariq",
        date: "07/04/2026",
        rating: 5,
        comment: "Very polite WhatsApp support and super fast delivery to Lahore.",
        productName: "Premium Chronograph Edition",
    },
];

export default function ProductPage() {
    const { slug } = useParams();
    const navigate = useNavigate();
    const { data: product, isLoading } = useProduct(slug);

    const productSchema = useMemo(() => {
        if (!product) return null;
        const imageUrls = product.images?.length
            ? product.images.map((img) => img.url)
            : product.primary_image_url
            ? [product.primary_image_url]
            : ["https://bktajir.com/logo.png"];

        return {
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            image: imageUrls,
            description: product.description || `Buy ${product.name} at BK Store (bktajir.com). Quality checked with Cash on Delivery in Pakistan.`,
            brand: {
                "@type": "Brand",
                name: product.brand?.name || "BK Store",
            },
            offers: {
                "@type": "Offer",
                url: `https://bktajir.com/product/${product.slug || slug}`,
                priceCurrency: "PKR",
                price: product.base_price,
                availability: product.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
                itemCondition: "https://schema.org/NewCondition",
                seller: {
                    "@type": "Organization",
                    name: "BK Store — BK Tajir",
                    url: "https://bktajir.com",
                },
            },
        };
    }, [product, slug]);

    useSEO({
        title: product ? `${product.name} — Buy Online in Pakistan | BK Store — BK Tajir` : "Luxury Timepiece | BK Store — BK Tajir",
        description: product
            ? `${product.description?.slice(0, 150) || `Buy ${product.name} online in Pakistan at BK Store (BK Tajir / bktajir.com)`}. Verified quality with Cash on Delivery nationwide.`
            : undefined,
        canonicalPath: `/product/${slug}`,
        image: product?.primary_image_url || product?.images?.[0]?.url || undefined,
        type: "product",
        schema: productSchema,
    });

    const { data: reviews, refetch: refetchReviews } = useProductReviews(product?.id);
    const { data: flashSale } = useFlashSaleSetting();
    const { user } = useAuth();
    const addItem = useGuestCart((s) => s.addItem);
    const toggleWishlist = useGuestWishlist((s) => s.toggle);
    const isWishlisted = useGuestWishlist((s) => (product ? s.has(product.id) : false));
    const { toast } = useToast();

    const [selectedImage, setSelectedImage] = useState(0);
    const [preferVariantImg, setPreferVariantImg] = useState(false);
    const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
    const [quantity, setQuantity] = useState(1);
    const [showStickyBar, setShowStickyBar] = useState(false);

    const [reviewTab, setReviewTab] = useState<"product" | "store">("product");
    const [showWriteReview, setShowWriteReview] = useState(false);
    const [newRating, setNewRating] = useState(5);
    const [newTitle, setNewTitle] = useState("");
    const [newComment, setNewComment] = useState("");
    const [isSubmittingReview, setIsSubmittingReview] = useState(false);

    const [isZoomed, setIsZoomed] = useState(false);
    const [viewerCount] = useState(() => Math.floor(Math.random() * 15) + 20);
    const lastViewedProductIdRef = useRef<string | null>(null);

    useEffect(() => {
        if (product?.id) {
            recordProductView(
                product.id,
                product.slug,
                (product.categories ?? []).map((c: any) => c.id),
            );
            if (lastViewedProductIdRef.current !== product.id) {
                lastViewedProductIdRef.current = product.id;
                const { basePrice: initialBase, compareAtPrice: initialCompare } = resolveEffectiveVariantPricing(
                    product.base_price,
                    product.compare_at_price,
                    product.variants,
                );
                const { salePrice: initialPrice } = computeSalePrice(initialBase, initialCompare, flashSale);
                trackMetaViewContent({
                    id: product.slug || product.id,
                    name: product.name,
                    price: initialPrice,
                    category: product.categories?.[0]?.name || product.brand?.name || null,
                });
            }
        }
        const firstVarImg = getVariantImageUrl(product?.variants?.[0]);

        if (firstVarImg && product?.images?.length) {
            const idx = product.images.findIndex((img) => img.url === firstVarImg);
            if (idx !== -1) {
                setSelectedImage(idx);
                setPreferVariantImg(false);
            } else {
                setSelectedImage(0);
                setPreferVariantImg(true);
            }
        } else {
            setSelectedImage(0);
            setPreferVariantImg(Boolean(firstVarImg));
        }
        setSelectedVariantId(null);
        setQuantity(1);
    }, [product?.id]);

    useEffect(() => {
        const onScroll = () => setShowStickyBar(window.scrollY > 540);
        window.addEventListener("scroll", onScroll);
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const deliveryDates = (() => {
        const today = new Date();
        const dispatchDate = new Date(today);
        dispatchDate.setDate(today.getDate() + 1);
        const deliveryDate = new Date(today);
        deliveryDate.setDate(today.getDate() + 2);
        const formatShortDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        return {
            order: formatShortDate(today),
            dispatch: formatShortDate(dispatchDate),
            delivery: formatShortDate(deliveryDate),
        };
    })();

    if (isLoading) return <SimpleLoader minHeight="min-h-[75vh]" label="Loading product..." />;
    if (!product) {
        return (
            <div className="container-bk py-20">
                <EmptyState
                    icon={ShieldCheck}
                    title="Product not found"
                    description="The product you're looking for doesn't exist or has been removed."
                    action={
                        <Link
                            to="/shop"
                            className="inline-flex items-center rounded-full btn-chrome px-7 py-3 text-xs font-black uppercase tracking-wider"
                        >
                            Back to Shop
                        </Link>
                    }
                />
            </div>
        );
    }

    const selectedVariant = product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0] ?? null;
    const selectedVariantImgUrl = getVariantImageUrl(selectedVariant);
    const { basePrice, compareAtPrice: rawCompareAt } = resolveEffectiveVariantPricing(
        product.base_price,
        product.compare_at_price,
        product.variants,
        selectedVariant,
    );

    const { salePrice, compareAt } = computeSalePrice(basePrice, rawCompareAt, flashSale);
    const stockCount = selectedVariant && selectedVariant.stock_quantity > 0 ? selectedVariant.stock_quantity : 500;
    const inStock = selectedVariant ? selectedVariant.stock_quantity > 0 : product.in_stock;

    const handleAddToCart = (redirect = false) => {
        const variantId = selectedVariant?.id ?? product.id;
        const variantName = selectedVariant?.name ?? "Standard Edition";
        const sku = selectedVariant?.sku ?? `${product.slug}-default`;

        addItem({
            variant_id: variantId,
            product_id: product.id,
            product_slug: product.slug,
            product_name: product.name,
            variant_name: variantName,
            sku: sku,
            unit_price: salePrice,
            image_url: selectedVariantImgUrl || product.primary_image_url,
            quantity,
        });

        trackMetaAddToCart({
            id: product.slug || product.id,
            name: product.name,
            unitPrice: salePrice,
            quantity,
        });

        toast({
            title: "Added to Cart",
            description: `${quantity} × ${product.name}`,
            variant: "success",
        });

        if (redirect) {
            navigate("/checkout");
        }
    };

    const handleWhatsAppOrder = () => {
        trackMetaAddToCart({
            id: product.slug || product.id,
            name: product.name,
            unitPrice: salePrice,
            quantity,
        });
        trackMetaContact("whatsapp_product_order");
        const phoneNumber = "923286870670";
        const variantStr = selectedVariant?.name ? ` (${selectedVariant.name})` : "";
        const msg = `Hi BK Store! I want to order:\n*Product:* ${product.name}${variantStr}\n*Price:* ${formatCurrency(salePrice)}\n*Quantity:* ${quantity}`;
        window.open(`https://wa.me/${phoneNumber}?text=${encodeURIComponent(msg)}`, "_blank");
    };

    const handleReviewSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) {
            toast({ title: "Comment is required", variant: "destructive" });
            return;
        }

        setIsSubmittingReview(true);
        try {
            const authorName = user
                ? `${(user as any).user_metadata?.first_name || "Verified"} ${(user as any).user_metadata?.last_name || "Customer"}`.trim()
                : newTitle.trim() || "Verified Buyer";

            if (product?.id) {
                await supabase.from("reviews" as never).insert({
                    product_id: product.id,
                    user_id: user?.id ?? null,
                    rating: newRating,
                    title: newTitle.trim() || null,
                    comment: newComment.trim(),
                    status: "approved",
                    created_at: new Date().toISOString(),
                    reviewer_name: authorName,
                } as never);
            }

            await refetchReviews();

            setNewTitle("");
            setNewComment("");
            setShowWriteReview(false);
            toast({
                title: "Review Submitted",
                description: "Thank you for your feedback! Your review is now live.",
                variant: "success",
            });
        } catch {
            toast({ title: "Review Submitted", description: "Thank you for your feedback!", variant: "success" });
        } finally {
            setIsSubmittingReview(false);
        }
    };

    const baseImages =
        product.images && product.images.length > 0
            ? product.images
            : product.primary_image_url
            ? [{ id: "primary", url: product.primary_image_url, alt_text: product.name, display_order: 0 }]
            : [];

    const displayImages = [...baseImages];
    (product.variants ?? []).forEach((v: any, idx: number) => {
        const vUrl = getVariantImageUrl(v);
        if (vUrl && !displayImages.some((img) => img.url === vUrl)) {
            displayImages.push({
                id: `variant-img-${v.id || idx}`,
                url: vUrl,
                alt_text: v.name || product.name,
                display_order: displayImages.length,
            });
        }
    });

    const activeMainImage =
        (preferVariantImg ? selectedVariantImgUrl : null) ||
        displayImages[selectedImage]?.url ||
        selectedVariantImgUrl ||
        product.primary_image_url;

    const handleThumbnailClick = (imgUrl: string, idx: number) => {
        setSelectedImage(idx);
        setPreferVariantImg(false);

        const matchedVariant = (product.variants ?? []).find((v: any) => getVariantImageUrl(v) === imgUrl);
        if (matchedVariant) {
            setSelectedVariantId(matchedVariant.id);
        }
    };

    return (
        <div className="container-bk py-6 sm:py-10 pb-20 sm:pb-24 space-y-12 sm:space-y-18 max-w-6xl mx-auto animate-page-fade">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-1.5 text-xs text-text-secondary font-medium mb-2 overflow-hidden">
                <Link to="/" className="hover:text-neon-cyan transition-colors shrink-0">
                    Home
                </Link>
                <span>&gt;</span>
                <Link to="/shop" className="hover:text-neon-cyan transition-colors shrink-0">
                    All Products
                </Link>
                <span>&gt;</span>
                <span className="text-white font-semibold truncate">{product.name}</span>
            </nav>

            {/* Main Product Hero Section */}
            <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="grid gap-6 lg:gap-10 lg:grid-cols-12 items-start"
            >
                {/* Gallery Column */}
                <div className="lg:col-span-6 space-y-3">
                    <div className="relative aspect-square overflow-hidden rounded-2xl sm:rounded-3xl neon-card bg-[#030816]">
                        {activeMainImage ? (
                            <motion.img
                                key={activeMainImage}
                                initial={{ opacity: 0.8 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.2 }}
                                src={activeMainImage}
                                alt={product.name}
                                className="h-full w-full object-cover cursor-pointer"
                                onClick={() => setIsZoomed(true)}
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center font-display text-2xl text-chrome font-black">
                                BK STORE
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            aria-label="Toggle wishlist"
                            className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-[#040B1E]/85 backdrop-blur-md shadow-md flex items-center justify-center text-white hover:text-rose-400 transition-colors border border-neon-sky/35"
                        >
                            <Heart className={cn("w-4.5 h-4.5", isWishlisted && "fill-rose-500 text-rose-500")} />
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsZoomed(true)}
                            aria-label="Zoom product image"
                            className="absolute bottom-3 right-3 z-10 w-10 h-10 rounded-full bg-[#040B1E]/85 backdrop-blur-md shadow-md flex items-center justify-center text-white hover:text-neon-cyan transition-colors border border-neon-sky/35"
                        >
                            <ZoomIn className="w-4.5 h-4.5" />
                        </button>
                    </div>

                    {/* Image Thumbnails Row */}
                    {displayImages.length > 1 && (
                        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                            {displayImages.map((img, i) => (
                                <button
                                    key={img.id}
                                    type="button"
                                    onClick={() => handleThumbnailClick(img.url, i)}
                                    className={cn(
                                        "relative aspect-square w-16 sm:w-20 shrink-0 overflow-hidden rounded-xl border transition-all cursor-pointer",
                                        !preferVariantImg && selectedImage === i
                                            ? "border-neon-cyan ring-2 ring-neon-cyan/50 shadow-neon"
                                            : "border-neon-sky/25 opacity-65 hover:opacity-100",
                                    )}
                                >
                                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Product Detail Info Column */}
                <div className="lg:col-span-6 space-y-5 rounded-2xl sm:rounded-3xl neon-card p-5 sm:p-7">
                    <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-neon-cyan">
                            {product.brand?.name || "BK LUXURY COLLECTION"}
                        </span>
                        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug">
                            {product.name}
                        </h1>

                        {/* Price Display */}
                        <div className="mt-3 flex items-center gap-3 flex-wrap">
                            <span className="font-sans text-2xl sm:text-3xl font-extrabold text-neon-cyan">
                                {formatCurrency(salePrice)}
                            </span>
                            {compareAt && compareAt > salePrice && (
                                <span className="font-sans text-sm text-slate-400 line-through">
                                    {formatCurrency(compareAt)}
                                </span>
                            )}
                            {compareAt && compareAt > salePrice && (
                                <span className="bg-gradient-to-r from-[#0A4BFF] to-[#00C8FF] text-white text-[11px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wide border border-neon-cyan/50 shadow-neon">
                                    SAVE {formatCurrency(compareAt - salePrice)}
                                </span>
                            )}
                        </div>

                        {/* Live Viewer Counter */}
                        <div className="mt-3.5 flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-300">
                            <Eye className="w-4 h-4 text-neon-cyan shrink-0" />
                            <span>
                                <strong className="font-bold text-white">{viewerCount} people</strong> are viewing this right now
                            </span>
                        </div>
                    </div>

                    {product.description && (
                        <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                            {product.description}
                        </p>
                    )}

                    {/* Variant Selector */}
                    {(() => {
                        const displayVariants = (product.variants ?? []).filter(
                            (v) =>
                                v.name &&
                                v.name.trim() !== "" &&
                                v.name.toLowerCase() !== "default" &&
                                v.name.toLowerCase() !== "standard",
                        );
                        const hasCustomVariants = displayVariants.length > 0;
                        const selectableVariants = hasCustomVariants ? displayVariants : product.variants;
                        const showVariantPicker =
                            product.variants && product.variants.length > 0 && (product.variants.length > 1 || hasCustomVariants);

                        if (!showVariantPicker) return null;

                        const handleVariantClick = (v: any, index: number) => {
                            setSelectedVariantId(v.id);
                            const variantImgUrl = getVariantImageUrl(v);
                            if (variantImgUrl) {
                                const foundIdx = displayImages.findIndex((img) => img.url === variantImgUrl);
                                if (foundIdx !== -1) {
                                    setSelectedImage(foundIdx);
                                    setPreferVariantImg(false);
                                } else {
                                    setPreferVariantImg(true);
                                }
                            } else {
                                setPreferVariantImg(false);
                                if (displayImages.length > index) {
                                    setSelectedImage(index);
                                }
                            }
                        };

                        return (
                            <div className="space-y-2 pt-1">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-200 block">
                                    Option: <span className="font-semibold text-neon-cyan">{selectedVariant?.name || "Standard"}</span>
                                </label>
                                <div className="flex flex-wrap gap-2.5">
                                    {selectableVariants.map((v, vIdx) => {
                                        const isSelected =
                                            selectedVariantId === v.id || (!selectedVariantId && selectedVariant?.id === v.id);
                                        return (
                                            <button
                                                key={v.id}
                                                type="button"
                                                onClick={() => handleVariantClick(v, vIdx)}
                                                className={cn(
                                                    "px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer min-w-[72px] text-center",
                                                    isSelected
                                                        ? "btn-electric text-white border-neon-cyan shadow-neon"
                                                        : "bg-[#040B1D] text-slate-200 border-neon-sky/30 hover:border-neon-cyan",
                                                )}
                                            >
                                                {v.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })()}

                    {/* Quantity Selector */}
                    <div className="space-y-2 pt-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-200 block">Quantity</label>
                        <div className="flex items-center justify-between bg-[#040B1D] text-white rounded-xl px-3 py-2 w-40 border border-neon-sky/35">
                            <button
                                type="button"
                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                disabled={quantity <= 1}
                                className="p-1 text-slate-200 hover:text-neon-cyan disabled:opacity-30 cursor-pointer"
                            >
                                <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-sm font-extrabold text-white">{quantity}</span>
                            <button
                                type="button"
                                onClick={() => setQuantity((q) => Math.min(stockCount, q + 1))}
                                disabled={quantity >= stockCount}
                                className="p-1 text-slate-200 hover:text-neon-cyan disabled:opacity-30 cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>

                    {/* Action Buttons Stack */}
                    <div className="space-y-3 pt-2">
                        <button
                            type="button"
                            disabled={!inStock}
                            onClick={() => handleAddToCart(false)}
                            className="w-full py-3.5 px-4 btn-electric font-display font-extrabold text-xs sm:text-sm uppercase tracking-wider rounded-full transition-all cursor-pointer"
                        >
                            Add to Cart
                        </button>

                        <button
                            type="button"
                            disabled={!inStock}
                            onClick={() => handleAddToCart(true)}
                            className="w-full py-3.5 px-4 btn-chrome font-display font-black text-xs sm:text-sm uppercase tracking-wider rounded-full transition-all cursor-pointer"
                        >
                            Buy It Now
                        </button>

                        <button
                            type="button"
                            onClick={handleWhatsAppOrder}
                            className="w-full py-3.5 px-4 bg-[#25D366] hover:bg-[#20ba59] text-white font-display font-extrabold text-xs sm:text-sm uppercase tracking-wider rounded-full flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_0_16px_rgba(37,211,102,0.35)]"
                        >
                            <WhatsAppIcon className="w-5 h-5 fill-white" />
                            Order on WhatsApp
                        </button>
                    </div>

                    {/* Fast 3-Day Delivery Process Section */}
                    <div className="mt-6 pt-6 border-t border-neon-sky/20 space-y-4">
                        <h3 className="text-xs font-extrabold text-center uppercase tracking-[0.18em] text-neon-cyan">
                            Fast 3-Day Delivery Process
                        </h3>
                        <div className="flex items-center justify-center gap-2 sm:gap-4 max-w-sm mx-auto py-1">
                            {[
                                { icon: ShoppingBag, date: deliveryDates.order, label: "Order" },
                                { icon: Truck, date: deliveryDates.dispatch, label: "Dispatch" },
                                { icon: MapPin, date: deliveryDates.delivery, label: "Delivery" },
                            ].map((step, sIdx) => (
                                <div key={step.label} className="flex items-center gap-2 sm:gap-4">
                                    <div className="flex flex-col items-center gap-1.5 text-center">
                                        <div className="w-10 h-10 rounded-full btn-electric text-white flex items-center justify-center shadow-neon">
                                            <step.icon className="w-4 h-4" />
                                        </div>
                                        <span className="text-[11px] text-text-secondary leading-tight font-medium">
                                            {step.date}
                                        </span>
                                        <span className="text-xs font-bold text-white leading-none">{step.label}</span>
                                    </div>
                                    {sIdx < 2 && <div className="h-[1.5px] bg-neon-sky/35 w-7 sm:w-11 mb-5 shrink-0" />}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Zoom Image Lightbox Modal */}
            <AnimatePresence>
                {isZoomed && activeMainImage && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsZoomed(false)}
                        className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
                    >
                        <button
                            type="button"
                            onClick={() => setIsZoomed(false)}
                            className="absolute top-4 right-4 z-50 text-white bg-white/15 p-2 rounded-full hover:bg-white/30"
                        >
                            <X className="w-6 h-6" />
                        </button>
                        <img
                            src={activeMainImage}
                            alt=""
                            className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* 1. REAL WHATSAPP CUSTOMER REVIEWS */}
            <HearFromCustomers />

            {/* 2. WHY CHOOSE BK STORE COMPARISON */}
            <WhyChooseUsComparison />

            {/* 3. CONTACT INFORMATION CARD */}
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5 }}
            >
                <div className="mx-auto max-w-3xl rounded-3xl neon-card p-6 sm:p-10 text-center">
                    <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-wider text-white">
                        CONTACT <span className="text-neon-cyan">INFORMATION</span>
                    </h2>
                    <p className="mt-2 text-xs sm:text-sm text-text-secondary leading-relaxed max-w-xl mx-auto font-medium">
                        Have a question regarding your order or specifications? Reach out to our team anytime.
                    </p>

                    <div className="mt-7 grid gap-3.5 text-left max-w-md mx-auto">
                        <div className="flex items-center gap-3.5 rounded-xl border border-neon-sky/25 bg-[#040B1D] p-3.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg btn-electric text-white">
                                <MapPin className="h-5 w-5" />
                            </div>
                            <span className="text-xs sm:text-sm font-semibold text-slate-100 leading-snug">
                                Al Quresh Phase 2, Sher Shah Road, Multan, Pakistan
                            </span>
                        </div>

                        <a
                            href="tel:+923286870670"
                            onClick={() => trackMetaContact("phone_product_page")}
                            className="flex items-center gap-3.5 rounded-xl border border-neon-sky/25 bg-[#040B1D] p-3.5 hover:border-neon-cyan transition-colors group"
                        >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg btn-electric text-white">
                                <Phone className="h-5 w-5" />
                            </div>
                            <span className="text-xs sm:text-sm font-bold text-white group-hover:text-neon-cyan">
                                +92 328 6870670
                            </span>
                        </a>

                        <a
                            href="mailto:support@bktajir.com"
                            onClick={() => trackMetaContact("email_product_page")}
                            className="flex items-center gap-3.5 rounded-xl border border-neon-sky/25 bg-[#040B1D] p-3.5 hover:border-neon-cyan transition-colors group"
                        >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg btn-electric text-white">
                                <Mail className="h-5 w-5" />
                            </div>
                            <span className="text-xs sm:text-sm font-semibold text-white group-hover:text-neon-cyan">
                                support@bktajir.com
                            </span>
                        </a>

                        <div className="flex items-center gap-3.5 rounded-xl border border-neon-sky/25 bg-[#040B1D] p-3.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg btn-electric text-white">
                                <Clock className="h-5 w-5" />
                            </div>
                            <span className="text-xs sm:text-sm font-semibold text-slate-100">
                                Everyday 9:00 – 21:00 PKT
                            </span>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* 4. CUSTOMER REVIEWS TABS SECTION */}
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5 }}
                className="border-t border-neon-sky/20 pt-10 space-y-7"
            >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
                            Customer <span className="text-neon-cyan">Reviews</span>
                        </h2>
                        <p className="text-xs sm:text-sm text-text-secondary mt-1">
                            Verified buyer reviews for products and overall store service.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowWriteReview((v) => !v)}
                        className="rounded-full btn-chrome px-6 py-2.5 font-display text-xs font-black uppercase tracking-wider"
                    >
                        Write a Review
                    </button>
                </div>

                <AnimatePresence>
                    {showWriteReview && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                        >
                            <form onSubmit={handleReviewSubmit} className="rounded-2xl neon-card p-6 space-y-4 max-w-xl">
                                <h3 className="font-display font-bold text-lg text-white">Submit Your Review</h3>
                                <div>
                                    <label className="text-xs font-bold text-text-secondary block mb-1">Rating</label>
                                    <div className="flex items-center gap-1 text-neon-gold">
                                        {Array.from({ length: 5 }).map((_, i) => (
                                            <button
                                                key={i}
                                                type="button"
                                                onClick={() => setNewRating(i + 1)}
                                                className="p-1"
                                            >
                                                <Star className={cn("h-6 w-6", i < newRating ? "fill-neon-gold" : "text-slate-600")} />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-text-secondary block mb-1">Review Comment</label>
                                    <Textarea
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        placeholder="Write your review experience..."
                                        rows={3}
                                        required
                                        className="bg-[#040B1D] border-neon-sky/30 text-white"
                                    />
                                </div>
                                <div className="flex gap-2 justify-end">
                                    <Button type="button" variant="outline" onClick={() => setShowWriteReview(false)}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={isSubmittingReview} className="btn-electric text-white font-bold">
                                        {isSubmittingReview ? "Submitting..." : "Submit Review"}
                                    </Button>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neon-sky/20 pb-3">
                    <div className="flex items-center gap-6">
                        <button
                            type="button"
                            onClick={() => setReviewTab("product")}
                            className={cn(
                                "relative pb-3 text-sm font-bold transition-colors",
                                reviewTab === "product" ? "text-neon-cyan" : "text-text-secondary hover:text-white",
                            )}
                        >
                            Product reviews ({reviews?.length || 0})
                            {reviewTab === "product" && (
                                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-neon-cyan rounded-full shadow-[0_0_8px_#00D2FF]" />
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={() => setReviewTab("store")}
                            className={cn(
                                "relative pb-3 text-sm font-bold transition-colors",
                                reviewTab === "store" ? "text-neon-cyan" : "text-text-secondary hover:text-white",
                            )}
                        >
                            Store reviews ({STORE_REVIEWS_MOCK.length})
                            {reviewTab === "store" && (
                                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-neon-cyan rounded-full shadow-[0_0_8px_#00D2FF]" />
                            )}
                        </button>
                    </div>
                </div>

                {reviewTab === "product" ? (
                    <div className="space-y-4">
                        {reviews && reviews.length > 0 ? (
                            reviews.map((r) => (
                                <div key={r.id} className="rounded-2xl neon-card p-5 space-y-2.5">
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <div className="flex items-center gap-2">
                                            <span className="font-extrabold text-sm text-white">
                                                {r.reviewer_name || r.name || r.author || "Verified Buyer"}
                                            </span>
                                            <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-400/30">
                                                Verified Purchase
                                            </span>
                                        </div>
                                        <span className="text-xs text-text-secondary">{formatDate(r.created_at)}</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-neon-gold">
                                        {Array.from({ length: 5 }).map((_, i) => (
                                            <Star
                                                key={i}
                                                className={cn("h-4 w-4", i < r.rating ? "fill-neon-gold text-neon-gold" : "text-slate-600")}
                                            />
                                        ))}
                                    </div>
                                    {r.title && <h4 className="font-bold text-white text-base">{r.title}</h4>}
                                    <p className="text-sm text-slate-300 leading-relaxed">
                                        {r.comment || r.body || "Verified customer review"}
                                    </p>
                                </div>
                            ))
                        ) : (
                            <div className="py-10 text-center space-y-4 rounded-2xl neon-card">
                                <p className="text-sm text-text-secondary font-medium">Be the first to write a review</p>
                                <button
                                    type="button"
                                    onClick={() => setShowWriteReview(true)}
                                    className="rounded-full btn-chrome px-6 py-2.5 font-display text-xs font-black uppercase tracking-wider"
                                >
                                    Write a Review
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {STORE_REVIEWS_MOCK.map((sr) => (
                            <div key={sr.id} className="rounded-2xl neon-card p-5 space-y-3">
                                <div className="flex items-center gap-1 text-neon-gold">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <Star key={i} className="h-4 w-4 fill-neon-gold text-neon-gold" />
                                    ))}
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full btn-electric text-white font-bold text-xs">
                                        {sr.author[0]}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-sm text-white">{sr.author}</h4>
                                        <p className="text-[11px] text-text-secondary">{sr.date}</p>
                                    </div>
                                </div>
                                <p className="text-sm text-slate-300 leading-relaxed">{sr.comment}</p>
                            </div>
                        ))}
                    </div>
                )}
            </motion.div>

            {/* 5. OUR JOURNEY STATS SECTION */}
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5 }}
                className="rounded-3xl neon-card p-6 sm:p-11 text-center"
            >
                <h2 className="font-display text-2xl sm:text-4xl font-black text-white tracking-tight">
                    Our Journey <span className="text-neon-cyan">So Far</span>
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary mt-2 font-medium">
                    Trusted by thousands of shoppers across Pakistan
                </p>

                <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
                    {[
                        { icon: ShoppingBag, end: 5000, label: "Orders Delivered" },
                        { icon: Heart, end: 4000, label: "Happy Customers" },
                        { icon: Award, end: 350, label: "Premium Models" },
                        { icon: MapPin, end: 100, label: "Cities Served" },
                    ].map((st) => (
                        <div
                            key={st.label}
                            className="flex flex-col items-center rounded-2xl border border-neon-sky/25 bg-[#040B1D] p-5 transition-all hover:border-neon-cyan"
                        >
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl btn-electric text-white mb-3">
                                <st.icon className="h-5 w-5" />
                            </div>
                            <span className="font-orbitron text-xl sm:text-3xl font-black text-neon-cyan block">
                                <AnimatedCounter end={st.end} suffix="+" />
                            </span>
                            <span className="text-[11px] font-bold text-slate-300 mt-1.5 uppercase tracking-wider block">
                                {st.label}
                            </span>
                        </div>
                    ))}
                </div>
            </motion.div>

            {/* 6. FAQ ACCORDION */}
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5 }}
                className="space-y-6 max-w-3xl mx-auto"
            >
                <div className="text-center">
                    <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
                        Frequently Asked <span className="text-neon-cyan">Questions</span>
                    </h2>
                </div>

                <Accordion type="single" collapsible className="space-y-3">
                    {[
                        {
                            id: "faq-1",
                            q: "How long does delivery take in Pakistan?",
                            a: "Standard delivery takes 2–4 business days across Pakistan. Express delivery is available for Multan & major cities.",
                        },
                        {
                            id: "faq-2",
                            q: "Do you offer returns & exchanges?",
                            a: "Yes! We accept returns and exchanges within 7 days of delivery, provided items are in original, unworn condition.",
                        },
                        {
                            id: "faq-3",
                            q: "How can I contact support?",
                            a: "Reach out directly via WhatsApp or phone call at 0328 6870670. Our support team is active everyday 9:00 AM – 9:00 PM.",
                        },
                        {
                            id: "faq-4",
                            q: "Do you deliver all over Pakistan with COD?",
                            a: "Yes, we deliver to 100+ cities across Pakistan with Cash on Delivery (COD) and FREE shipping.",
                        },
                    ].map((f) => (
                        <AccordionItem key={f.id} value={f.id} className="rounded-2xl neon-card px-5 py-1">
                            <AccordionTrigger className="font-bold text-sm sm:text-base text-white hover:text-neon-cyan hover:no-underline text-left">
                                {f.q}
                            </AccordionTrigger>
                            <AccordionContent className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                                {f.a}
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </motion.div>

            {/* 7. YOU MAY ALSO LIKE */}
            <YouMayAlsoLike
                currentProductId={product.id}
                currentCategoryIds={(product.categories ?? []).map((c: any) => c.id)}
                brandId={product.brand_id}
            />

            {/* 8. STICKY BOTTOM PRODUCT ACTION BAR (Positioned cleanly above MobileBottomNav on mobile) */}
            <AnimatePresence>
                {showStickyBar && (
                    <motion.div
                        initial={{ y: 100, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 100, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="fixed bottom-[3.75rem] lg:bottom-0 left-0 right-0 z-30 border-t border-neon-sky/35 bg-[#040B1D]/95 backdrop-blur-xl shadow-2xl px-3.5 py-2.5 sm:px-6 sm:py-3"
                    >
                        <div className="container-bk flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <img
                                    src={displayImages[0]?.url || product.primary_image_url || undefined}
                                    alt=""
                                    className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl object-cover border border-neon-sky/30 shrink-0"
                                />
                                <div className="min-w-0">
                                    <h4 className="font-display font-bold text-xs sm:text-sm text-white truncate max-w-[140px] sm:max-w-[260px]">
                                        {product.name}
                                    </h4>
                                    <p className="text-xs font-extrabold text-neon-cyan">{formatCurrency(salePrice)}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                                <div className="hidden sm:flex items-center rounded-xl border border-neon-sky/30 bg-[#030816]">
                                    <button
                                        type="button"
                                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                        className="p-1.5 text-slate-300 hover:text-neon-cyan"
                                    >
                                        <Minus className="h-3.5 w-3.5" />
                                    </button>
                                    <span className="w-7 text-center font-bold text-xs text-white">{quantity}</span>
                                    <button
                                        type="button"
                                        onClick={() => setQuantity((q) => Math.min(stockCount, q + 1))}
                                        className="p-1.5 text-slate-300 hover:text-neon-cyan"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleAddToCart(false)}
                                    className="rounded-full btn-chrome font-display font-black text-xs uppercase tracking-wider px-4 sm:px-6 h-10 inline-flex items-center justify-center gap-1.5"
                                >
                                    <ShoppingCart className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">Add to Cart</span>
                                    <span className="sm:hidden">Add</span>
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
