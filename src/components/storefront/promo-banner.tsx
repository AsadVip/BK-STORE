import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Banner } from "@/features/catalog/api";

interface PromoBannerProps {
    banner: Banner;
    variant?: "default" | "compact";
    className?: string;
}

export function PromoBanner({ banner, variant = "default", className = "" }: PromoBannerProps) {
    const heightClass = variant === "compact" ? "min-h-[190px] sm:min-h-[220px]" : "min-h-[300px] sm:min-h-[340px]";
    const link = banner.link_url ?? "#";
    const isInternal = link.startsWith("/") || link === "#";

    const content = (
        <div className={`relative overflow-hidden rounded-2xl sm:rounded-3xl neon-card neon-card-hover ${heightClass} ${className}`}>
            {banner.image_url ? (
                <img
                    src={banner.image_url}
                    alt={banner.title}
                    className="absolute inset-0 h-full w-full object-cover"
                />
            ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#0A4BFF]/35 via-[#07142E] to-[#030816]" />
            )}
            <div className="absolute inset-0 bg-[#030816]/55" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#030816]/90 via-[#030816]/40 to-[#030816]/70" />
            <div className="container-bk relative flex h-full flex-col items-center justify-center text-center z-10 p-6">
                {banner.text_overlay && (
                    <h3 className="max-w-2xl font-display text-xl font-black text-white sm:text-3xl drop-shadow-[0_2px_12px_rgba(0,210,255,0.35)]">
                        {banner.text_overlay}
                    </h3>
                )}
                {banner.cta_label && (
                    <span className="mt-5 inline-flex items-center gap-2 rounded-full btn-chrome px-6 py-2.5 text-xs sm:text-sm font-black uppercase tracking-wider">
                        {banner.cta_label} <ArrowRight className="h-4 w-4" />
                    </span>
                )}
            </div>
        </div>
    );

    if (!banner.link_url) {
        return content;
    }

    return isInternal ? (
        <Link to={link}>{content}</Link>
    ) : (
        <a href={link} target="_blank" rel="noreferrer">
            {content}
        </a>
    );
}
