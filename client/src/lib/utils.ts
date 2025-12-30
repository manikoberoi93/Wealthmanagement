import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Format currency with proper symbol and locale
export function formatCurrency(
  value: number,
  currency: string = "USD",
  compact: boolean = false
): string {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: compact ? 0 : 2,
    maximumFractionDigits: compact ? 0 : 2,
    notation: compact && Math.abs(value) >= 10000 ? "compact" : "standard",
  });
  return formatter.format(value);
}

// Format percentage with sign
export function formatPercent(value: number, includeSign: boolean = true): string {
  const sign = includeSign && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

// Format number with sign
export function formatWithSign(value: number, decimals: number = 2): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(decimals)}`;
}

// Format multiple (e.g., 2.5x)
export function formatMultiple(value: number): string {
  return `${value.toFixed(2)}x`;
}

// Get value class for positive/negative coloring
export function getValueClass(value: number): string {
  if (value > 0) return "value-positive";
  if (value < 0) return "value-negative";
  return "value-neutral";
}

// Format relative time
export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

// Format time for last updated
export function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

// Investment type display names
export const investmentTypeLabels: Record<string, string> = {
  public_market: "Public Market",
  crypto: "Crypto",
  private_investment: "Private Investment",
  seed_venture: "Seed / Venture",
  bonds_fixed_income: "Bonds / Fixed Income",
  real_estate: "Real Estate",
  cash_mmf: "Cash / MMF",
};

// Investment group display names
export const investmentGroupLabels: Record<string, string> = {
  public: "Public",
  private: "Private",
  others: "Others",
};

// Get investment group from type
export function getInvestmentGroup(type: string): "public" | "private" | "others" {
  if (type === "public_market" || type === "crypto") return "public";
  if (type === "private_investment" || type === "seed_venture") return "private";
  return "others";
}

// Currency symbols
export const currencySymbols: Record<string, string> = {
  USD: "$",
  INR: "₹",
  AED: "د.إ",
  EUR: "€",
  GBP: "£",
};
