/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: ["./index.html", "./src/**/*.{ts,tsx}"],
    theme: {
        container: {
            center: true,
            padding: {
                DEFAULT: "1rem",
                sm: "1.5rem",
                lg: "2.5rem",
                xl: "4rem",
            },
            screens: {
                "2xl": "1440px",
            },
        },
        extend: {
            colors: {
                // BK Store — Cosmic Midnight Electric Blue, Cyan & Metallic Chrome Palette
                bg: {
                    primary: "#030816",
                    secondary: "#071126",
                    light: "#0C1B38",
                    surface: "#050D1F",
                },
                neon: {
                    cyan: "#00D2FF",
                    sky: "#38BDF8",
                    blue: "#1475FF",
                    royal: "#0A4BFF",
                    gold: "#FBBF24",
                },
                pak: {
                    green: "#0A4BFF",
                    emerald: "#1475FF",
                    gold: "#00D2FF",
                    "gold-hover": "#38BDF8",
                },
                btn: {
                    primary: "#1475FF",
                    "primary-hover": "#00A6FF",
                },
                text: {
                    primary: "#F8FAFC",
                    secondary: "#94A9C9",
                    dark: "#030816",
                    muted: "#647D9E",
                    pak: "#38BDF8",
                },
                state: {
                    success: "#10B981",
                    danger: "#EF4444",
                    warning: "#F59E0B",
                },
                // shadcn/ui semantic tokens
                border: "hsl(var(--border))",
                input: "hsl(var(--input))",
                ring: "hsl(var(--ring))",
                background: "hsl(var(--background))",
                foreground: "hsl(var(--foreground))",
                primary: {
                    DEFAULT: "hsl(var(--primary))",
                    foreground: "hsl(var(--primary-foreground))",
                },
                secondary: {
                    DEFAULT: "hsl(var(--secondary))",
                    foreground: "hsl(var(--secondary-foreground))",
                },
                destructive: {
                    DEFAULT: "hsl(var(--destructive))",
                    foreground: "hsl(var(--destructive-foreground))",
                },
                muted: {
                    DEFAULT: "hsl(var(--muted))",
                    foreground: "hsl(var(--muted-foreground))",
                },
                accent: {
                    DEFAULT: "hsl(var(--accent))",
                    foreground: "hsl(var(--accent-foreground))",
                },
                popover: {
                    DEFAULT: "hsl(var(--popover))",
                    foreground: "hsl(var(--popover-foreground))",
                },
                card: {
                    DEFAULT: "hsl(var(--card))",
                    foreground: "hsl(var(--card-foreground))",
                },
            },
            fontFamily: {
                display: ["Montserrat", "Plus Jakarta Sans", "Poppins", "system-ui", "sans-serif"],
                serif: ["Montserrat", "Plus Jakarta Sans", "Poppins", "system-ui", "sans-serif"],
                sans: ["Plus Jakarta Sans", "Poppins", "system-ui", "sans-serif"],
                orbitron: ["Orbitron", "Montserrat", "monospace"],
            },
            fontSize: {
                "display-1": ["3rem", { lineHeight: "3.5rem", fontWeight: "800" }],
                "display-2": ["2.25rem", { lineHeight: "2.75rem", fontWeight: "800" }],
                "display-3": ["1.75rem", { lineHeight: "2.25rem", fontWeight: "700" }],
                "display-4": ["1.375rem", { lineHeight: "1.875rem", fontWeight: "700" }],
                "body-lg": ["1.125rem", { lineHeight: "1.75rem" }],
                caption: ["0.75rem", { lineHeight: "1rem", letterSpacing: "0.04em" }],
            },
            borderRadius: {
                xl: "0.75rem",
                "2xl": "1rem",
                "3xl": "1.5rem",
            },
            boxShadow: {
                soft: "0 4px 24px -2px rgba(0, 12, 36, 0.6)",
                "soft-lg": "0 12px 40px -4px rgba(0, 18, 56, 0.75)",
                neon: "0 0 18px rgba(0, 210, 255, 0.28), inset 0 0 12px rgba(20, 117, 255, 0.14)",
                "neon-strong": "0 0 28px rgba(0, 210, 255, 0.45), 0 0 60px rgba(20, 117, 255, 0.25)",
                chrome: "0 6px 24px rgba(0, 210, 255, 0.35), inset 0 2px 2px rgba(255, 255, 255, 0.9), inset 0 -3px 6px rgba(100, 116, 139, 0.5)",
            },
            keyframes: {
                "accordion-down": {
                    from: { height: "0" },
                    to: { height: "var(--radix-accordion-content-height)" },
                },
                "accordion-up": {
                    from: { height: "var(--radix-accordion-content-height)" },
                    to: { height: "0" },
                },
                shimmer: {
                    "100%": { transform: "translateX(100%)" },
                },
                "fade-in": {
                    from: { opacity: "0" },
                    to: { opacity: "1" },
                },
                "slide-up": {
                    from: { opacity: "0", transform: "translateY(8px)" },
                    to: { opacity: "1", transform: "translateY(0)" },
                },
                "slide-down": {
                    from: { opacity: "0", transform: "translateY(-12px)" },
                    to: { opacity: "1", transform: "translateY(0)" },
                },
                marquee: {
                    "0%": { transform: "translateX(0%)" },
                    "100%": { transform: "translateX(-50%)" },
                },
                "pulse-glow": {
                    "0%, 100%": { opacity: "0.75", filter: " brightness(1)" },
                    "50%": { opacity: "1", filter: "brightness(1.25)" },
                },
            },
            animation: {
                "accordion-down": "accordion-down 0.2s ease-out",
                "accordion-up": "accordion-up 0.2s ease-out",
                shimmer: "shimmer 1.5s infinite",
                "fade-in": "fade-in 0.2s ease-out",
                "slide-up": "slide-up 0.25s ease-out",
                "slide-down": "slide-down 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
                marquee: "marquee 25s linear infinite",
                "pulse-glow": "pulse-glow 3s ease-in-out infinite",
            },
        },
    },
    plugins: [require("tailwindcss-animate")],
};
