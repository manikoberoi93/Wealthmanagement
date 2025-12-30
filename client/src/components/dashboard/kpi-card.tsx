import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatCurrency, formatPercent, getValueClass, formatCompactNumber, currencySymbols } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface KPICardProps {
  label: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  currency?: string;
  isLoading?: boolean;
  isMoney?: boolean;
  isPercent?: boolean;
  large?: boolean;
  testId?: string;
}

export function KPICard({
  label,
  value,
  change,
  changeLabel,
  currency = "USD",
  isLoading = false,
  isMoney = false,
  isPercent = false,
  large = false,
  testId,
}: KPICardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-4 w-24 mb-2" />
          <Skeleton className={cn("h-8 w-32", large && "h-10 w-40")} />
          <Skeleton className="h-4 w-20 mt-2" />
        </CardContent>
      </Card>
    );
  }

  const numValue = Number(value);
  const currencySymbol = currencySymbols[currency] || "$";
  
  const displayValue = isMoney
    ? `${numValue < 0 ? '-' : ''}${currencySymbol}${formatCompactNumber(Math.abs(numValue), 2)}`
    : isPercent
    ? formatPercent(numValue)
    : value;

  const TrendIcon = change && change > 0 ? TrendingUp : change && change < 0 ? TrendingDown : Minus;

  return (
    <Card>
      <CardContent className="p-6">
        <p className="text-sm text-muted-foreground mb-1">{label}</p>
        <p
          className={cn(
            "font-financial font-semibold",
            large ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl"
          )}
          data-testid={testId}
        >
          {displayValue}
        </p>
        {change !== undefined && (
          <div className={cn("flex items-center gap-1 mt-2 text-sm", getValueClass(change))}>
            <TrendIcon className="h-4 w-4" />
            <span className="font-financial">
              {formatPercent(change)}
              {changeLabel && <span className="text-muted-foreground ml-1">{changeLabel}</span>}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
