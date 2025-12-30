import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Currency, Settings } from '@shared/schema';

interface AppState {
  viewCurrency: Currency;
  setViewCurrency: (currency: Currency) => void;
  timeRange: '1D' | '1W' | '1M' | '1Y' | '5Y';
  setTimeRange: (range: '1D' | '1W' | '1M' | '1Y' | '5Y') => void;
  lastUpdated: Date | null;
  setLastUpdated: (date: Date) => void;
  isRefreshing: boolean;
  setIsRefreshing: (refreshing: boolean) => void;
  fxRates: Record<string, number>;
  setFxRates: (rates: Record<string, number>) => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      viewCurrency: 'USD',
      setViewCurrency: (currency) => set({ viewCurrency: currency }),
      timeRange: '1M',
      setTimeRange: (range) => set({ timeRange: range }),
      lastUpdated: null,
      setLastUpdated: (date) => set({ lastUpdated: date }),
      isRefreshing: false,
      setIsRefreshing: (refreshing) => set({ isRefreshing: refreshing }),
      fxRates: {
        USD: 1,
        INR: 83.5,
        AED: 3.67,
        EUR: 0.92,
        GBP: 0.79,
      },
      setFxRates: (rates) => set({ fxRates: rates }),
      theme: 'light',
      setTheme: (theme) => {
        if (theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        set({ theme });
      },
    }),
    {
      name: 'portfolio-app-storage',
      partialize: (state) => ({ 
        viewCurrency: state.viewCurrency, 
        timeRange: state.timeRange,
        theme: state.theme,
      }),
    }
  )
);

// Initialize theme on load
if (typeof window !== 'undefined') {
  const stored = localStorage.getItem('portfolio-app-storage');
  if (stored) {
    const parsed = JSON.parse(stored);
    if (parsed.state?.theme === 'dark') {
      document.documentElement.classList.add('dark');
    }
  }
}

// Convert value between currencies
export function convertCurrency(
  value: number,
  fromCurrency: Currency,
  toCurrency: Currency,
  fxRates: Record<string, number>
): number {
  if (fromCurrency === toCurrency) return value;
  
  // Convert to USD first, then to target currency
  const valueInUSD = value / (fxRates[fromCurrency] || 1);
  return valueInUSD * (fxRates[toCurrency] || 1);
}
