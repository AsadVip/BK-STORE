import { useState } from "react";
import { Star, CheckCircle, Quote, ThumbsUp, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";

interface ReviewItem {
    id: string;
    author: string;
    location: string;
    avatar: string;
    rating: number;
    title: string;
    content: string;
    productName: string;
    productCategory: "watch" | "sneaker";
    date: string;
    verified: boolean;
    likes: number;
}

const REVIEWS_DATA: ReviewItem[] = [
    {
        id: "r1",
        author: "Harrison Vance",
        location: "Lahore",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        rating: 5,
        title: "Absolute Perfection & Verified Quality",
        content: "Ordered the Classic Diver Chronograph. Packaging was boutique-grade, shipping took only 2 days, and the watch condition exceeded expectations!",
        productName: "Classic Diver Chronograph 41mm",
        productCategory: "watch",
        date: "July 18, 2026",
        verified: true,
        likes: 34,
    },
    {
        id: "r2",
        author: "Marcus Chen",
        location: "Karachi",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
        rating: 5,
        title: "Cleanest Kicks in My Collection",
        content: "Got the Retro High OG sneakers. Verified quality, great fit, and fast Cash on Delivery. 10/10 service!",
        productName: "Retro High OG Sneakers",
        productCategory: "sneaker",
        date: "July 12, 2026",
        verified: true,
        likes: 29,
    },
];

export function CustomerReviews() {
    const [filter, setFilter] = useState<"all" | "watch" | "sneaker">("all");
    const [likesMap, setLikesMap] = useState<Record<string, number>>({});
    const { toast } = useToast();

    const filtered = REVIEWS_DATA.filter((r) => filter === "all" || r.productCategory === filter);

    const handleLike = (id: string, initialLikes: number) => {
        const current = likesMap[id] ?? initialLikes;
        setLikesMap((prev) => ({ ...prev, [id]: current + 1 }));
        toast({ title: "Helpful vote recorded!", description: "Thank you for feedback." });
    };

    return (
        <section className="py-16 sm:py-20 border-y border-neon-sky/20">
            <div className="container-bk">
                <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-10">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-neon-cyan/40 bg-neon-blue/15 text-neon-cyan px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider mb-3">
                        <Sparkles className="h-3.5 w-3.5" /> Verified Customer Feedback
                    </span>
                    <h2 className="font-display text-2xl font-black sm:text-4xl text-white tracking-tight">
                        Loved by <span className="text-neon-cyan">Shoppers</span> Nationwide
                    </h2>
                    <p className="mt-3 text-text-secondary text-sm sm:text-base font-medium">
                        Over 4,800+ 5-star reviews from verified buyers across Pakistan.
                    </p>

                    <div className="mt-6 flex items-center gap-2 p-1.5 rounded-full neon-card flex-wrap justify-center">
                        {(["all", "watch", "sneaker"] as const).map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setFilter(tab)}
                                className={`rounded-full px-5 py-2 text-xs font-bold transition-all ${
                                    filter === tab
                                        ? "btn-electric text-white shadow-neon"
                                        : "text-slate-300 hover:text-white"
                                }`}
                            >
                                {tab === "all" ? `All Reviews (${REVIEWS_DATA.length})` : tab === "watch" ? "Watches" : "Shoes"}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    <AnimatePresence mode="popLayout">
                        {filtered.map((rev) => (
                            <motion.div
                                key={rev.id}
                                layout
                                initial={{ opacity: 0, scale: 0.96 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.96 }}
                                transition={{ duration: 0.3 }}
                                className="flex flex-col justify-between rounded-3xl neon-card neon-card-hover p-6 sm:p-7"
                            >
                                <div>
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <img
                                                src={rev.avatar}
                                                alt={rev.author}
                                                className="h-12 w-12 rounded-full object-cover ring-2 ring-neon-cyan/40"
                                            />
                                            <div>
                                                <div className="flex items-center gap-1.5">
                                                    <h4 className="font-sans font-bold text-white text-base">{rev.author}</h4>
                                                    {rev.verified && (
                                                        <span className="flex items-center text-[10px] font-bold text-emerald-400 gap-0.5">
                                                            <CheckCircle className="h-3 w-3" /> Verified
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-text-secondary">
                                                    {rev.location} • {rev.date}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-0.5 text-neon-gold">
                                            {Array.from({ length: rev.rating }).map((_, i) => (
                                                <Star key={i} className="h-4 w-4 fill-neon-gold text-neon-gold" />
                                            ))}
                                        </div>
                                    </div>

                                    <Badge className="mb-3 bg-neon-blue/20 text-neon-cyan border border-neon-cyan/35 font-bold text-xs">
                                        {rev.productName}
                                    </Badge>

                                    <h5 className="font-display font-bold text-lg text-white mb-2">&ldquo;{rev.title}&rdquo;</h5>
                                    <p className="text-sm leading-relaxed text-slate-300 font-medium">{rev.content}</p>
                                </div>

                                <div className="mt-6 flex items-center justify-between border-t border-neon-sky/15 pt-4">
                                    <span className="text-xs text-text-secondary flex items-center gap-1 font-medium">
                                        <Quote className="h-3.5 w-3.5 text-neon-cyan" /> Verified Purchase
                                    </span>
                                    <button
                                        onClick={() => handleLike(rev.id, rev.likes)}
                                        className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-neon-cyan transition-colors font-semibold"
                                    >
                                        <ThumbsUp className="h-3.5 w-3.5" />
                                        <span>Helpful ({likesMap[rev.id] ?? rev.likes})</span>
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            </div>
        </section>
    );
}
