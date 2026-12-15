import { Gift } from "lucide-react";
import { useSEO } from "@/lib/seo";
import { ComboDealsSection } from "@/components/storefront/combo-deals-section";

export default function ComboDealsPage() {
    useSEO({
        title: "Special Watch + Earbuds Combo Deals (Extra 25% OFF) | BK Store — BK Tajir",
        description:
            "Save an extra 25% OFF when you bundle any luxury wristwatch with wireless earbuds at BK Store (bktajir.com). Free Cash on Delivery nationwide.",
        canonicalPath: "/combo-deals",
    });

    return (
        <div className="container-bk py-8 sm:py-12 animate-page-fade space-y-8">
            <div className="space-y-2.5 text-center max-w-2xl mx-auto">
                <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-neon-cyan bg-neon-blue/15 border border-neon-cyan/35 px-3.5 py-1 rounded-full">
                    <Gift className="h-3.5 w-3.5" /> Limited Time Combo Offer
                </span>
                <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-black text-white">
                    Special <span className="text-neon-cyan">Combo Deals</span>
                </h1>
                <p className="text-xs sm:text-base text-text-secondary font-medium">
                    Bundle any Signature Watch + Wireless Earbuds and unlock an instant Extra 25% OFF at checkout with free Cash on Delivery across Pakistan.
                </p>
            </div>

            <ComboDealsSection />
        </div>
    );
}
