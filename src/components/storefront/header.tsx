import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
    Heart,
    Menu,
    Search,
    ShoppingCart,
    User,
    X,
    LayoutDashboard,
    ChevronRight,
    Home,
    Tag,
    LayoutGrid,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/app/providers/AuthProvider";
import { useGuestCart } from "@/lib/cart/guest-cart";
import { useGuestWishlist } from "@/lib/cart/guest-wishlist";
import { BkLogo } from "@/components/ui/bk-logo";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trackMetaSearch } from "@/lib/meta-pixel";

const NAV_LINKS = [
    { label: "Home", to: "/", end: true },
    { label: "Shop Deals", to: "/shop" },
    { label: "Categories", to: "/categories" },
    { label: "Track Order", to: "/track-order" },
    { label: "About", to: "/about" },
    { label: "Contact", to: "/contact" },
];

export function Header() {
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [query, setQuery] = useState("");
    const navigate = useNavigate();
    const { user, profile, isAdmin } = useAuth();
    const cartCount = useGuestCart((s) => s.count());
    const setDrawerOpen = useGuestCart((s) => s.setDrawerOpen);
    const wishlistCount = useGuestWishlist((s) => s.productIds.length);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 12);
        window.addEventListener("scroll", onScroll);
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        if (mobileOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [mobileOpen]);

    const submitSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = query.trim();
        if (trimmed) {
            trackMetaSearch(trimmed);
            navigate(`/search?q=${encodeURIComponent(trimmed)}`);
            setSearchOpen(false);
            setMobileOpen(false);
            setQuery("");
        }
    };

    const accountHref =
        user || (typeof window !== "undefined" && localStorage.getItem("bk_customer_email"))
            ? "/account"
            : "/login";

    return (
        <>
            <header
                className={cn(
                    "sticky top-0 z-40 w-full transition-all duration-300 border-b border-neon-sky/30",
                    scrolled
                        ? "bg-[#030816]/95 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,12,40,0.85)]"
                        : "bg-gradient-to-b from-[#040B1E]/95 to-[#030816]/92 backdrop-blur-md",
                )}
            >
                {/* Glowing neon bottom filament */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-neon-cyan/80 to-transparent shadow-[0_0_12px_#00D2FF]" />

                <div className="container-bk relative flex h-16 sm:h-[4.5rem] lg:h-20 items-center justify-between gap-2">
                    {/* Left: Mobile Hamburger OR Desktop Brand */}
                    <div className="flex items-center gap-2 lg:w-auto w-[4.5rem] shrink-0">
                        <button
                            type="button"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-100 transition-all hover:bg-neon-blue/15 hover:text-neon-cyan active:scale-95 lg:hidden"
                            aria-label="Open menu"
                            onClick={() => setMobileOpen(true)}
                        >
                            <Menu className="h-6 w-6 stroke-[2.2]" />
                        </button>

                        <Link
                            to="/"
                            className="hidden lg:inline-flex shrink-0"
                            title="BK Store — BK Tajir (bktajir.com)"
                            aria-label="BK Store — BK Tajir Home"
                        >
                            <BkLogo size="md" variant="full" centered />
                        </Link>
                    </div>

                    {/* Center: Mobile Centered Logo OR Desktop Navigation */}
                    <Link
                        to="/"
                        className="lg:hidden flex items-center justify-center min-w-0"
                        title="BK Store — BK Tajir (bktajir.com)"
                        aria-label="BK Store — BK Tajir Home"
                    >
                        <BkLogo size="sm" variant="full" centered />
                    </Link>

                    <nav className="hidden items-center gap-7 xl:gap-8 lg:flex">
                        {NAV_LINKS.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                end={link.end}
                                className={({ isActive }) =>
                                    cn(
                                        "relative py-1.5 text-sm font-semibold tracking-wide transition-colors",
                                        isActive
                                            ? "text-neon-cyan drop-shadow-[0_0_8px_rgba(0,210,255,0.5)]"
                                            : "text-slate-300 hover:text-white",
                                    )
                                }
                            >
                                {({ isActive }) => (
                                    <>
                                        {link.label}
                                        {isActive && (
                                            <motion.div
                                                layoutId="activeNavIndicator"
                                                className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full bg-neon-cyan shadow-[0_0_10px_#00D2FF]"
                                                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                            />
                                        )}
                                    </>
                                )}
                            </NavLink>
                        ))}
                    </nav>

                    {/* Right: Search + Cart (Mobile) + Wishlist/Account/Admin (Desktop) */}
                    <div className="flex items-center justify-end gap-1 sm:gap-2 w-[4.5rem] lg:w-auto shrink-0">
                        <button
                            type="button"
                            aria-label="Search"
                            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-slate-100 transition-all hover:bg-neon-blue/15 hover:text-neon-cyan active:scale-95"
                            onClick={() => setSearchOpen((v) => !v)}
                        >
                            <Search className="h-5 w-5 stroke-[2.2]" />
                        </button>

                        <Link
                            to="/wishlist"
                            aria-label="Wishlist"
                            className="relative hidden lg:flex h-10 w-10 items-center justify-center rounded-full text-slate-200 transition-all hover:bg-neon-blue/15 hover:text-neon-cyan"
                        >
                            <Heart className="h-5 w-5" />
                            <AnimatePresence>
                                {wishlistCount > 0 && (
                                    <motion.span
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        exit={{ scale: 0 }}
                                        className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-1 text-[10px] font-extrabold text-white shadow-[0_0_10px_rgba(244,63,94,0.6)]"
                                    >
                                        {wishlistCount}
                                    </motion.span>
                                )}
                            </AnimatePresence>
                        </Link>

                        <button
                            type="button"
                            onClick={() => setDrawerOpen(true)}
                            aria-label="Cart"
                            className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-slate-100 transition-all hover:bg-neon-blue/15 hover:text-neon-cyan active:scale-95"
                        >
                            <ShoppingCart className="h-5 w-5 sm:h-5.5 sm:w-5.5 stroke-[2.2]" />
                            <span className="absolute -right-1 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-gradient-to-b from-[#38BDF8] to-[#0284C7] px-1 text-[10px] font-black text-white shadow-[0_0_10px_rgba(0,210,255,0.8)] border border-white/30">
                                {cartCount}
                            </span>
                        </button>

                        {isAdmin && (
                            <Link
                                to="/admin"
                                title="Admin Portal"
                                className="hidden lg:flex items-center gap-1.5 rounded-full border border-neon-cyan/40 bg-neon-blue/15 px-3.5 py-1.5 text-xs font-bold text-neon-cyan transition-all hover:bg-neon-blue/30 shadow-neon"
                            >
                                <LayoutDashboard className="h-3.5 w-3.5" />
                                Admin
                            </Link>
                        )}

                        <Link
                            to={accountHref}
                            aria-label="Account"
                            className="hidden lg:flex h-10 w-10 items-center justify-center rounded-full text-slate-200 transition-all hover:bg-neon-blue/15 hover:text-neon-cyan"
                        >
                            <User className="h-5 w-5" />
                        </Link>
                    </div>
                </div>

                {/* Search bar drawer */}
                <AnimatePresence>
                    {searchOpen && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden border-t border-neon-sky/25 bg-[#050E24]/98 backdrop-blur-xl"
                        >
                            <form onSubmit={submitSearch} className="container-bk flex items-center gap-2.5 sm:gap-3 py-3.5">
                                <Search className="h-5 w-5 text-neon-cyan shrink-0" />
                                <Input
                                    autoFocus
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Search luxury watches, earbuds, shoes…"
                                    className="border-0 bg-transparent px-0 text-sm sm:text-base text-white focus-visible:ring-0 placeholder:text-slate-400"
                                />
                                <Button
                                    type="submit"
                                    size="sm"
                                    className="shrink-0 btn-electric rounded-full px-5 font-bold"
                                >
                                    Search
                                </Button>
                                <button
                                    type="button"
                                    onClick={() => setSearchOpen(false)}
                                    className="p-1 text-slate-400 hover:text-white"
                                    aria-label="Close search"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </header>

            {/* Mobile Drawer */}
            <AnimatePresence>
                {mobileOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 z-[9999] lg:hidden"
                    >
                        {/* Backdrop */}
                        <div
                            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                            onClick={() => setMobileOpen(false)}
                        />

                        {/* Sidebar Panel */}
                        <motion.aside
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            transition={{ type: "spring", stiffness: 320, damping: 32 }}
                            className="absolute left-0 top-0 h-full w-[84%] max-w-[320px] bg-gradient-to-b from-[#06122B] to-[#030816] border-r border-neon-sky/35 shadow-[12px_0_40px_rgba(0,10,35,0.95)] flex flex-col overflow-y-auto"
                        >
                            {/* Drawer Header */}
                            <div className="flex items-center justify-between border-b border-neon-sky/20 px-5 py-4 shrink-0">
                                <Link to="/" onClick={() => setMobileOpen(false)}>
                                    <BkLogo size="sm" variant="full" />
                                </Link>
                                <button
                                    onClick={() => setMobileOpen(false)}
                                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-neon-sky/25 bg-white/5 text-slate-200 hover:bg-neon-blue/20 hover:text-white transition-colors"
                                    aria-label="Close menu"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* User greeting */}
                            {user && (
                                <div className="mx-4 mt-4 flex items-center gap-3 rounded-2xl neon-card px-4 py-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full btn-electric text-white text-sm font-extrabold shrink-0">
                                        {profile?.first_name?.[0]?.toUpperCase() || "U"}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-white truncate">
                                            Hi, {profile?.first_name || "Member"}
                                        </p>
                                        <p className="text-xs text-text-secondary truncate">{user.email}</p>
                                    </div>
                                </div>
                            )}

                            {/* Navigation */}
                            <nav className="flex-1 px-4 pt-4 space-y-1.5">
                                {NAV_LINKS.map((link) => (
                                    <NavLink
                                        key={link.to}
                                        to={link.to}
                                        end={link.end}
                                        onClick={() => setMobileOpen(false)}
                                        className={({ isActive }) =>
                                            cn(
                                                "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-all",
                                                isActive
                                                    ? "bg-neon-blue/20 text-neon-cyan border border-neon-cyan/40 shadow-neon"
                                                    : "text-slate-300 hover:bg-white/5 hover:text-white",
                                            )
                                        }
                                    >
                                        <span className="flex items-center gap-2.5">
                                            {link.to === "/" && <Home className="h-4 w-4 text-neon-cyan" />}
                                            {link.to === "/shop" && <Tag className="h-4 w-4 text-neon-cyan" />}
                                            {link.to === "/categories" && <LayoutGrid className="h-4 w-4 text-neon-cyan" />}
                                            {link.label}
                                        </span>
                                        <ChevronRight className="h-4 w-4 opacity-50" />
                                    </NavLink>
                                ))}
                            </nav>

                            {/* Quick stats */}
                            <div className="px-4 py-4">
                                <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMobileOpen(false);
                                            setDrawerOpen(true);
                                        }}
                                        className="flex flex-col items-center justify-center gap-1.5 rounded-xl neon-card py-3 text-center transition-transform active:scale-95"
                                    >
                                        <div className="relative">
                                            <ShoppingCart className="h-5 w-5 text-neon-cyan" />
                                            {cartCount > 0 && (
                                                <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-neon-cyan px-1 text-[9px] font-black text-slate-950">
                                                    {cartCount}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-xs font-bold text-slate-200">My Cart</span>
                                    </button>
                                    <Link
                                        to="/wishlist"
                                        onClick={() => setMobileOpen(false)}
                                        className="flex flex-col items-center justify-center gap-1.5 rounded-xl neon-card py-3 text-center transition-transform active:scale-95"
                                    >
                                        <div className="relative">
                                            <Heart className="h-5 w-5 text-rose-400" />
                                            {wishlistCount > 0 && (
                                                <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                                                    {wishlistCount}
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-xs font-bold text-slate-200">Wishlist</span>
                                    </Link>
                                </div>
                            </div>

                            {/* Bottom actions */}
                            <div className="border-t border-neon-sky/20 px-4 pb-6 pt-4 flex flex-col gap-2.5 shrink-0">
                                {isAdmin && (
                                    <Link
                                        to="/admin"
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-neon-cyan/40 bg-neon-blue/15 py-3 text-sm font-bold text-neon-cyan hover:bg-neon-blue/25 transition-colors"
                                    >
                                        <LayoutDashboard className="h-4 w-4" /> Admin Portal
                                    </Link>
                                )}
                                <Link
                                    to={accountHref}
                                    onClick={() => setMobileOpen(false)}
                                    className="flex items-center justify-center gap-2 rounded-full btn-chrome py-3 text-sm font-black tracking-wide"
                                >
                                    <User className="h-4 w-4" />
                                    {user ? "My Account" : "Sign In / Register"}
                                </Link>
                            </div>
                        </motion.aside>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
