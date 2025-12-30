import { Skeleton } from "@/components/ui/skeleton";
import { formatCompactNumber, currencySymbols, formatPercent } from "@/lib/utils";
import { TrendingUp, TrendingDown, Wallet, PiggyBank, Target, BarChart3 } from "lucide-react";

interface CompactMetricsProps {
  totalValue: number;
  totalInvested: number;
  totalPL: number;
  plPercent: number;
  irr: number | null;
  holdingsCount: number;
  currency: string;
  isLoading?: boolean;
}

export function CompactMetrics({
  totalValue,
  totalInvested,
  totalPL,
  plPercent,
  irr,
  holdingsCount,
  currency,
  isLoading,
}: CompactMetricsProps) {
  const currencySymbol = currencySymbols[currency] || "$";
  const isPositive = totalPL >= 0;

  if (isLoading) {
    return (
      <div className="flex flex-wrap gap-4 md:gap-6">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-32" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4 md:gap-8 py-2">
      <div className="flex items-center gap-2" data-testid="metric-invested">
        <PiggyBank className="h-4 w-4 text-muted-foreground" />
        <div>
          <p className="text-xs text-muted-foreground">Invested</p>
          <p className="text-lg font-semibold tracking-tight">
            {currencySymbol}{formatCompactNumber(totalInvested, 1)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2" data-testid="metric-current">
        <Wallet className="h-4 w-4 text-muted-foreground" />
        <div>
          <p className="text-xs text-muted-foreground">Current Value</p>
          <p className="text-lg font-semibold tracking-tight">
            {currencySymbol}{formatCompactNumber(totalValue, 1)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2" data-testid="metric-pl">
        {isPositive ? (
          <TrendingUp className="h-4 w-4 text-emerald-500" />
        ) : (
          <TrendingDown className="h-4 w-4 text-red-500" />
        )}
        <div>
          <p className="text-xs text-muted-foreground">Total P/L</p>
          <p className={`text-lg font-semibold tracking-tight ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
            {isPositive ? '+' : ''}{currencySymbol}{formatCompactNumber(totalPL, 1)}
            <span className="text-sm ml-1">({formatPercent(plPercent)})</span>
          </p>
        </div>
      </div>

      {irr !== null && (
        <div className="flex items-center gap-2" data-testid="metric-irr">
          <Target className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-xs text-muted-foreground">IRR</p>
            <p className={`text-lg font-semibold tracking-tight ${irr >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
              {formatPercent(irr)}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2" data-testid="metric-holdings">
        <BarChart3 className="h-4 w-4 text-muted-foreground" />
        <div>
          <p className="text-xs text-muted-foreground">Holdings</p>
          <p className="text-lg font-semibold tracking-tight">{holdingsCount}</p>
        </div>
      </div>
    </div>
  );
}
