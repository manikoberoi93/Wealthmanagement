import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCompactNumber, currencySymbols } from "@/lib/utils";
import { useAppStore, convertCurrency } from "@/lib/store";
import type { PortfolioSnapshot, Currency } from "@shared/schema";

interface WealthGrowthChartProps {
  snapshots: PortfolioSnapshot[];
  isLoading?: boolean;
}

export function WealthGrowthChart({ snapshots, isLoading }: WealthGrowthChartProps) {
  const { viewCurrency, timeRange, fxRates } = useAppStore();
  const currencySymbol = currencySymbols[viewCurrency] || "$";

  const chartData = useMemo(() => {
    if (!snapshots.length) return [];

    const now = new Date();
    let cutoff: Date;

    switch (timeRange) {
      case "1D":
        cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case "1W":
        cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "1M":
        cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "1Y":
        cutoff = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      case "5Y":
        cutoff = new Date(now.getTime() - 5 * 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    return snapshots
      .filter((s) => new Date(s.timestamp) >= cutoff)
      .map((s) => ({
        date: new Date(s.timestamp).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        invested: convertCurrency(s.totalInvested, s.currency as Currency, viewCurrency, fxRates),
        value: convertCurrency(s.totalValue, s.currency as Currency, viewCurrency, fxRates),
        timestamp: new Date(s.timestamp).getTime(),
      }))
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [snapshots, timeRange, viewCurrency, fxRates]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    );
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length >= 2) {
      const invested = payload.find((p: any) => p.dataKey === "invested")?.value || 0;
      const value = payload.find((p: any) => p.dataKey === "value")?.value || 0;
      const gain = value - invested;
      const gainPct = invested > 0 ? ((gain / invested) * 100) : 0;
      
      return (
        <div className="bg-popover/95 backdrop-blur-sm border border-popover-border rounded-xl p-3 shadow-xl">
          <p className="text-xs text-muted-foreground mb-2 font-medium">{label}</p>
          <div className="space-y-1">
            <div className="flex justify-between gap-4">
              <span className="text-xs text-muted-foreground">Invested</span>
              <span className="text-sm font-semibold">{currencySymbol}{formatCompactNumber(invested, 1)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-xs text-muted-foreground">Current</span>
              <span className="text-sm font-semibold">{currencySymbol}{formatCompactNumber(value, 1)}</span>
            </div>
            <div className="flex justify-between gap-4 pt-1 border-t border-border">
              <span className="text-xs text-muted-foreground">Gain</span>
              <span className={`text-sm font-semibold ${gain >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                {gain >= 0 ? '+' : ''}{currencySymbol}{formatCompactNumber(gain, 1)} ({gainPct.toFixed(1)}%)
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-sm font-medium text-muted-foreground mb-3">Invested vs Current Value</p>
        <div className="h-40" data-testid="chart-wealth-growth">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart 
                data={chartData} 
                margin={{ top: 5, right: 5, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorInvested" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6b7280" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#6b7280" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  interval="preserveStartEnd"
                  tickCount={4}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(value) => `${currencySymbol}${formatCompactNumber(value, 0)}`}
                  width={50}
                  orientation="right"
                  tickCount={3}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="invested"
                  stroke="#6b7280"
                  strokeWidth={1.5}
                  fill="url(#colorInvested)"
                  animationDuration={500}
                  dot={false}
                  name="Invested"
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#colorValue)"
                  animationDuration={500}
                  dot={false}
                  name="Current Value"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
              No data available
            </div>
          )}
        </div>
        <div className="flex justify-center gap-6 mt-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gray-500" />
            <span className="text-xs text-muted-foreground">Invested</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-xs text-muted-foreground">Current Value</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
