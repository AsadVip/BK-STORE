import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
    server: {
        port: 5173,
        host: true,
    },
    build: {
        outDir: "dist",
        sourcemap: false,
        chunkSizeWarningLimit: 700,
        rollupOptions: {
            output: {
                manualChunks: {
                    "react-vendor": ["react", "react-dom", "react-router-dom"],
                    "query-state": ["@tanstack/react-query", "zustand"],
                    "motion-vendor": ["framer-motion"],
                    "supabase-vendor": ["@supabase/supabase-js"],
                    "ui-vendor": [
                        "@radix-ui/react-accordion",
                        "@radix-ui/react-dialog",
                        "@radix-ui/react-dropdown-menu",
                        "@radix-ui/react-label",
                        "@radix-ui/react-select",
                        "@radix-ui/react-tabs",
                        "@radix-ui/react-toast",
                        "lucide-react",
                    ],
                },
            },
        },
    },
});
