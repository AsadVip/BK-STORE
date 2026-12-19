import { useState } from "react";
import { Megaphone, X } from "lucide-react";
import { useFlashSaleSetting } from "@/features/admin/api";

export function FlashSaleBar() {
    const { data: flashSale } = useFlashSaleSetting();
    const [dismissed, setDismissed] = useState(false);

    if (dismissed) return null;
    if (flashSale && (!flashSale.is_active || (Number(flashSale.discount_percentage) || 0) <= 0)) {
        return null;
    }

    const discountPct = Number(flashSale?.discount_percentage) || 0;
    if (discountPct <= 0) return null;

    return (
        <aside
            role="region"
            aria-label="Promotional Announcement"
            className="relative z-50 w-full overflow-hidden bg-gradient-to-r from-[#020510] via-[#071839] to-[#020510] text-white border-b border-neon-sky/30 shadow-[0_2px_16px_rgba(0,210,255,0.16)] select-none"
        >
            {/* Subtle bottom neon filament */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-neon-cyan/70 to-transparent" />

            <div className="container-bk relative flex min-h-9 sm:min-h-10 items-center justify-center py-1.5 pr-9 sm:pr-10">
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-[11px] sm:text-xs md:text-[13px] font-semibold leading-tight">
                    <span className="inline-flex items-center gap-1.5 text-slate-100">
                        <Megaphone className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-neon-cyan shrink-0 -rotate-12 drop-shadow-[0_0_6px_rgba(0,210,255,0.8)]" />
                        <span>
                            New Year Mega Sale – Up to{" "}
                            <strong className="font-extrabold text-neon-cyan drop-shadow-[0_0_8px_rgba(0,210,255,0.5)]">
                                {discountPct}% OFF
                            </strong>
                        </span>
                    </span>

                    <span className="text-slate-500 font-normal">|</span>

                    <span className="font-extrabold text-neon-sky tracking-wide">
                        15 December – 10 Jan
                    </span>
                </div>

                <button
                    type="button"
                    onClick={() => setDismissed(true)}
                    aria-label="Dismiss announcement"
                    className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-slate-300/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                    <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
            </div>
        </aside>
    );
}
