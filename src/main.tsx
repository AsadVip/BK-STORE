import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppProviders } from "@/app/providers";
import { AppRouter } from "@/app/router";
import { AppErrorBoundary, triggerSafeChunkReload } from "@/components/ui/error-boundary";
import "@/styles/globals.css";

// Automatically recover if Vite fails to preload a hashed chunk after a fresh deployment.
window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    triggerSafeChunkReload();
});

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <AppErrorBoundary>
            <AppProviders>
                <AppRouter />
            </AppProviders>
        </AppErrorBoundary>
    </StrictMode>,
);
