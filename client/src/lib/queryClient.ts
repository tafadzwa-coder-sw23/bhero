import { QueryClient } from '@tanstack/react-query';

// API request function
export const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`/api${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
};

// Query client instance
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 10, // 10 minutes
      retry: (failureCount, error: any) => {
        if (error?.message?.includes('404')) return false;
        return failureCount < 3;
      },
      queryFn: async ({ queryKey }) => {
        const [endpoint] = queryKey;
        return apiRequest(endpoint as string);
      },
    },
    mutations: {
      retry: false,
    },
  },
});