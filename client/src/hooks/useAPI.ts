import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import type { Symbol, TradingSignal, Trade, MarketAnalysis, PriceHistory } from '@shared/schema';

// Custom hooks for API operations
export const useSymbols = () => {
  return useQuery({
    queryKey: ['/symbols'],
    queryFn: () => apiRequest('/symbols'),
  });
};

export const useDerivSymbols = () => {
  return useQuery({
    queryKey: ['/symbols/deriv'],
    queryFn: () => apiRequest('/symbols/deriv'),
    retry: 1,
    staleTime: 1000 * 60 * 10, // 10 minutes for external API
  });
};

export const useTradingSignals = (limit?: number) => {
  return useQuery({
    queryKey: ['/signals', { limit }],
    queryFn: () => apiRequest(`/signals${limit ? `?limit=${limit}` : ''}`),
  });
};

export const useActiveSignals = () => {
  return useQuery({
    queryKey: ['/signals/active'],
    queryFn: () => apiRequest('/signals/active'),
    refetchInterval: 5000, // Refresh every 5 seconds
  });
};

export const useSignalsBySymbol = (symbol: string) => {
  return useQuery({
    queryKey: ['/signals/symbol', symbol],
    queryFn: () => apiRequest(`/signals/symbol/${symbol}`),
    enabled: !!symbol,
  });
};

export const useTrades = (limit?: number) => {
  return useQuery({
    queryKey: ['/trades', { limit }],
    queryFn: () => apiRequest(`/trades${limit ? `?limit=${limit}` : ''}`),
  });
};

export const useActiveTrades = () => {
  return useQuery({
    queryKey: ['/trades/active'],
    queryFn: () => apiRequest('/trades/active'),
    refetchInterval: 3000, // Refresh every 3 seconds
  });
};

export const useMarketAnalysis = (symbol: string) => {
  return useQuery({
    queryKey: ['/analysis', symbol],
    queryFn: () => apiRequest(`/analysis/${symbol}`),
    enabled: !!symbol,
  });
};

export const usePriceHistory = (symbol: string, limit?: number) => {
  return useQuery({
    queryKey: ['/prices', symbol, { limit }],
    queryFn: () => apiRequest(`/prices/${symbol}${limit ? `?limit=${limit}` : ''}`),
    enabled: !!symbol,
  });
};

export const useLatestPrice = (symbol: string) => {
  return useQuery({
    queryKey: ['/prices', symbol, 'latest'],
    queryFn: () => apiRequest(`/prices/${symbol}/latest`),
    enabled: !!symbol,
    refetchInterval: 1000, // Refresh every second for real-time price
  });
};

// Mutation hooks
export const useCreateSignal = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (signalData: any) => apiRequest('/signals', {
      method: 'POST',
      body: JSON.stringify(signalData),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/signals'] });
      queryClient.invalidateQueries({ queryKey: ['/signals/active'] });
    },
  });
};

export const useGenerateSignal = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: { symbol: string; strategy: string; timeframe: string }) => 
      apiRequest('/signals/generate', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/signals'] });
      queryClient.invalidateQueries({ queryKey: ['/signals/active'] });
    },
  });
};

export const useCreateTrade = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (tradeData: any) => apiRequest('/trades', {
      method: 'POST',
      body: JSON.stringify(tradeData),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/trades'] });
      queryClient.invalidateQueries({ queryKey: ['/trades/active'] });
    },
  });
};

export const useCloseTrade = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, exitPrice, profitLoss }: { id: number; exitPrice: number; profitLoss: number }) => 
      apiRequest(`/trades/${id}/close`, {
        method: 'POST',
        body: JSON.stringify({ exitPrice, profitLoss }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/trades'] });
      queryClient.invalidateQueries({ queryKey: ['/trades/active'] });
    },
  });
};

export const useAddPriceHistory = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (priceData: any) => apiRequest('/prices', {
      method: 'POST',
      body: JSON.stringify(priceData),
    }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/prices', variables.symbol] });
    },
  });
};