import { useState } from "react";
import { Link } from "wouter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  cn, 
  formatCurrency, 
  formatPercent, 
  formatMultiple, 
  getValueClass,
  investmentTypeLabels,
  investmentGroupLabels,
} from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { ChevronRight, ArrowUpDown, Filter } from "lucide-react";
import type { Holding, InvestmentType, InvestmentGroup, Currency } from "@shared/schema";

interface HoldingsTableProps {
  holdings: Holding[];
  currentValues: Record<string, number>;
  livePrices: Record<string, { price: number; timestamp: Date }>;
  isLoading?: boolean;
  filterGroup?: InvestmentGroup;
}

export function HoldingsTable({
  holdings,
  currentValues,
  livePrices,
  isLoading = false,
  filterGroup,
}: HoldingsTableProps) {
  const { viewCurrency, fxRates } = useAppStore();
  const [typeFilter, setTypeFilter] = useState<InvestmentType | "all">("all");
  const [currencyFilter, setCurrencyFilter] = useState<Currency | "all">("all");
  const [sortBy, setSortBy] = useState<"value" | "pl" | "name">("value");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const filteredHoldings = holdings
    .filter((h) => {
      if (filterGroup && h.investmentGroup !== filterGroup) return false;
      if (typeFilter !== "all" && h.investmentType !== typeFilter) return false;
      if (currencyFilter !== "all" && h.nativeCurrency !== currencyFilter) return false;
      return true;
    })
    .sort((a, b) => {
      let aVal: number, bVal: number;
      switch (sortBy) {
        case "value":
          aVal = currentValues[a.id] || 0;
          bVal = currentValues[b.id] || 0;
          break;
        case "pl":
          aVal = (currentValues[a.id] || 0) - a.investedAmount;
          bVal = (currentValues[b.id] || 0) - b.investedAmount;
          break;
        case "name":
          return sortDir === "asc"
            ? a.name.localeCompare(b.name)
            : b.name.localeCompare(a.name);
        default:
          aVal = currentValues[a.id] || 0;
          bVal = currentValues[b.id] || 0;
      }
      return sortDir === "asc" ? aVal - bVal : bVal - aVal;
    });

  const toggleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortDir("desc");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="rounded-lg border">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4 border-b last:border-0">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-6 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as InvestmentType | "all")}>
          <SelectTrigger className="w-40" data-testid="filter-type">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.entries(investmentTypeLabels).map(([key, label]) => (
              <SelectItem key={key} value={key}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={currencyFilter} onValueChange={(v) => setCurrencyFilter(v as Currency | "all")}>
          <SelectTrigger className="w-28" data-testid="filter-currency">
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Currencies</SelectItem>
            <SelectItem value="USD">USD</SelectItem>
            <SelectItem value="INR">INR</SelectItem>
            <SelectItem value="AED">AED</SelectItem>
            <SelectItem value="EUR">EUR</SelectItem>
            <SelectItem value="GBP">GBP</SelectItem>
          </SelectContent>
        </Select>

        <span className="text-sm text-muted-foreground ml-auto">
          {filteredHoldings.length} holdings
        </span>
      </div>

      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[200px]">
                <Button
                  variant="ghost"
                  size="sm"
                  className="p-0 h-auto font-medium"
                  onClick={() => toggleSort("name")}
                >
                  Name
                  <ArrowUpDown className="ml-1 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Live Price</TableHead>
              <TableHead className="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  className="p-0 h-auto font-medium"
                  onClick={() => toggleSort("value")}
                >
                  Value
                  <ArrowUpDown className="ml-1 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead className="text-right">Invested</TableHead>
              <TableHead className="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  className="p-0 h-auto font-medium"
                  onClick={() => toggleSort("pl")}
                >
                  P/L
                  <ArrowUpDown className="ml-1 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead className="text-right">Multiple</TableHead>
              <TableHead className="w-8"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredHoldings.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-32 text-center text-muted-foreground">
                  No holdings found
                </TableCell>
              </TableRow>
            ) : (
              filteredHoldings.map((holding) => {
                const currentValue = currentValues[holding.id] || 0;
                const pl = currentValue - holding.investedAmount;
                const plPercent = holding.investedAmount > 0 
                  ? (pl / holding.investedAmount) * 100 
                  : 0;
                const multiple = holding.investedAmount > 0 
                  ? currentValue / holding.investedAmount 
                  : 1;
                const livePrice = livePrices[holding.symbol || ""];
                const isPublic = holding.investmentGroup === "public";

                return (
                  <TableRow 
                    key={holding.id} 
                    className="hover-elevate cursor-pointer"
                    data-testid={`row-holding-${holding.id}`}
                  >
                    <TableCell>
                      <Link href={`/holding/${holding.id}`}>
                        <div className="flex flex-col">
                          <span className="font-medium">{holding.name}</span>
                          {holding.symbol && (
                            <span className="text-xs text-muted-foreground font-financial">
                              {holding.symbol}
                              {holding.exchange && ` · ${holding.exchange}`}
                            </span>
                          )}
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {investmentTypeLabels[holding.investmentType] || holding.investmentType}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-financial">
                      {holding.quantity?.toLocaleString() ?? "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      {isPublic && livePrice ? (
                        <div className="flex items-center justify-end gap-1">
                          <span className="font-financial">
                            {formatCurrency(livePrice.price, holding.nativeCurrency)}
                          </span>
                          <span className="h-2 w-2 rounded-full bg-emerald-500 pulse-live" />
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-financial font-medium">
                      {formatCurrency(currentValue, viewCurrency)}
                    </TableCell>
                    <TableCell className="text-right font-financial text-muted-foreground">
                      {formatCurrency(holding.investedAmount, viewCurrency)}
                    </TableCell>
                    <TableCell className={cn("text-right font-financial", getValueClass(pl))}>
                      <div className="flex flex-col items-end">
                        <span>{formatCurrency(pl, viewCurrency)}</span>
                        <span className="text-xs">{formatPercent(plPercent)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-financial">
                      {formatMultiple(multiple)}
                    </TableCell>
                    <TableCell>
                      <Link href={`/holding/${holding.id}`}>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
