import React, { Component, lazy, type ComponentType, type LazyExoticComponent, type ReactNode } from "react";
import { useRouteError } from "react-router-dom";
import { RefreshCw, Home, AlertTriangle } from "lucide-react";

const CHUNK_RELOAD_KEY = "bk_chunk_reload_at";

function isChunkLoadError(error: unknown): boolean {
    const msg = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? "");
    return (
        msg.includes("Failed to fetch dynamically imported module") ||
        msg.includes("Importing a module script failed") ||
        msg.includes("Loading chunk") ||
        msg.includes("ChunkLoadError") ||
        msg.includes("error loading dynamically imported module")
    );
}

/**
 * Safely reload the page once (cooldown 15s) when a stale deployment chunk is encountered.
 * Returns true if a reload was triggered.
 */
export function triggerSafeChunkReload(): boolean {
    if (typeof window === "undefined") return false;
    try {
        const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || "0");
        const now = Date.now();
        if (now - last > 15_000) {
            sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
            window.location.reload();
            return true;
        }
    } catch {
        // Ignore sessionStorage restrictions
    }
    return false;
}

/**
 * Wraps React.lazy with automatic transient retries and single-shot stale-deploy recovery.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
    importer: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
    return lazy(async () => {
        const delays = [0, 450, 1100];
        let lastError: unknown;

        for (let attempt = 0; attempt < delays.length; attempt++) {
            if (delays[attempt] > 0) {
                await new Promise((res) => setTimeout(res, delays[attempt]));
            }
            try {
                return await importer();
            } catch (err) {
                lastError = err;
            }
        }

        if (isChunkLoadError(lastError)) {
            triggerSafeChunkReload();
            // Keep Suspense spinning briefly while reload happens
            await new Promise((res) => setTimeout(res, 2500));
        }

        throw lastError;
    });
}

function RecoveryScreen({ onRetry }: { onRetry: () => void }) {
    return (
        <div className="min-h-[75vh] w-full flex items-center justify-center px-4 py-16 bg-bg-primary text-white">
            <div className="w-full max-w-md rounded-3xl neon-card p-7 sm:p-9 text-center space-y-5">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-neon-blue/20 border border-neon-cyan/40 text-neon-cyan shadow-neon">
                    <AlertTriangle className="h-8 w-8" />
                </div>
                <div className="space-y-2">
                    <h1 className="font-display text-2xl font-black text-white">
                        Quick Page Refresh Needed
                    </h1>
                    <p className="text-sm text-text-secondary leading-relaxed">
                        We updated BK Store or your connection hiccuped. Tap below to load the latest version cleanly.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onRetry}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-full btn-chrome h-11 px-5 font-display text-xs font-black uppercase tracking-wider"
                    >
                        <RefreshCw className="h-4 w-4" /> Refresh Page
                    </button>
                    <a
                        href="/"
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-full btn-electric h-11 px-5 font-display text-xs font-extrabold uppercase tracking-wider"
                    >
                        <Home className="h-4 w-4" /> Go Home
                    </a>
                </div>
            </div>
        </div>
    );
}

/**
 * React Router `errorElement` that automatically recovers from stale chunk errors
 * and renders a clean branded recovery screen instead of a raw stack trace.
 */
export function RouteErrorFallback() {
    const error = useRouteError();

    if (isChunkLoadError(error)) {
        triggerSafeChunkReload();
    }

    return (
        <RecoveryScreen
            onRetry={() => {
                window.location.reload();
            }}
        />
    );
}

interface BoundaryProps {
    children: ReactNode;
}

interface BoundaryState {
    hasError: boolean;
}

/** Top-level React ErrorBoundary guarding the entire application tree. */
export class AppErrorBoundary extends Component<BoundaryProps, BoundaryState> {
    state: BoundaryState = { hasError: false };

    static getDerivedStateFromError(): BoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error) {
        if (isChunkLoadError(error)) {
            triggerSafeChunkReload();
        }
    }

    render() {
        if (this.state.hasError) {
            return (
                <RecoveryScreen
                    onRetry={() => {
                        this.setState({ hasError: false });
                        window.location.reload();
                    }}
                />
            );
        }
        return this.props.children;
    }
}
