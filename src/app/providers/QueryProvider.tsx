import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

export function QueryProvider({ children }: { children: ReactNode }) {
    const [client] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 2 * 60 * 1000, // Cache reads for 2 min to absorb live ad traffic spikes
                        gcTime: 15 * 60 * 1000,
                        refetchOnWindowFocus: false,
                        retry: 2,
                        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 6000),
                    },
                },
            }),
    );
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
