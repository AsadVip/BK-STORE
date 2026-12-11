import { Link, useLocation } from "react-router-dom";
import { Home, LayoutGrid, Tag, Heart, User } from "lucide-react";
import { useAuth } from "@/app/providers/AuthProvider";
import { useGuestWishlist } from "@/lib/cart/guest-wishlist";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
    const location = useLocation();
    const { user } = useAuth();
    const wishlistCount = useGuestWishlist((s) => s.productIds.length);

    const accountHref =
        user || (typeof window !== "undefined" && localStorage.getItem("bk_customer_email"))
            ? "/account"
            : "/login";

    const pathname = location.pathname;

    const tabs = [
        {
            label: "Home",
            to: "/",
            icon: Home,
            active: pathname === "/",
        },
        {
            label: "Categories",
            to: "/categories",
            icon: LayoutGrid,
            active: pathname.startsWith("/categories"),
        },
        {
            label: "Deals",
            to: "/shop",
            icon: Tag,
            active: pathname.startsWith("/shop") || pathname.startsWith("/product"),
        },
        {
            label: "Wishlist",
            to: "/wishlist",
            icon: Heart,
            active: pathname.startsWith("/wishlist"),
            badge: wishlistCount,
        },
        {
            label: "Account",
            to: accountHref,
            icon: User,
            active:
                pathname.startsWith("/account") ||
                pathname.startsWith("/login") ||
                pathname.startsWith("/register"),
        },
    ];

    return (
        <nav
            aria-label="Mobile Primary Navigation"
            className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-gradient-to-t from-[#02050E] via-[#040B1D]/98 to-[#071532]/96 backdrop-blur-xl border-t border-neon-sky/35 shadow-[0_-10px_30px_rgba(0,6,22,0.92)] safe-bottom select-none"
        >
            <div className="grid grid-cols-5 divide-x divide-neon-sky/15">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <Link
                            key={tab.label}
                            to={tab.to}
                            className={cn(
                                "relative flex flex-col items-center justify-center py-2.5 px-1 transition-all active:scale-95",
                                tab.active
                                    ? "text-neon-cyan bg-[radial-gradient(ellipse_at_top,rgba(0,210,255,0.22),transparent_72%)]"
                                    : "text-slate-300 hover:text-white",
                            )}
                        >
                            {/* Glowing top indicator bar on active tab */}
                            {tab.active && (
                                <span className="absolute top-0 inset-x-2.5 h-[3px] rounded-b-full bg-neon-cyan shadow-[0_2px_12px_#00D2FF]" />
                            )}

                            <div className="relative flex items-center justify-center">
                                <Icon
                                    className={cn(
                                        "h-5 w-5 transition-transform duration-200",
                                        tab.active &&
                                            "scale-110 text-neon-cyan drop-shadow-[0_0_8px_rgba(0,210,255,0.85)]",
                                    )}
                                    strokeWidth={tab.active ? 2.4 : 2}
                                />
                                {typeof tab.badge === "number" && tab.badge > 0 && (
                                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white shadow-sm">
                                        {tab.badge}
                                    </span>
                                )}
                            </div>

                            <span
                                className={cn(
                                    "mt-1 text-[10px] sm:text-[11px] leading-none tracking-wide truncate max-w-full",
                                    tab.active ? "font-extrabold text-neon-cyan" : "font-medium text-slate-300",
                                )}
                            >
                                {tab.label}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
