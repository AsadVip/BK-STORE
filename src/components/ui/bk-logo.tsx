import { cn } from "@/lib/utils";

interface BkLogoProps {
    variant?: "full" | "icon" | "compact";
    size?: "sm" | "md" | "lg" | "xl";
    centered?: boolean;
    className?: string;
}

/**
 * BK Store Metallic Chrome & Neon Sapphire Brand Logo Component.
 * Matches the bold metallic "BK STORE — Your Style, Our Store —" signature.
 */
export function BkLogo({ variant = "full", size = "md", centered = false, className }: BkLogoProps) {
    const textSizes = {
        sm: {
            bk: "text-xl sm:text-2xl",
            store: "text-base sm:text-lg",
            tagline: "text-[8px] sm:text-[9px]",
        },
        md: {
            bk: "text-2xl sm:text-3xl",
            store: "text-lg sm:text-2xl",
            tagline: "text-[9px] sm:text-[10px]",
        },
        lg: {
            bk: "text-3xl sm:text-4xl",
            store: "text-2xl sm:text-3xl",
            tagline: "text-[10px] sm:text-xs",
        },
        xl: {
            bk: "text-4xl sm:text-5xl",
            store: "text-3xl sm:text-4xl",
            tagline: "text-xs sm:text-sm",
        },
    }[size];

    if (variant === "icon") {
        return (
            <div
                className={cn(
                    "inline-flex items-center justify-center rounded-xl border border-neon-cyan/40 bg-[#07142E] px-2.5 py-1 shadow-neon select-none",
                    className,
                )}
            >
                <span className={cn("font-display font-black tracking-tighter text-chrome leading-none", textSizes.bk)}>
                    BK
                </span>
            </div>
        );
    }

    return (
        <div
            className={cn(
                "inline-flex flex-col select-none group",
                centered ? "items-center text-center" : "items-start",
                className,
            )}
        >
            <div className="flex items-baseline gap-1.5 leading-none">
                <span
                    className={cn(
                        "font-display font-black tracking-tight text-chrome drop-shadow-[0_2px_10px_rgba(56,189,248,0.35)] transition-transform duration-300 group-hover:scale-[1.02]",
                        textSizes.bk,
                    )}
                >
                    BK
                </span>
                <span
                    className={cn(
                        "font-display font-extrabold tracking-[0.12em] text-chrome",
                        textSizes.store,
                    )}
                >
                    STORE
                </span>
            </div>

            {variant === "full" && (
                <div className="mt-0.5 flex items-center gap-1.5 w-full justify-center">
                    <span className="h-[1px] w-3 sm:w-5 bg-gradient-to-r from-transparent to-neon-sky/70" />
                    <span
                        className={cn(
                            "font-sans font-semibold tracking-[0.08em] text-slate-300/90 whitespace-nowrap",
                            textSizes.tagline,
                        )}
                    >
                        Your Style, Our Store
                    </span>
                    <span className="h-[1px] w-3 sm:w-5 bg-gradient-to-l from-transparent to-neon-sky/70" />
                </div>
            )}
        </div>
    );
}
