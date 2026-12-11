import { Link } from "react-router-dom";
import { ChevronRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useCategories } from "@/features/catalog/api";
import { Skeleton } from "@/components/ui/skeleton";
import { useSEO } from "@/lib/seo";

function getFallbackCategoryImage(nameOrSlug: string): string | null {
    const s = nameOrSlug.toLowerCase();
    if (s.includes("watch") || s.includes("timepiece") || s.includes("rolex")) return "/theme/cat-watches.jpg";
    if (s.includes("earbud") || s.includes("audio") || s.includes("airpod") || s.includes("wireless")) {
        return "/theme/cat-earbuds.jpg";
    }
    if (s.includes("shoe") || s.includes("sneaker") || s.includes("footwear")) return "/theme/cat-shoes.jpg";
    return null;
}

export default function CategoriesPage() {
    useSEO({
        title: "All Categories & Collections | BK Store — BK Tajir",
        description:
            "Browse all product categories at BK Store (BK Tajir at bktajir.com). Luxury watches, footwear, wireless earbuds & accessories with Cash on Delivery in Pakistan.",
        canonicalPath: "/categories",
    });

    const { data: categories, isLoading } = useCategories();

    const fallbackStatic = [
        { id: "fb-watches", name: "Watches", slug: "watches", image_url: "/theme/cat-watches.jpg", description: "Luxury stainless steel & chronograph timepieces" },
        { id: "fb-earbuds", name: "Earbuds", slug: "earbuds", image_url: "/theme/cat-earbuds.jpg", description: "Crystal-clear wireless audio & ANC earbuds" },
        { id: "fb-shoes", name: "Shoes", slug: "shoes", image_url: "/theme/cat-shoes.jpg", description: "Premium athletic sneakers & designer footwear" },
    ];

    const list = categories && categories.length > 0 ? categories : fallbackStatic;

    return (
        <div className="container-bk py-10 sm:py-14 animate-page-fade">
            <div className="mb-10 text-center max-w-2xl mx-auto space-y-2.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-neon-cyan bg-neon-blue/15 border border-neon-cyan/35 px-4 py-1 rounded-full">
                    <Sparkles className="h-3.5 w-3.5" /> Curated Collections
                </span>
                <h1 className="font-display text-3xl sm:text-5xl font-black tracking-tight text-white">
                    Shop By <span className="text-neon-cyan">Category</span>
                </h1>
                <p className="mt-2 text-xs sm:text-base text-text-secondary font-medium">
                    Browse our signature collections of authentic luxury watches, wireless earbuds, and premium shoes.
                </p>
            </div>

            {isLoading ? (
                <div className="grid grid-cols-2 gap-3.5 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="aspect-[4/5] rounded-3xl" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                    {list.map((cat: any, i: number) => {
                        const imgUrl = cat.image_url || getFallbackCategoryImage(`${cat.slug} ${cat.name}`);
                        const href = categories && categories.length > 0 ? `/shop/${cat.slug}` : `/search?q=${encodeURIComponent(cat.name)}`;
                        return (
                            <motion.div
                                key={cat.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, delay: i * 0.05 }}
                            >
                                <Link
                                    to={href}
                                    className="group relative flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl neon-card neon-card-hover h-full"
                                >
                                    <div className="relative aspect-[4/4] w-full overflow-hidden bg-[#040B1A]">
                                        {imgUrl ? (
                                            <img
                                                src={imgUrl}
                                                alt={cat.name}
                                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0A2558] via-[#06122B] to-[#030816]">
                                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl btn-electric text-white mb-3">
                                                    <Sparkles className="h-6 w-6" />
                                                </div>
                                                <span className="font-display text-xl font-black text-chrome">{cat.name}</span>
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#050E22] via-transparent to-transparent" />
                                    </div>

                                    <div className="flex items-center justify-between gap-2 px-4 py-3.5 sm:px-5 sm:py-4 border-t border-neon-sky/25 bg-gradient-to-r from-[#050E22] via-[#081838] to-[#050E22]">
                                        <div className="min-w-0">
                                            <h3 className="font-display text-sm sm:text-lg font-extrabold text-white group-hover:text-neon-cyan transition-colors truncate">
                                                {cat.name}
                                            </h3>
                                            {cat.description && (
                                                <p className="mt-0.5 line-clamp-1 text-[11px] text-text-secondary">
                                                    {cat.description}
                                                </p>
                                            )}
                                        </div>
                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-neon-cyan/75 bg-neon-cyan/10 text-neon-cyan shadow-[0_0_10px_rgba(0,210,255,0.4)] transition-all group-hover:bg-neon-cyan group-hover:text-slate-950">
                                            <ChevronRight className="h-4 w-4 stroke-[2.6]" />
                                        </span>
                                    </div>
                                </Link>
                            </motion.div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
