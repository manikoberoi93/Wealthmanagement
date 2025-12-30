import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatCompactNumber, currencySymbols } from "@/lib/utils";
import { useAppStore, convertCurrency } from "@/lib/store";
import type { PortfolioSnapshot, Currency } from "@shared/schema";

interface PortfolioChartProps {
  snapshots: PortfolioSnapshot[];
  isLoading?: boolean;
  totalValue?: number;
  totalPL?: number;
  plPercent?: number;
}

export function PortfolioChart({ snapshots, isLoading, totalValue = 0, totalPL = 0, plPercent = 0 }: PortfolioChartProps) {
  const { viewCurrency, timeRange, fxRates } = useAppStore();
  const isPositive = totalPL >= 0;
  const currencySymbol = currencySymbols[viewCurrency] || "$";

  const filteredData = useMemo(() => {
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
        value: convertCurrency(s.totalValue, s.currency as Currency, viewCurrency, fxRates),
        invested: convertCurrency(s.totalInvested, s.currency as Currency, viewCurrency, fxRates),
        timestamp: new Date(s.timestamp).getTime(),
      }))
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [snapshots, timeRange, viewCurrency, fxRates]);

  const baselineValue = filteredData.length > 0 ? filteredData[0].invested : 0;

  if (isLoading) {
    return (
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="p-6 pb-2">
            <Skeleton className="h-8 w-32 mb-2" />
            <Skeleton className="h-12 w-48" />
          </div>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const value = payload[0].value;
      const invested = payload[0].payload.invested;
      const pl = value - invested;
      const plPct = invested > 0 ? ((pl / invested) * 100) : 0;
      
      return (
        <div className="bg-popover/95 backdrop-blur-sm border border-popover-border rounded-xl p-4 shadow-xl">
          <p className="text-xs text-muted-foreground mb-1 font-medium">{label}</p>
          <p className="text-2xl font-semibold tracking-tight">
            {currencySymbol}{formatCompactNumber(value, 1)}
          </p>
          <p className={`text-sm font-medium mt-1 ${pl >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {pl >= 0 ? '+' : ''}{currencySymbol}{formatCompactNumber(pl, 1)} ({plPct >= 0 ? '+' : ''}{plPct.toFixed(1)}%)
          </p>
        </div>
      );
    }
    return null;
  };

  const chartColor = isPositive ? "#10b981" : "#ef4444";
  const gradientId = isPositive ? "colorValuePositive" : "colorValueNegative";

  return (
    <Card className="overflow-hidden border-0 shadow-none bg-transparent">
      <CardContent className="p-0">
        <div className="px-6 pt-6 pb-4">
          <p className="text-sm text-muted-foreground font-medium mb-1">Portfolio Value</p>
          <div className="flex items-baseline gap-3">
            <span className="text-4xl md:text-5xl font-semibold tracking-tight">
              {currencySymbol}{formatCompactNumber(totalValue, 1)}
            </span>
            <span className={`text-lg font-semibold ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
              {isPositive ? '+' : ''}{plPercent.toFixed(1)}%
            </span>
          </div>
          <p className={`text-sm mt-1 ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
            {isPositive ? '+' : ''}{currencySymbol}{formatCompactNumber(totalPL, 1)} all time
          </p>
        </div>
        
        <div className="h-64 md:h-80 chart-transition" data-testid="chart-portfolio">
          {filteredData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart 
                data={filteredData} 
                margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chartColor} stopOpacity={0.25} />
                    <stop offset="50%" stopColor={chartColor} stopOpacity={0.1} />
                    <stop offset="100%" stopColor={chartColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  interval="preserveStartEnd"
                  tickCount={5}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(value) => `${currencySymbol}${formatCompactNumber(value, 0)}`}
                  width={65}
                  orientation="right"
                  tickCount={4}
                  domain={['auto', 'auto']}
                />
                {baselineValue > 0 && (
                  <ReferenceLine 
                    y={baselineValue} 
                    stroke="hsl(var(--muted-foreground))" 
                    strokeDasharray="4 4" 
                    strokeOpacity={0.5}
                  />
                )}
                <Tooltip 
                  content={<CustomTooltip />} 
                  cursor={{ stroke: chartColor, strokeWidth: 1, strokeOpacity: 0.5 }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={chartColor}
                  strokeWidth={2}
                  fill={`url(#${gradientId})`}
                  animationDuration={500}
                  animationEasing="ease-out"
                  dot={false}
                  activeDot={{ r: 4, fill: chartColor, stroke: "white", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              <p>No data available for this time range</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
