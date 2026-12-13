import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const META_PIXEL_ID = "4588120094838819";

declare global {
    interface Window {
        fbq?: (...args: unknown[]) => void;
    }
}

// Initialized with the initial document URL because index.html already fires the first PageView.
let lastTrackedPath: string | null =
    typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : null;

/**
 * Tracks Meta Pixel `PageView` events on React Router SPA navigations
 * without duplicating the initial PageView fired by index.html (and safe under StrictMode).
 */
export function useMetaPixelPageView() {
    const location = useLocation();

    useEffect(() => {
        const currentPath = `${location.pathname}${location.search}`;
        if (lastTrackedPath === currentPath) {
            return;
        }
        lastTrackedPath = currentPath;

        if (typeof window !== "undefined" && typeof window.fbq === "function") {
            window.fbq("track", "PageView");
        }
    }, [location.pathname, location.search]);
}
