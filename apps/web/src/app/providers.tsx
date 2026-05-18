"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/use-auth";
import { CartProvider } from "@/hooks/use-cart";
import { NotificationProvider } from "@/components/ui/notifications/toast-system";
import { ModalProvider } from "@/components/ui/notifications/modal-system";
import { LoadingProvider } from "@/components/ui/notifications/loading-states";
import { ThemeProvider } from "@/hooks/use-theme";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30000, retry: 1 },
      mutations: { retry: 0 },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartProvider>
          <ThemeProvider>
          <NotificationProvider>
            <ModalProvider>
              <LoadingProvider>
                {children}
              </LoadingProvider>
            </ModalProvider>
          </NotificationProvider>
          </ThemeProvider>
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
