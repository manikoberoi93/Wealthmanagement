import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Plus, RefreshCw, Moon, Sun, Sparkles } from "lucide-react";
import { formatTime } from "@/lib/utils";
import type { Currency } from "@shared/schema";

const timeRanges = ["1D", "1W", "1M", "1Y", "5Y"] as const;
const currencies: Currency[] = ["USD", "INR", "AED", "EUR", "GBP"];

interface HeaderProps {
  title: string;
  showTimeRange?: boolean;
  onAddHolding?: () => void;
  onBulkUpload?: () => void;
}

export function Header({ title, showTimeRange = true, onAddHolding, onBulkUpload }: HeaderProps) {
  const { 
    viewCurrency, 
    setViewCurrency, 
    timeRange, 
    setTimeRange, 
    lastUpdated, 
    isRefreshing,
    theme,
    setTheme,
  } = useAppStore();

  return (
    <header className="sticky top-0 z-50 flex h-16 items-center justify-between gap-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 md:px-6">
      <div className="flex items-center gap-4">
        <SidebarTrigger data-testid="button-sidebar-toggle" />
        <h1 className="text-xl font-semibold md:text-2xl" data-testid="page-title">{title}</h1>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        {showTimeRange && (
          <div className="hidden md:flex items-center gap-1 rounded-lg bg-muted p-1">
            {timeRanges.map((range) => (
              <Button
                key={range}
                variant={timeRange === range ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setTimeRange(range)}
                className="px-3 text-xs"
                data-testid={`button-timerange-${range}`}
              >
                {range}
              </Button>
            ))}
          </div>
        )}

        <Select value={viewCurrency} onValueChange={(v) => setViewCurrency(v as Currency)}>
          <SelectTrigger className="w-20" data-testid="select-currency">
            <SelectValue placeholder="Currency" />
          </SelectTrigger>
          <SelectContent>
            {currencies.map((currency) => (
              <SelectItem key={currency} value={currency} data-testid={`option-currency-${currency}`}>
                {currency}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {lastUpdated && (
          <div className="hidden lg:flex items-center gap-2 text-xs text-muted-foreground">
            {isRefreshing ? (
              <RefreshCw className="h-3 w-3 animate-spin" />
            ) : (
              <div className="h-2 w-2 rounded-full bg-emerald-500 pulse-live" />
            )}
            <span data-testid="text-last-updated">Updated {formatTime(lastUpdated)}</span>
          </div>
        )}

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          data-testid="button-theme-toggle"
        >
          {theme === 'light' ? (
            <Moon className="h-4 w-4" />
          ) : (
            <Sun className="h-4 w-4" />
          )}
        </Button>

        {onBulkUpload && (
          <Button variant="outline" onClick={onBulkUpload} data-testid="button-smart-import">
            <Sparkles className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Smart Import</span>
          </Button>
        )}

        {onAddHolding && (
          <Button onClick={onAddHolding} data-testid="button-add-holding">
            <Plus className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Add Holding</span>
          </Button>
        )}
      </div>
    </header>
  );
}
