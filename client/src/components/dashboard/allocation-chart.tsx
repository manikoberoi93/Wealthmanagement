import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCompactNumber, currencySymbols, investmentGroupLabels } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import type { Holding } from "@shared/schema";

interface AllocationChartProps {
  holdings: Holding[];
  currentValues: Record<string, number>;
  isLoading?: boolean;
}

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
];

export function AllocationChart({ holdings, currentValues, isLoading }: AllocationChartProps) {
  const { viewCurrency } = useAppStore();

  const data = useMemo(() => {
    const groups: Record<string, number> = {
      public: 0,
      private: 0,
      others: 0,
    };

    holdings.forEach((holding) => {
      const value = currentValues[holding.id] || 0;
      groups[holding.investmentGroup] += value;
    });

    return Object.entries(groups)
      .filter(([_, value]) => value > 0)
      .map(([group, value]) => ({
        name: investmentGroupLabels[group] || group,
        value,
        group,
      }));
  }, [holdings, currentValues]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Allocation</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    );
  }

  const currencySymbol = currencySymbols[viewCurrency] || "$";
  
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const total = data.reduce((sum, d) => sum + d.value, 0);
      const percent = ((payload[0].value / total) * 100).toFixed(1);
      return (
        <div className="bg-popover/95 backdrop-blur-sm border border-popover-border rounded-xl p-4 shadow-xl">
          <p className="text-sm font-medium">{payload[0].payload.name}</p>
          <p className="text-2xl font-semibold tracking-tight">
            {currencySymbol}{formatCompactNumber(payload[0].value, 2)}
          </p>
          <p className="text-sm text-muted-foreground">{percent}% of portfolio</p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Allocation by Group</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-48" data-testid="chart-allocation">
          {data.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(value) => `${currencySymbol}${formatCompactNumber(value, 0)}`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  width={80}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {data.map((entry, index) => (
                    <Cell key={entry.group} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              <p>No holdings to display</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
