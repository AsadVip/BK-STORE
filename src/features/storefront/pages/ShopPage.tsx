import { useMemo, useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { SlidersHorizontal, X, Sparkles } from "lucide-react";

import { useProducts, useCategories, useBrands, useBanners, type ShopFilters } from "@/features/catalog/api";
import { ProductCard } from "@/components/product/product-card";
import { ProductGridSkeleton } from "@/components/product/product-card-skeleton";
import { PromoBanner } from "@/components/storefront/promo-banner";
import { ComboDealsSection } from "@/components/storefront/combo-deals-section";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatCurrency } from "@/lib/utils";
import { useSEO } from "@/lib/seo";
import { trackMetaSearch } from "@/lib/meta-pixel";

const SORT_OPTIONS = [
    { value: "newest", label: "Newest" },
    { value: "price_asc", label: "Price: Low to High" },
    { value: "price_desc", label: "Price: High to Low" },
    { value: "popular", label: "Most Popular" },
    { value: "rating", label: "Top Rated" },
];

export default function ShopPage() {
    const { categorySlug } = useParams();
    const { data: categories } = useCategories();
    const { data: brands } = useBrands();
    const { data: topBanners } = useBanners("shop_top");

    const activeCategory = useMemo(
        () => categories?.find((c) => c.slug === categorySlug),
        [categories, categorySlug],
    );

    useSEO({
        title: activeCategory
            ? `${activeCategory.name} — Buy Online in Pakistan | BK Store — BK Tajir`
            : "Shop Luxury Watches, Earbuds & Shoes | BK Store — BK Tajir",
        description: activeCategory
            ? `Shop quality-checked ${activeCategory.name} online in Pakistan at BK Store (BK Tajir / bktajir.com) with Cash on Delivery nationwide.`
            : "Explore luxury watches, premium footwear & wireless earbuds at BK Store (BK Tajir at bktajir.com). Pakistan's top online destination with Cash on Delivery.",
        canonicalPath: categorySlug ? `/shop/${categorySlug}` : "/shop",
    });

    const [sort, setSort] = useState<ShopFilters["sort"]>("newest");
    const [page, setPage] = useState(1);
    const [filterOpen, setFilterOpen] = useState(false);
    const [selectedBrand, setSelectedBrand] = useState<string | undefined>(undefined);
    const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined);

    useEffect(() => {
        setPage(1);
    }, [categorySlug, selectedBrand, maxPrice, sort]);

    useEffect(() => {
        if (selectedBrand && brands?.length) {
            const matched = brands.find((b) => b.id === selectedBrand);
            if (matched?.name) {
                trackMetaSearch(matched.name);
            }
        }
    }, [selectedBrand, brands]);

    const isComboCategory = Boolean(
        categorySlug?.toLowerCase().includes("combo") ||
            activeCategory?.slug?.toLowerCase().includes("combo") ||
            activeCategory?.name?.toLowerCase().includes("combo"),
    );

    const filters: ShopFilters = {
        category: activeCategory?.id,
        brand: selectedBrand,
        maxPrice,
        sort,
        page,
        pageSize: 12,
    };

    const { data, isLoading } = useProducts(filters);

    return (
        <div className="container-bk py-8 sm:py-12 animate-page-fade">
            {/* Header */}
            <div className="mb-7 sm:mb-9 space-y-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-neon-cyan bg-neon-blue/15 border border-neon-cyan/35 px-3.5 py-1 rounded-full">
                    <Sparkles className="h-3.5 w-3.5" /> BK STORE NEW YEAR COLLECTION
                </span>
                <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-black text-white">
                    {activeCategory ? (
                        activeCategory.name
                    ) : (
                        <>
                            All <span className="text-neon-cyan">Deals &amp; Products</span>
                        </>
                    )}
                </h1>
                {activeCategory?.description && (
                    <p className="mt-2 max-w-2xl text-text-secondary font-medium text-xs sm:text-base">
                        {activeCategory.description}
                    </p>
                )}
            </div>

            {/* Shop top promo banner */}
            {topBanners && topBanners.length > 0 && (
                <div className="mb-8">
                    <PromoBanner banner={topBanners[0]} variant="compact" />
                </div>
            )}

            <div className="flex gap-8">
                {/* Filter sidebar (desktop) */}
                <aside className="hidden w-64 shrink-0 lg:block">
                    <div className="rounded-2xl neon-card p-5 sticky top-24">
                        <FilterPanel
                            categories={categories}
                            brands={brands}
                            activeCategorySlug={categorySlug}
                            selectedBrand={selectedBrand}
                            onSelectBrand={setSelectedBrand}
                            maxPrice={maxPrice}
                            onMaxPrice={setMaxPrice}
                        />
                    </div>
                </aside>

                {/* Main */}
                <div className="min-w-0 flex-1">
                    {/* Toolbar */}
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 min-w-0">
                        <p className="text-xs sm:text-sm text-text-secondary font-semibold">
                            {data ? `${data.total} products available` : "Loading…"}
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="lg:hidden rounded-xl border-neon-sky/35 bg-[#06122A] text-white hover:bg-neon-blue/20"
                                onClick={() => setFilterOpen(true)}
                            >
                                <SlidersHorizontal className="h-4 w-4 mr-1.5 text-neon-cyan" /> Filters
                            </Button>
                            <Select value={sort} onValueChange={(v) => setSort(v as ShopFilters["sort"])}>
                                <SelectTrigger className="w-36 sm:w-44 rounded-xl bg-[#06122A] border-neon-sky/35 text-white font-semibold text-xs sm:text-sm">
                                    <SelectValue placeholder="Sort by" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#050E24] border-neon-sky/35 text-white">
                                    {SORT_OPTIONS.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>
                                            {o.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Grid */}
                    {isLoading ? (
                        <ProductGridSkeleton count={12} />
                    ) : data && data.items.length > 0 ? (
                        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
                            {data.items.map((p) => (
                                <ProductCard key={p.id} product={p} />
                            ))}
                        </div>
                    ) : isComboCategory ? (
                        <ComboDealsSection />
                    ) : (
                        <EmptyState
                            icon={SlidersHorizontal}
                            title="No products found"
                            description="Try adjusting your filters or browse all collections."
                            action={
                                <Link
                                    to="/shop"
                                    onClick={() => {
                                        setSelectedBrand(undefined);
                                        setMaxPrice(undefined);
                                    }}
                                    className="inline-flex items-center rounded-full btn-chrome px-6 py-2.5 text-xs font-black uppercase tracking-wider"
                                >
                                    Clear Filters
                                </Link>
                            }
                        />
                    )}

                    {/* Pagination */}
                    {data && data.pages > 1 && (
                        <div className="mt-10 flex items-center justify-center gap-2.5">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page === 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="rounded-xl border-neon-sky/35 bg-[#06122A] text-white hover:bg-neon-blue/20"
                            >
                                Previous
                            </Button>
                            <span className="text-xs sm:text-sm text-slate-300 font-bold px-2">
                                Page {page} of {data.pages}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page === data.pages}
                                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                                className="rounded-xl border-neon-sky/35 bg-[#06122A] text-white hover:bg-neon-blue/20"
                            >
                                Next
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {/* Mobile filter drawer */}
            {filterOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <div
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={() => setFilterOpen(false)}
                    />
                    <div className="absolute right-0 top-0 h-full w-80 max-w-[86%] overflow-y-auto bg-gradient-to-b from-[#06122B] to-[#030816] p-6 shadow-2xl border-l border-neon-sky/35">
                        <div className="mb-6 flex items-center justify-between border-b border-neon-sky/20 pb-4">
                            <h2 className="font-display text-lg font-extrabold text-white">Filters</h2>
                            <button
                                onClick={() => setFilterOpen(false)}
                                aria-label="Close filters"
                                className="p-1.5 rounded-xl border border-neon-sky/25 bg-white/5 text-slate-300 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <FilterPanel
                            categories={categories}
                            brands={brands}
                            activeCategorySlug={categorySlug}
                            selectedBrand={selectedBrand}
                            onSelectBrand={(id) => {
                                setSelectedBrand(id);
                                setFilterOpen(false);
                            }}
                            maxPrice={maxPrice}
                            onMaxPrice={setMaxPrice}
                            onNavigate={() => setFilterOpen(false)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

interface FilterPanelProps {
    categories?: ReturnType<typeof useCategories>["data"];
    brands?: ReturnType<typeof useBrands>["data"];
    activeCategorySlug?: string;
    selectedBrand?: string;
    onSelectBrand: (id: string | undefined) => void;
    maxPrice?: number;
    onMaxPrice: (v: number | undefined) => void;
    onNavigate?: () => void;
}

function FilterPanel({
    categories,
    brands,
    activeCategorySlug,
    selectedBrand,
    onSelectBrand,
    maxPrice,
    onMaxPrice,
    onNavigate,
}: FilterPanelProps) {
    return (
        <div className="space-y-7">
            <div>
                <h3 className="mb-3 font-display text-xs font-extrabold uppercase tracking-[0.18em] text-neon-cyan">
                    Categories
                </h3>
                {categories ? (
                    <ul className="space-y-1.5">
                        <li>
                            <Link
                                to="/shop"
                                onClick={onNavigate}
                                className={cn(
                                    "flex items-center justify-between rounded-xl px-3.5 py-2 text-sm font-semibold transition-all",
                                    !activeCategorySlug
                                        ? "btn-electric text-white shadow-neon"
                                        : "text-slate-300 hover:bg-white/5 hover:text-white",
                                )}
                            >
                                All Products
                            </Link>
                        </li>
                        {categories.map((c) => {
                            const isActive = activeCategorySlug === c.slug;
                            return (
                                <li key={c.id}>
                                    <Link
                                        to={`/shop/${c.slug}`}
                                        onClick={onNavigate}
                                        className={cn(
                                            "flex items-center justify-between rounded-xl px-3.5 py-2 text-sm font-semibold transition-all",
                                            isActive
                                                ? "btn-electric text-white shadow-neon"
                                                : "text-slate-300 hover:bg-white/5 hover:text-white",
                                        )}
                                    >
                                        <span>{c.name}</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <div className="space-y-2">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-4 w-3/4" />
                        ))}
                    </div>
                )}
            </div>

            <div>
                <h3 className="mb-3 font-display text-xs font-extrabold uppercase tracking-[0.18em] text-neon-cyan">
                    Brand
                </h3>
                {brands ? (
                    <ul className="space-y-1.5">
                        <li>
                            <button
                                type="button"
                                className={cn(
                                    "w-full text-left rounded-xl px-3.5 py-2 text-sm font-semibold transition-all",
                                    !selectedBrand
                                        ? "bg-neon-blue/20 text-neon-cyan border border-neon-cyan/40 font-bold"
                                        : "text-slate-300 hover:text-white hover:bg-white/5",
                                )}
                                onClick={() => onSelectBrand(undefined)}
                            >
                                All Brands
                            </button>
                        </li>
                        {brands.map((b) => (
                            <li key={b.id}>
                                <button
                                    type="button"
                                    className={cn(
                                        "w-full text-left rounded-xl px-3.5 py-2 text-sm font-semibold transition-all",
                                        selectedBrand === b.id
                                            ? "bg-neon-blue/20 text-neon-cyan border border-neon-cyan/40 font-bold"
                                            : "text-slate-300 hover:text-white hover:bg-white/5",
                                    )}
                                    onClick={() => onSelectBrand(b.id)}
                                >
                                    {b.name}
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="space-y-2">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <Skeleton key={i} className="h-4 w-2/3" />
                        ))}
                    </div>
                )}
            </div>

            <div>
                <h3 className="mb-3 font-display text-xs font-extrabold uppercase tracking-[0.18em] text-neon-cyan">
                    Max Price
                </h3>
                <input
                    type="range"
                    min={0}
                    max={100000}
                    step={1000}
                    value={maxPrice ?? 100000}
                    onChange={(e) => onMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#00D2FF] cursor-pointer"
                />
                <p className="mt-1.5 text-xs text-slate-300 font-semibold">
                    Up to <span className="text-neon-cyan">{formatCurrency(maxPrice ?? 100000)}</span>
                </p>
            </div>
        </div>
    );
}
