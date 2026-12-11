import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
    ArrowRight,
    Truck,
    ShieldCheck,
    Zap,
    Headphones,
    Sparkles,
    ChevronRight,
    Calendar,
    Clock,
    Watch,
    Footprints,
} from "lucide-react";
import { useCategories, useProducts, useBanners } from "@/features/catalog/api";
import { ProductCard } from "@/components/product/product-card";
import { ProductGridSkeleton } from "@/components/product/product-card-skeleton";
import { PromoBanner } from "@/components/storefront/promo-banner";
import { Reveal } from "@/components/storefront/reveal";
import { HearFromCustomers } from "@/components/storefront/hear-from-customers";
import { Button } from "@/components/ui/button";
import { useSEO } from "@/lib/seo";

/** Glowing Cyan Neon Hourglass SVG Illustration */
function NeonHourglass({ className = "h-16 w-12" }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 64 88"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            aria-hidden="true"
        >
            <defs>
                <linearGradient id="hgFrame" x1="0" y1="0" x2="64" y2="88" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E2E8F0" />
                    <stop offset="50%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0A4BFF" />
                </linearGradient>
                <linearGradient id="hgSand" x1="32" y1="18" x2="32" y2="74" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#7DD3FC" />
                    <stop offset="100%" stopColor="#0095FF" />
                </linearGradient>
            </defs>
            {/* Top & Bottom Metallic Caps */}
            <rect x="8" y="4" width="48" height="6" rx="3" fill="url(#hgFrame)" />
            <rect x="8" y="78" width="48" height="6" rx="3" fill="url(#hgFrame)" />
            {/* Side Pillars */}
            <line x1="13" y1="10" x2="13" y2="78" stroke="url(#hgFrame)" strokeWidth="2" strokeOpacity="0.65" />
            <line x1="51" y1="10" x2="51" y2="78" stroke="url(#hgFrame)" strokeWidth="2" strokeOpacity="0.65" />
            {/* Glass Bulb Outline */}
            <path
                d="M16 10C16 26 28 36 32 44C36 36 48 26 48 10H16Z"
                stroke="#38BDF8"
                strokeWidth="2.2"
                fill="rgba(14,165,233,0.10)"
            />
            <path
                d="M16 78C16 62 28 52 32 44C36 52 48 62 48 78H16Z"
                stroke="#38BDF8"
                strokeWidth="2.2"
                fill="rgba(14,165,233,0.10)"
            />
            {/* Glowing Sand Top */}
            <path d="M21 24C23 31 29 36 32 41C35 36 41 31 43 24H21Z" fill="url(#hgSand)" opacity="0.9" />
            {/* Falling Sand Stream */}
            <line x1="32" y1="42" x2="32" y2="66" stroke="#7DD3FC" strokeWidth="2" strokeDasharray="2 2" />
            {/* Glowing Sand Bottom Mound */}
            <path d="M19 76C21 67 27 63 32 61C37 63 43 67 45 76H19Z" fill="url(#hgSand)" />
        </svg>
    );
}

/** Decorative Firework Starburst SVG */
function FireworkBurst({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
            {Array.from({ length: 16 }).map((_, idx) => {
                const angle = (idx * 360) / 16;
                return (
                    <line
                        key={idx}
                        x1="60"
                        y1="60"
                        x2="60"
                        y2="10"
                        stroke={idx % 2 === 0 ? "#38BDF8" : "#60A5FA"}
                        strokeWidth={idx % 2 === 0 ? "1.6" : "1"}
                        strokeLinecap="round"
                        strokeDasharray="3 5"
                        transform={`rotate(${angle} 60 60)`}
                        opacity={idx % 2 === 0 ? "0.75" : "0.45"}
                    />
                );
            })}
            <circle cx="60" cy="60" r="4" fill="#E0F2FE" />
        </svg>
    );
}

/** Earbuds Icon for Category Card */
function EarbudsIcon({ className = "h-4 w-4" }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
            <path d="M7 5a4 4 0 0 1 4 4v8a2 2 0 0 1-4 0v-5a4 4 0 0 1 0-7Z" />
            <path d="M17 5a4 4 0 0 0-4 4v8a2 2 0 0 0 4 0v-5a4 4 0 0 0 0-7Z" />
        </svg>
    );
}

export default function HomePage() {
    useSEO({
        title: "BK Store — BK Tajir (bktajir.com) | New Year Sale 2027 — Watches, Earbuds & Shoes",
        description:
            "BK Store (Official BK Tajir at bktajir.com) — New Year Mega Sale Up to 40% OFF! Buy original luxury watches, wireless earbuds & premium shoes with Cash on Delivery nationwide.",
        canonicalPath: "/",
    });

    const { data: categories } = useCategories();
    const { data: newArrivals, isLoading: loadingNewArrivals } = useProducts({ placement: "new_arrival", pageSize: 8 });
    const { data: allProducts, isLoading: loadingAllProducts } = useProducts({ pageSize: 8 });
    const { data: bestSellers } = useProducts({ placement: "best_seller", pageSize: 4 });
    const { data: secondaryBanners } = useBanners("home_secondary");

    // Live Countdown State for the 15 December – 10 Jan New Year Sale
    const targetTimestamp = useMemo(() => {
        const sale2027End = new Date("2027-01-10T23:59:59+05:00").getTime();
        if (sale2027End > Date.now()) return sale2027End;
        return Date.now() + 26 * 24 * 60 * 60 * 1000;
    }, []);

    const [countdown, setCountdown] = useState(() => {
        const diff = Math.max(0, Math.floor((targetTimestamp - Date.now()) / 1000));
        return {
            days: Math.floor(diff / 86400),
            hours: Math.floor((diff % 86400) / 3600),
            minutes: Math.floor((diff % 3600) / 60),
            seconds: diff % 60,
        };
    });

    useEffect(() => {
        const tick = () => {
            const diff = Math.max(0, Math.floor((targetTimestamp - Date.now()) / 1000));
            setCountdown({
                days: Math.floor(diff / 86400),
                hours: Math.floor((diff % 86400) / 3600),
                minutes: Math.floor((diff % 3600) / 60),
                seconds: diff % 60,
            });
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [targetTimestamp]);

    const pad = (n: number) => String(n).padStart(2, "0");

    // Smart category slug matcher so the 3 signature showcase cards always link to live store categories
    const featuredCategories = useMemo(() => {
        const findCatLink = (keywords: string[], fallbackQuery: string) => {
            const match = categories?.find((c) => {
                const hay = `${c.slug} ${c.name}`.toLowerCase();
                return keywords.some((kw) => hay.includes(kw));
            });
            return match ? `/shop/${match.slug}` : `/search?q=${encodeURIComponent(fallbackQuery)}`;
        };

        return [
            {
                key: "watches",
                label: "Watches",
                image: "/theme/cat-watches.jpg",
                to: findCatLink(["watch", "timepiece", "chronograph", "rolex"], "watch"),
                icon: Watch,
            },
            {
                key: "earbuds",
                label: "Earbuds",
                image: "/theme/cat-earbuds.jpg",
                to: findCatLink(["earbud", "airpod", "audio", "headphone", "wireless"], "earbuds"),
                icon: EarbudsIcon,
            },
            {
                key: "shoes",
                label: "Shoes",
                image: "/theme/cat-shoes.jpg",
                to: findCatLink(["shoe", "sneaker", "footwear", "loafer"], "shoes"),
                icon: Footprints,
            },
        ];
    }, [categories]);

    // Any extra database categories beyond the 3 featured ones
    const extraCategories = useMemo(() => {
        if (!categories) return [];
        const mainKeywords = ["watch", "timepiece", "earbud", "airpod", "audio", "shoe", "sneaker", "footwear"];
        return categories.filter((c) => {
            const hay = `${c.slug} ${c.name}`.toLowerCase();
            return !mainKeywords.some((kw) => hay.includes(kw));
        });
    }, [categories]);

    const displayProducts =
        newArrivals && newArrivals.items.length > 0
            ? newArrivals.items
            : allProducts?.items ?? [];

    return (
        <div className="space-y-6 sm:space-y-10 pb-6">
            {/* ── 1. HERO SECTION: NEW YEAR SALE 2027 ── */}
            <section className="relative overflow-hidden border-b border-neon-sky/30 bg-[#020612] shadow-[0_12px_40px_rgba(0,10,36,0.9)]">
                {/* Ambient Cosmic Radial Glows & Fireworks */}
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_25%_30%,rgba(14,116,244,0.28),transparent_70%)]" />
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_80%_55%,rgba(0,210,255,0.22),transparent_72%)]" />

                <FireworkBurst className="pointer-events-none absolute -left-8 top-3 h-28 w-28 sm:h-44 sm:w-44 opacity-70 animate-pulse-glow" />
                <FireworkBurst className="pointer-events-none absolute left-[38%] top-2 h-24 w-24 sm:h-36 sm:w-36 opacity-60 animate-pulse-glow" />

                {/* Widescreen Desktop Background Blending */}
                <div className="pointer-events-none hidden md:block absolute inset-y-0 right-0 w-[68%] overflow-hidden">
                    <img
                        src="/theme/hero-showcase.jpg"
                        alt="BK Store Luxury Watch, Wireless Earbuds & Sneaker Collection"
                        className="h-full w-full object-cover object-[72%_center] opacity-95"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#020612] via-[#020612]/45 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#020612] via-transparent to-[#020612]/40" />
                </div>

                {/* Top-Right Corner Ribbon Badge ("25 DAYS ONLY") */}
                <div className="absolute right-2.5 top-2.5 sm:right-6 sm:top-4 z-30">
                    <div className="relative flex flex-col items-center justify-center rounded-2xl border border-neon-cyan/60 bg-gradient-to-b from-[#0E6BFF] via-[#073BA8] to-[#041E5C] px-2.5 py-1.5 sm:px-4 sm:py-2.5 text-center shadow-[0_0_24px_rgba(0,210,255,0.45)] rotate-3">
                        <span className="font-orbitron text-lg sm:text-2xl lg:text-3xl font-black leading-none text-white drop-shadow">
                            {countdown.days > 25 ? 25 : Math.max(1, countdown.days)}
                        </span>
                        <span className="mt-0.5 font-display text-[9px] sm:text-[11px] font-black uppercase tracking-wider text-neon-gold leading-tight">
                            DAYS
                        </span>
                        <span className="font-display text-[9px] sm:text-[11px] font-black uppercase tracking-wider text-neon-gold leading-tight">
                            ONLY
                        </span>
                    </div>
                </div>

                {/* Hero Content Grid */}
                <div className="container-bk relative z-20 pt-6 pb-6 sm:py-12 lg:py-16 xl:py-20">
                    <div className="grid items-center gap-4 max-[354px]:grid-cols-1 grid-cols-12">
                        {/* Left Column: Monumental Campaign Typography */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.55, ease: "easeOut" }}
                            className="max-[354px]:col-span-1 col-span-7 md:col-span-6 lg:col-span-6 flex flex-col items-start text-left"
                        >
                            {/* Angled Ribbon Pill: BK STORE PRESENTS */}
                            <div className="mb-2 sm:mb-3 inline-flex -skew-x-12 items-center rounded-md border border-neon-cyan/60 bg-gradient-to-r from-[#0A4BFF] via-[#1475FF] to-[#00B8FF] px-2.5 sm:px-4 py-0.5 sm:py-1 shadow-[0_0_16px_rgba(20,117,255,0.6)]">
                                <span className="skew-x-12 font-display text-[9px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-white">
                                    BK STORE PRESENTS
                                </span>
                            </div>

                            {/* NEW YEAR / SALE / 2027 */}
                            <h1 className="flex flex-col leading-[0.92] select-none">
                                <span className="font-display text-[1.4rem] sm:text-4xl lg:text-5xl xl:text-[3.4rem] font-black italic tracking-tight text-chrome">
                                    NEW YEAR
                                </span>
                                <span className="font-display text-[2.55rem] sm:text-6xl lg:text-7xl xl:text-[5.4rem] font-black italic tracking-tight text-electric-glow py-0.5">
                                    SALE
                                </span>
                                <span className="font-display text-[2.05rem] sm:text-5xl lg:text-6xl xl:text-[4.4rem] font-black italic tracking-tight text-chrome">
                                    2027
                                </span>
                            </h1>

                            {/* UP TO 40% OFF Electric Strip */}
                            <div className="mt-2.5 sm:mt-4 inline-flex -skew-x-12 items-center gap-1.5 sm:gap-2.5 rounded-lg border border-neon-cyan/70 bg-gradient-to-r from-[#062C80] via-[#0F6BFF] to-[#38BDF8] px-3 sm:px-5 py-1 sm:py-1.5 shadow-[0_0_20px_rgba(0,210,255,0.45)]">
                                <span className="skew-x-12 font-display text-xs sm:text-lg lg:text-xl font-extrabold uppercase tracking-wide text-white">
                                    UP TO
                                </span>
                                <span className="skew-x-12 font-display text-base sm:text-2xl lg:text-3xl font-black uppercase tracking-tight text-[#020817] drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
                                    40% OFF
                                </span>
                            </div>

                            {/* Tagline */}
                            <p className="mt-2 sm:mt-3 font-sans text-[11px] sm:text-base lg:text-lg italic font-semibold text-slate-100/95 drop-shadow">
                                New Year. New Style. New Deals.
                            </p>

                            {/* Sale Dates */}
                            <div className="mt-1.5 sm:mt-2.5 inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-neon-gold/30 bg-amber-500/10 px-3 py-1 text-[11px] sm:text-sm lg:text-base font-extrabold text-amber-300">
                                <Calendar className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5 text-neon-gold shrink-0" />
                                <span>15 December – 10 Jan</span>
                            </div>

                            {/* Chrome Pill CTA Button: SHOP NOW -> */}
                            <div className="mt-3.5 sm:mt-6">
                                <Link
                                    to="/shop"
                                    className="inline-flex items-center justify-center gap-1.5 sm:gap-2.5 rounded-full btn-chrome px-5 py-2.5 sm:px-9 sm:py-3.5 font-display text-xs sm:text-base font-black uppercase tracking-wider"
                                >
                                    <span>SHOP NOW</span>
                                    <ArrowRight className="h-3.5 w-3.5 sm:h-5 sm:w-5 stroke-[2.8]" />
                                </Link>
                            </div>
                        </motion.div>

                        {/* Right Column (Mobile & Tablet Visual Showcase; Desktop uses full-bleed background + spacer) */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.94 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.6, delay: 0.1 }}
                            className="max-[354px]:col-span-1 col-span-5 md:col-span-6 lg:col-span-6 relative flex items-center justify-center"
                        >
                            <div className="relative w-full md:hidden aspect-[4/5] max-[354px]:aspect-[16/10] rounded-2xl overflow-hidden">
                                <img
                                    src="/theme/hero-showcase.jpg"
                                    alt="BK Store Watch, Earbuds and Shoes Showcase"
                                    className="h-full w-full object-cover object-[76%_center] scale-110"
                                />
                                {/* Smooth vignette edges so image melts into hero background */}
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#020612] via-transparent to-transparent w-1/3" />
                                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#020612] to-transparent" />
                                <div className="pointer-events-none absolute inset-x-0 top-0 h-1/5 bg-gradient-to-b from-[#020612]/80 to-transparent" />
                            </div>
                            {/* Desktop height anchor */}
                            <div className="hidden md:block h-[360px] lg:h-[420px] w-full" />
                        </motion.div>
                    </div>
                </div>

                {/* Bottom Neon Divider Filament */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-neon-cyan to-transparent shadow-[0_0_16px_#00D2FF]" />
            </section>

            {/* ── 2. LIVE COUNTDOWN BAR ("SALE ENDS IN") ── */}
            <section className="container-bk">
                <div className="relative rounded-2xl sm:rounded-3xl neon-card px-3 py-4 sm:px-6 sm:py-5 overflow-hidden">
                    {/* Ambient top center glow */}
                    <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 h-24 w-72 rounded-full bg-neon-cyan/20 blur-2xl" />

                    {/* Top Header Label: SALE ENDS IN */}
                    <div className="mb-3 flex items-center justify-center gap-2">
                        <span className="section-line-left w-8 sm:w-20" />
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-neon-cyan/45 bg-[#05132E]/90 px-3.5 py-1 shadow-neon">
                            <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-neon-cyan animate-pulse" />
                            <span className="font-display text-[11px] sm:text-sm font-black uppercase tracking-[0.14em] text-white">
                                SALE ENDS IN
                            </span>
                        </div>
                        <span className="section-line-right w-8 sm:w-20" />
                    </div>

                    <div className="flex flex-col md:flex-row items-center justify-between gap-3.5 md:gap-6">
                        {/* Left: Glowing Hourglass */}
                        <div className="hidden sm:flex items-center justify-center shrink-0">
                            <div className="relative flex items-center justify-center p-1">
                                <div className="absolute inset-0 rounded-full bg-neon-cyan/20 blur-xl" />
                                <NeonHourglass className="relative h-16 w-12 lg:h-20 lg:w-14 drop-shadow-[0_0_12px_rgba(0,210,255,0.75)]" />
                            </div>
                        </div>

                        {/* Center: 4 Neon Countdown Boxes (Days / Hours / Minutes / Seconds) */}
                        <div className="grid grid-cols-4 gap-2 sm:gap-3.5 w-full max-w-xl mx-auto">
                            {[
                                { value: pad(countdown.days), label: "Days" },
                                { value: pad(countdown.hours), label: "Hours" },
                                { value: pad(countdown.minutes), label: "Minutes" },
                                { value: pad(countdown.seconds), label: "Seconds" },
                            ].map((unit) => (
                                <div
                                    key={unit.label}
                                    className="flex flex-col items-center justify-center rounded-xl sm:rounded-2xl border border-neon-sky/45 bg-gradient-to-b from-[#0A1938] to-[#030917] py-2.5 px-1.5 sm:py-3.5 sm:px-4 shadow-[0_0_16px_rgba(14,165,233,0.2),inset_0_1px_0_rgba(255,255,255,0.18)]"
                                >
                                    <span className="font-orbitron text-xl sm:text-3xl lg:text-4xl font-black tracking-wider text-white drop-shadow-[0_0_10px_rgba(56,189,248,0.45)]">
                                        {unit.value}
                                    </span>
                                    <span className="mt-0.5 text-[10px] sm:text-xs font-semibold text-slate-300 tracking-wide">
                                        {unit.label}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Right: HURRY UP! DON'T MISS THIS DEAL! */}
                        <div className="shrink-0 flex items-center justify-center">
                            <div className="-skew-x-6 rounded-xl border border-neon-cyan/40 bg-gradient-to-r from-[#082567] to-[#0C3B9E] px-3.5 py-1.5 sm:px-4 sm:py-2.5 text-center shadow-neon">
                                <p className="skew-x-6 font-display text-xs sm:text-sm font-black uppercase tracking-wider text-neon-gold leading-tight">
                                    HURRY UP!
                                </p>
                                <p className="skew-x-6 font-display text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide text-white leading-tight mt-0.5">
                                    DON&apos;T MISS THIS DEAL!
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── 3. SHOP BY CATEGORY (3 Signature Neon Cards + Extra DB Categories) ── */}
            <section className="container-bk pt-2">
                {/* Section Header with Diamond-Tipped Glowing Lines */}
                <div className="mb-4 sm:mb-7 flex items-center justify-center gap-2.5 sm:gap-4">
                    <div className="flex items-center flex-1 max-w-[90px] sm:max-w-[180px]">
                        <div className="section-line-left w-full" />
                        <span className="h-2 w-2 rotate-45 bg-neon-cyan shadow-[0_0_8px_#00D2FF] shrink-0" />
                    </div>

                    <h2 className="font-display text-base sm:text-2xl lg:text-3xl font-black uppercase tracking-wider text-center whitespace-nowrap">
                        <span className="text-white">SHOP BY </span>
                        <span className="text-neon-cyan drop-shadow-[0_0_12px_rgba(0,210,255,0.5)]">CATEGORY</span>
                    </h2>

                    <div className="flex items-center flex-1 max-w-[90px] sm:max-w-[180px]">
                        <span className="h-2 w-2 rotate-45 bg-neon-cyan shadow-[0_0_8px_#00D2FF] shrink-0" />
                        <div className="section-line-right w-full" />
                    </div>
                </div>

                {/* 3-Card Neon Showcase (3-across on standard smartphones, tablets & desktops; 1-col only on <350px) */}
                <div className="grid max-[349px]:grid-cols-1 grid-cols-3 gap-2 sm:gap-4 lg:gap-6">
                    {featuredCategories.map((cat, idx) => {
                        const Icon = cat.icon;
                        return (
                            <Reveal key={cat.key} direction="up" delay={idx * 70}>
                                <Link
                                    to={cat.to}
                                    className="group relative flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl neon-card neon-card-hover"
                                >
                                    {/* Product Visual */}
                                    <div className="relative aspect-[4/3] sm:aspect-[16/11] w-full overflow-hidden bg-[#040B1A]">
                                        <img
                                            src={cat.image}
                                            alt={cat.label}
                                            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-108"
                                        />
                                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#050E22] to-transparent" />
                                    </div>

                                    {/* Card Bottom Bar: Icon + Title + Neon Circle Chevron */}
                                    <div className="flex items-center justify-between gap-1 px-2 py-2 sm:px-4 sm:py-3.5 bg-gradient-to-r from-[#050E22] via-[#081838] to-[#050E22] border-t border-neon-sky/25">
                                        <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                                            <Icon className="hidden xs:block sm:block h-3.5 w-3.5 sm:h-4.5 sm:w-4.5 text-slate-200 group-hover:text-neon-cyan transition-colors shrink-0" />
                                            <span className="font-display text-[11px] sm:text-base lg:text-lg font-extrabold text-white group-hover:text-neon-cyan transition-colors truncate">
                                                {cat.label}
                                            </span>
                                        </div>

                                        <span className="flex h-5 w-5 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full border border-neon-cyan/75 bg-neon-cyan/10 text-neon-cyan shadow-[0_0_10px_rgba(0,210,255,0.45)] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:bg-neon-cyan group-hover:text-slate-950">
                                            <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4 stroke-[2.8]" />
                                        </span>
                                    </div>
                                </Link>
                            </Reveal>
                        );
                    })}
                </div>

                {/* Extra dynamic categories pills if more exist in DB */}
                {extraCategories.length > 0 && (
                    <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
                        {extraCategories.slice(0, 6).map((cat) => (
                            <Link
                                key={cat.id}
                                to={`/shop/${cat.slug}`}
                                className="inline-flex items-center gap-1.5 rounded-full neon-card neon-card-hover px-3.5 py-1.5 text-xs font-bold text-slate-200 hover:text-neon-cyan"
                            >
                                <span>{cat.name}</span>
                                <ChevronRight className="h-3.5 w-3.5 text-neon-cyan" />
                            </Link>
                        ))}
                    </div>
                )}
            </section>

            {/* ── 4. TRUST & FEATURES STRIP (FREE SHIPPING | Quality Guarantee | Fast Delivery | 24/7 Support) ── */}
            <section className="container-bk">
                <div className="rounded-2xl sm:rounded-3xl neon-card px-3 py-3.5 sm:px-6 sm:py-4">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:divide-x lg:divide-neon-sky/20">
                        {/* 1. Free Shipping */}
                        <div className="flex items-center gap-2.5 sm:gap-3.5 px-1 sm:px-3">
                            <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-neon-blue/15 border border-neon-cyan/35 text-neon-cyan shadow-neon">
                                <Truck className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-display text-xs sm:text-sm font-black uppercase leading-tight text-white">
                                    <span className="text-neon-cyan">FREE</span> SHIPPING
                                </p>
                                <p className="text-[10px] sm:text-xs text-slate-300 font-medium truncate">
                                    On All Orders
                                </p>
                            </div>
                        </div>

                        {/* 2. Quality Guarantee */}
                        <div className="flex items-center gap-2.5 sm:gap-3.5 px-1 sm:px-3 lg:pl-6">
                            <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-neon-blue/15 border border-neon-cyan/35 text-neon-cyan shadow-neon">
                                <ShieldCheck className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-display text-xs sm:text-sm font-extrabold leading-tight text-white">
                                    Quality
                                </p>
                                <p className="text-[11px] sm:text-xs text-slate-200 font-semibold truncate">
                                    Guarantee
                                </p>
                            </div>
                        </div>

                        {/* 3. Fast Delivery */}
                        <div className="flex items-center gap-2.5 sm:gap-3.5 px-1 sm:px-3 lg:pl-6">
                            <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-neon-blue/15 border border-neon-cyan/35 text-neon-cyan shadow-neon">
                                <Zap className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5 fill-neon-cyan/25" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-display text-xs sm:text-sm font-extrabold leading-tight text-white">
                                    Fast
                                </p>
                                <p className="text-[11px] sm:text-xs text-slate-200 font-semibold truncate">
                                    Delivery
                                </p>
                            </div>
                        </div>

                        {/* 4. 24/7 Support */}
                        <div className="flex items-center gap-2.5 sm:gap-3.5 px-1 sm:px-3 lg:pl-6">
                            <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-neon-blue/15 border border-neon-cyan/35 text-neon-cyan shadow-neon">
                                <Headphones className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-display text-xs sm:text-sm font-extrabold leading-tight text-white">
                                    24/7
                                </p>
                                <p className="text-[11px] sm:text-xs text-slate-200 font-semibold truncate">
                                    Support
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── 5. SPECIAL COMBO DEAL BANNER (Watch + Earbuds — Get Extra 25% OFF) ── */}
            <section className="container-bk">
                <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl neon-card">
                    {/* Ambient royal-blue glow */}
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(20,117,255,0.22),transparent_70%)]" />

                    {/* Top-Right Angled Badge: LIMITED TIME! */}
                    <div className="absolute right-2.5 top-2.5 sm:right-5 sm:top-4 z-20">
                        <div className="-rotate-6 rounded-lg border border-neon-cyan/70 bg-gradient-to-r from-[#0A4BFF] to-[#00B8FF] px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-center shadow-[0_0_16px_rgba(0,210,255,0.55)]">
                            <span className="block font-display text-[9px] sm:text-xs font-black uppercase tracking-wider text-white leading-none">
                                LIMITED
                            </span>
                            <span className="block font-display text-[9px] sm:text-xs font-black uppercase tracking-wider text-white leading-none mt-0.5">
                                TIME!
                            </span>
                        </div>
                    </div>

                    <div className="relative z-10 grid grid-cols-12 items-center gap-2 sm:gap-6 p-3.5 sm:p-6 lg:px-10 lg:py-7">
                        {/* Left: Silver & Blue Gift Box */}
                        <div className="col-span-3 sm:col-span-3 flex items-center justify-center">
                            <div className="relative w-20 h-20 sm:w-32 sm:h-32 lg:w-40 lg:h-40 rounded-2xl overflow-hidden">
                                <img
                                    src="/theme/gift-box.jpg"
                                    alt="Special Combo Gift Box"
                                    className="h-full w-full object-cover scale-110"
                                />
                                <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_18px_10px_#061024]" />
                            </div>
                        </div>

                        {/* Center: Headline & Chrome CTA */}
                        <div className="col-span-9 sm:col-span-5 flex flex-col items-start sm:items-center sm:text-center pr-12 sm:pr-0">
                            <h3 className="font-display text-base sm:text-2xl lg:text-3xl font-black uppercase tracking-wide leading-tight">
                                <span className="text-white">SPECIAL </span>
                                <span className="text-neon-cyan drop-shadow-[0_0_10px_rgba(0,210,255,0.55)]">
                                    COMBO DEAL
                                </span>
                            </h3>

                            <div className="mt-1 sm:mt-1.5 flex items-center gap-2 text-xs sm:text-base lg:text-lg font-bold text-slate-200">
                                <span className="hidden sm:inline-block h-[1px] w-6 bg-neon-sky/60" />
                                <span>Watch + Earbuds</span>
                                <span className="hidden sm:inline-block h-[1px] w-6 bg-neon-sky/60" />
                            </div>

                            <Link
                                to="/shop"
                                className="mt-3 sm:mt-4 inline-flex items-center justify-center rounded-full btn-chrome px-4 py-2 sm:px-7 sm:py-3 font-display text-xs sm:text-sm lg:text-base font-black tracking-wide"
                            >
                                Get Extra 25% OFF
                            </Link>
                        </div>

                        {/* Right: Watch + Earbuds Duo Visual */}
                        <div className="col-span-12 sm:col-span-4 mt-2 sm:mt-0 flex items-center justify-center">
                            <div className="relative w-full max-w-[260px] sm:max-w-[280px] aspect-[16/10] sm:aspect-[4/3] rounded-2xl overflow-hidden border border-neon-sky/20 bg-[#030816]">
                                <img
                                    src="/theme/combo-deal.jpg"
                                    alt="Watch and Wireless Earbuds Combo"
                                    className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-105"
                                />
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050D20]/60 via-transparent to-transparent" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Secondary Admin Promo Banners (if configured in Supabase) ── */}
            {secondaryBanners && secondaryBanners.length > 0 && (
                <Reveal as="section" className="container-bk pt-4">
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        {secondaryBanners.slice(0, 2).map((b) => (
                            <PromoBanner key={b.id} banner={b} variant="compact" />
                        ))}
                    </div>
                </Reveal>
            )}

            {/* ── 6. NEW YEAR FEATURED DEALS & ARRIVALS (Live Catalog) ── */}
            <Reveal as="section" className="container-bk pt-6 sm:pt-10">
                <div className="mb-6 sm:mb-9 flex items-end justify-between gap-2 min-w-0">
                    <div>
                        <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-neon-cyan bg-neon-blue/15 border border-neon-cyan/35 px-3.5 py-1 rounded-full mb-2">
                            <Sparkles className="h-3.5 w-3.5 text-neon-cyan" /> New Year Sale Collection
                        </span>
                        <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-black text-white">
                            Trending <span className="text-neon-cyan">Deals</span>
                        </h2>
                    </div>
                    <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="font-bold text-neon-cyan hover:text-white hover:bg-neon-blue/20 rounded-full"
                    >
                        <Link to="/shop">
                            View all <ChevronRight className="h-4 w-4 ml-0.5" />
                        </Link>
                    </Button>
                </div>

                {loadingNewArrivals && loadingAllProducts ? (
                    <ProductGridSkeleton count={8} />
                ) : displayProducts.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                        {displayProducts.map((p, i) => (
                            <Reveal key={p.id} direction="up" delay={i * 50}>
                                <ProductCard product={p} />
                            </Reveal>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl neon-card p-10 text-center text-text-secondary">
                        No products available at the moment.
                    </div>
                )}
            </Reveal>

            {/* ── 7. BEST SELLERS ── */}
            {bestSellers && bestSellers.items.length > 0 && (
                <Reveal as="section" className="container-bk pt-6 sm:pt-10">
                    <div className="mb-6 sm:mb-9 flex items-end justify-between gap-2">
                        <div>
                            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-neon-gold bg-amber-500/10 border border-amber-400/35 px-3.5 py-1 rounded-full mb-2">
                                <Sparkles className="h-3.5 w-3.5 text-neon-gold" /> Customer Favorites
                            </span>
                            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-black text-white">
                                Best <span className="text-neon-cyan">Sellers</span>
                            </h2>
                        </div>
                        <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="font-bold text-neon-cyan hover:text-white hover:bg-neon-blue/20 rounded-full"
                        >
                            <Link to="/shop">
                                View all <ChevronRight className="h-4 w-4 ml-0.5" />
                            </Link>
                        </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
                        {bestSellers.items.map((p, i) => (
                            <Reveal key={p.id} direction="up" delay={i * 50}>
                                <ProductCard product={p} />
                            </Reveal>
                        ))}
                    </div>
                </Reveal>
            )}

            {/* ── 8. REAL WHATSAPP CUSTOMER REVIEWS MARQUEE ── */}
            <div className="pt-6">
                <HearFromCustomers />
            </div>

            {/* ── 9. VIP INNER CIRCLE MEMBERSHIP CARD ── */}
            <section className="container-bk pt-4">
                <div className="relative overflow-hidden rounded-3xl neon-card p-7 sm:p-12 lg:p-16 text-center">
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,117,255,0.24)_0%,transparent_70%)]" />
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.55 }}
                        className="relative z-10"
                    >
                        <span className="inline-flex items-center gap-2 rounded-full border border-neon-cyan/45 bg-neon-blue/20 text-neon-cyan px-5 py-1.5 text-xs font-extrabold uppercase tracking-[0.2em] mb-5 shadow-neon">
                            <Sparkles className="h-3.5 w-3.5" /> Exclusive Members Club
                        </span>
                        <h2 className="mx-auto max-w-2xl font-display text-2xl sm:text-4xl md:text-5xl font-black text-white leading-tight">
                            Join the <span className="text-chrome">BK Store</span>{" "}
                            <span className="text-neon-cyan">Inner Circle</span>
                        </h2>
                        <p className="mx-auto mt-4 max-w-lg text-text-secondary text-xs sm:text-base leading-relaxed font-medium">
                            Unlock early access to New Year mega drops, VIP combo discounts, and priority express shipping across Pakistan.
                        </p>
                        <div className="mt-7 sm:mt-9 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3.5 sm:gap-4">
                            <Link
                                to="/register"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full btn-chrome px-8 py-3.5 font-display text-sm sm:text-base font-black uppercase tracking-wider"
                            >
                                Create VIP Account <ArrowRight className="h-4.5 w-4.5" />
                            </Link>
                            <Link
                                to="/shop"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full btn-electric px-8 py-3.5 font-display text-sm sm:text-base font-extrabold uppercase tracking-wider"
                            >
                                Browse All Deals
                            </Link>
                        </div>

                        <div className="mt-10 sm:mt-12 grid grid-cols-3 gap-4 max-w-lg mx-auto border-t border-neon-sky/20 pt-8">
                            {[
                                { val: "5,000+", label: "Happy Customers" },
                                { val: "500+", label: "Premium Styles" },
                                { val: "100%", label: "Quality Checked" },
                            ].map((s) => (
                                <div key={s.label} className="text-center">
                                    <div className="font-orbitron text-lg sm:text-3xl font-black text-neon-cyan">
                                        {s.val}
                                    </div>
                                    <div className="text-[10px] sm:text-xs text-slate-300 mt-1 font-semibold uppercase tracking-wider">
                                        {s.label}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </div>
            </section>
        </div>
    );
}
