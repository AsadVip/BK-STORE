import React from "react";

interface SimpleLoaderProps {
    label?: string;
    minHeight?: string;
}

export function SimpleLoader({ label = "Loading...", minHeight = "min-h-[60vh]" }: SimpleLoaderProps) {
    return (
        <div className={`w-full ${minHeight} flex flex-col items-center justify-center py-16 px-4`}>
            <div className="flex flex-col items-center justify-center gap-3">
                <div className="relative flex items-center justify-center">
                    <div className="w-11 h-11 rounded-full border-3 border-neon-blue/25 border-t-neon-cyan shadow-neon animate-spin" />
                </div>
                {label && (
                    <span className="text-xs text-text-secondary font-semibold tracking-wider uppercase">
                        {label}
                    </span>
                )}
            </div>
        </div>
    );
}
