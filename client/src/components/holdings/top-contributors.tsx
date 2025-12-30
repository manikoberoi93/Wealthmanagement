import { useMemo } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatCompactNumber, currencySymbols, formatPercent, getValueClass } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { Holding } from "@shared/schema";

interface TopContributorsProps {
  holdings: Holding[];
  currentValues: Record<string, number>;
  isLoading?: boolean;
  mode: "pl" | "size";
}

export function TopContributors({
  holdings,
  currentValues,
  isLoading,
  mode,
}: TopContributorsProps) {
  const { viewCurrency } = useAppStore();

  const sortedHoldings = useMemo(() => {
    return [...holdings]
      .map((h) => ({
        ...h,
        currentValue: currentValues[h.id] || 0,
        pl: (currentValues[h.id] || 0) - h.investedAmount,
      }))
      .sort((a, b) => {
        if (mode === "pl") {
          return Math.abs(b.pl) - Math.abs(a.pl);
        }
        return b.currentValue - a.currentValue;
      })
      .slice(0, 5);
  }, [holdings, currentValues, mode]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Top {mode === "pl" ? "P/L" : "Positions"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">
          Top {mode === "pl" ? "P/L Contributors" : "Positions"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sortedHoldings.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No holdings to display
            </p>
          ) : (
            sortedHoldings.map((holding, index) => {
              const plPercent = holding.investedAmount > 0
                ? (holding.pl / holding.investedAmount) * 100
                : 0;

              return (
                <Link
                  key={holding.id}
                  href={`/holding/${holding.id}`}
                  className="flex items-center justify-between py-2 hover-elevate rounded-md px-2 -mx-2"
                  data-testid={`contributor-${holding.id}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground w-4">
                      {index + 1}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-medium text-sm">{holding.name}</span>
                      {holding.symbol && (
                        <span className="text-xs text-muted-foreground font-financial">
                          {holding.symbol}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {mode === "pl" ? (
                      <>
                        {holding.pl >= 0 ? (
                          <TrendingUp className="h-4 w-4 value-positive" />
                        ) : (
                          <TrendingDown className="h-4 w-4 value-negative" />
                        )}
                        <div className="flex flex-col items-end">
                          <span className={cn("font-semibold text-sm", getValueClass(holding.pl))}>
                            {holding.pl >= 0 ? '+' : ''}{currencySymbols[viewCurrency]}{formatCompactNumber(holding.pl, 1)}
                          </span>
                          <span className={cn("text-xs", getValueClass(plPercent))}>
                            {formatPercent(plPercent)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <span className="font-semibold text-sm">
                        {currencySymbols[viewCurrency]}{formatCompactNumber(holding.currentValue, 1)}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
