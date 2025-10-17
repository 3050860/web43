"use client";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';

export function QueryProvider({ children }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000, // Data remains fresh for 5 minutes
        cacheTime: 10 * 60 * 1000, // Cache persists for 10 minutes
        refetchOnWindowFocus: false, // Disable refetch on window focus
        refetchOnMount: false, // Don't refetch on component mount if data is cached
        refetchOnReconnect: false, // Don't refetch on reconnection if data is cached
        retry: 1, // Only retry failed requests once
      },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === 'development' && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}