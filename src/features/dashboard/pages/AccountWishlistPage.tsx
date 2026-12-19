import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useGuestWishlist } from "@/lib/cart/guest-wishlist";
import { resolveEffectiveVariantPricing } from "@/lib/utils";
import { ProductCard, type ProductCardData } from "@/components/product/product-card";
import { ProductGridSkeleton } from "@/components/product/product-card-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export default function AccountWishlistPage() {
    const guestIds = useGuestWishlist((s) => s.productIds);
    const toggle = useGuestWishlist((s) => s.toggle);

    const { data: products, isLoading } = useQuery<ProductCardData[]>({
        queryKey: ["wishlist-products", guestIds],
        queryFn: async () => {
            if (guestIds.length === 0) return [];
            const { data } = await supabase
                .from("products")
                .select("id, name, slug, base_price, compare_at_price, rating_average, rating_count, status")
                .in("id", guestIds)
                .eq("status", "published");
            const rows = (data ?? []) as unknown as ProductCardData[];
            const [imagesRes, variantsRes] = await Promise.all([
                supabase
                    .from("product_images")
                    .select("product_id, url, is_primary")
                    .in("product_id", guestIds)
                    .order("sort_order", { ascending: true }),
                supabase
                    .from("product_variants")
                    .select("product_id, name, price, compare_at_price, stock_quantity, is_active")
                    .in("product_id", guestIds),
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
                const { basePrice, compareAtPrice } = resolveEffectiveVariantPricing(
                    p.base_price,
                    p.compare_at_price,
                    variantsByProduct.get(p.id) ?? [],
                );
                return {
                    ...p,
                    base_price: basePrice,
                    compare_at_price: compareAtPrice,
                    primary_image_url: imageMap.get(p.id) ?? null,
                    in_stock: variantProductIds.has(p.id) ? (stockMap.get(p.id) ?? false) : true,
                };
            });
        },
        enabled: guestIds.length > 0,
    });

    return (
        <div>
            <h1 className="mb-8 font-serif text-3xl font-semibold">My Wishlist</h1>
            {isLoading ? (
                <ProductGridSkeleton count={4} />
            ) : products && products.length > 0 ? (
                <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
                    {products.map((p) => (
                        <ProductCard key={p.id} product={p} isWishlisted onToggleWishlist={toggle} />
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={Heart}
                    title="Your wishlist is empty"
                    description="Save items you love by tapping the heart icon."
                    action={
                        <Button asChild>
                            <Link to="/shop">Browse Products</Link>
                        </Button>
                    }
                />
            )}
        </div>
    );
}
