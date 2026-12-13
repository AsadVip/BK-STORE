import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { resolveEffectiveVariantPricing } from "@/lib/utils";
import { useGuestWishlist } from "@/lib/cart/guest-wishlist";
import { ProductCard, type ProductCardData } from "@/components/product/product-card";
import { ProductGridSkeleton } from "@/components/product/product-card-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useSEO } from "@/lib/seo";

export default function WishlistPage() {
    useSEO({
        title: "Your Wishlist | BK Store — BK Tajir",
        description: "View saved items in your BK Store (BK Tajir) wishlist at bktajir.com.",
        canonicalPath: "/wishlist",
    });

    const guestIds = useGuestWishlist((s) => s.productIds);
    const toggle = useGuestWishlist((s) => s.toggle);

    const { data: products, isLoading } = useQuery<ProductCardData[]>({
        queryKey: ["wishlist-products", guestIds],
        queryFn: async () => {
            if (guestIds.length === 0) return [];
            const { data } = await supabase
                .from("products")
                .select("id, name, slug, base_price, compare_at_price, rating_average, rating_count, status, brand:brands(name)")
                .in("id", guestIds)
                .eq("status", "published")
                .is("deleted_at", null);
            const rows = (data ?? []) as unknown as (ProductCardData & { brand?: { name: string } | null })[];

            const [imagesRes, variantsRes] = await Promise.all([
                supabase
                    .from("product_images")
                    .select("product_id, url, is_primary")
                    .in("product_id", guestIds)
                    .order("sort_order"),
                supabase
                    .from("product_variants")
                    .select("product_id, name, price, compare_at_price, stock_quantity, is_active, deleted_at")
                    .in("product_id", guestIds)
                    .is("deleted_at", null),
            ]);

            const imageMap = new Map<string, string>();
            (imagesRes.data ?? []).forEach((img: any) => {
                if (img.url && (img.is_primary || !imageMap.has(img.product_id))) {
                    imageMap.set(img.product_id, img.url);
                }
            });

            const stockMap = new Map<string, boolean>();
            const variantProductIds = new Set<string>();
            const variantsByProduct = new Map<string, any[]>();
            (variantsRes.data ?? []).forEach((vr: any) => {
                variantProductIds.add(vr.product_id);
                if (vr.is_active !== false && vr.stock_quantity > 0) stockMap.set(vr.product_id, true);
                const list = variantsByProduct.get(vr.product_id) ?? [];
                list.push(vr);
                variantsByProduct.set(vr.product_id, list);
            });

            return rows.map((p) => {
                const pVariants = variantsByProduct.get(p.id) ?? [];
                const { basePrice, compareAtPrice } = resolveEffectiveVariantPricing(
                    p.base_price,
                    p.compare_at_price,
                    pVariants,
                );
                return {
                    ...p,
                    base_price: basePrice,
                    compare_at_price: compareAtPrice,
                    primary_image_url: imageMap.get(p.id) ?? null,
                    in_stock: variantProductIds.has(p.id) ? (stockMap.get(p.id) ?? false) : true,
                    brand_name: p.brand?.name ?? null,
                };
            });
        },
        enabled: guestIds.length > 0,
    });

    return (
        <div className="container-bk py-10 sm:py-12 animate-page-fade">
            <div className="mb-8">
                <p className="eyebrow mb-2">Saved Collection</p>
                <h1 className="font-display text-2xl sm:text-4xl font-black text-white">
                    My <span className="text-neon-cyan">Wishlist</span>
                </h1>
            </div>

            {isLoading ? (
                <ProductGridSkeleton count={4} />
            ) : products && products.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                    {products.map((p) => (
                        <ProductCard key={p.id} product={p} isWishlisted onToggleWishlist={toggle} />
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={Heart}
                    title="Your wishlist is empty"
                    description="Tap the heart on any product to save it here for later."
                    action={
                        <Link
                            to="/shop"
                            className="inline-flex items-center rounded-full btn-chrome px-7 py-3 text-xs font-black uppercase tracking-wider"
                        >
                            Start Shopping
                        </Link>
                    }
                />
            )}
        </div>
    );
}
