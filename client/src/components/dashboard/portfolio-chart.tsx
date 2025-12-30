import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { useAppStore, convertCurrency } from "@/lib/store";
import type { PortfolioSnapshot, Currency } from "@shared/schema";

interface PortfolioChartProps {
  snapshots: PortfolioSnapshot[];
  isLoading?: boolean;
}

export function PortfolioChart({ snapshots, isLoading }: PortfolioChartProps) {
  const { viewCurrency, timeRange, fxRates } = useAppStore();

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

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Portfolio Value</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 md:h-96 w-full" />
        </CardContent>
      </Card>
    );
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-popover-border rounded-lg p-3 shadow-lg">
          <p className="text-sm text-muted-foreground mb-1">{label}</p>
          <p className="text-lg font-financial font-semibold">
            {formatCurrency(payload[0].value, viewCurrency)}
          </p>
          {payload[1] && (
            <p className="text-sm text-muted-foreground">
              Invested: {formatCurrency(payload[1].value, viewCurrency)}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Portfolio Value</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 md:h-96 chart-transition" data-testid="chart-portfolio">
          {filteredData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(value) => formatCurrency(value, viewCurrency, true)}
                  width={70}
                  orientation="right"
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="hsl(var(--chart-1))"
                  strokeWidth={2}
                  fill="url(#colorValue)"
                  animationDuration={300}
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
