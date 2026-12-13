import { useState, useEffect, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import { useProducts } from "@/features/catalog/api";
import { ProductCard } from "@/components/product/product-card";
import { ProductGridSkeleton } from "@/components/product/product-card-skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { useSEO } from "@/lib/seo";
import { trackMetaSearch } from "@/lib/meta-pixel";

export default function SearchPage() {
    const [params] = useSearchParams();
    const q = params.get("q") ?? "";
    const [page, setPage] = useState(1);

    useSEO({
        title: q ? `Search: "${q}" | BK Store — BK Tajir` : "Search Products | BK Store — BK Tajir",
        description: `Search luxury watches, earbuds, and premium footwear at BK Store (BK Tajir at bktajir.com). Cash on Delivery in Pakistan.`,
        canonicalPath: q ? `/search?q=${encodeURIComponent(q)}` : "/search",
    });

    const lastSearchedRef = useRef<string>("");

    useEffect(() => {
        setPage(1);
        const trimmed = q.trim();
        if (trimmed && lastSearchedRef.current !== trimmed) {
            lastSearchedRef.current = trimmed;
            trackMetaSearch(trimmed);
        }
    }, [q]);

    const { data, isLoading } = useProducts({ search: q, page, pageSize: 12 });

    return (
        <div className="container-bk py-10 sm:py-12 animate-page-fade">
            <div className="mb-8">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.18em] text-neon-cyan bg-neon-blue/15 border border-neon-cyan/35 px-3.5 py-1 rounded-full mb-2">
                    Search Results
                </span>
                <h1 className="font-display text-2xl sm:text-4xl font-black text-white">
                    {q ? (
                        <>
                            Results for <span className="text-neon-cyan">&ldquo;{q}&rdquo;</span>
                        </>
                    ) : (
                        "Search Catalog"
                    )}
                </h1>
                {data && <p className="mt-2 text-sm text-text-secondary font-medium">{data.total} products found</p>}
            </div>

            {isLoading ? (
                <ProductGridSkeleton count={8} />
            ) : data && data.items.length > 0 ? (
                <>
                    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                        {data.items.map((p) => (
                            <ProductCard key={p.id} product={p} />
                        ))}
                    </div>

                    {data.pages > 1 && (
                        <div className="mt-12 flex items-center justify-center gap-2.5">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page === 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="rounded-xl border-neon-sky/35 bg-[#06122A] text-white font-bold hover:bg-neon-blue/25 disabled:opacity-40"
                            >
                                Previous
                            </Button>
                            <span className="text-xs font-bold text-slate-300 px-3">
                                Page {page} of {data.pages}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={page === data.pages}
                                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                                className="rounded-xl border-neon-sky/35 bg-[#06122A] text-white font-bold hover:bg-neon-blue/25 disabled:opacity-40"
                            >
                                Next
                            </Button>
                        </div>
                    )}
                </>
            ) : (
                <EmptyState
                    icon={SearchX}
                    title="No results found"
                    description={`We couldn't find any products matching "${q}". Try a different search term.`}
                    action={
                        <Link
                            to="/shop"
                            className="inline-flex items-center rounded-full btn-chrome px-7 py-3 text-xs font-black uppercase tracking-wider"
                        >
                            Browse All Deals
                        </Link>
                    }
                />
            )}
        </div>
    );
}
