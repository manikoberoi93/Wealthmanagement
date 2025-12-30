import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { KPICard } from "@/components/dashboard/kpi-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { HoldingForm } from "@/components/holdings/holding-form";
import { useAppStore, convertCurrency } from "@/lib/store";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  cn,
  formatCurrency,
  formatCompactNumber,
  formatPercent,
  formatMultiple,
  formatRelativeTime,
  getValueClass,
  investmentTypeLabels,
  currencySymbols,
} from "@/lib/utils";
import { ArrowLeft, Edit, Trash2, TrendingUp, PiggyBank } from "lucide-react";
import type { Holding, Cashflow, InsertHolding } from "@shared/schema";

interface HoldingDetailData {
  holding: Holding;
  currentValue: number;
  livePrice: { price: number; currency: string; timestamp: string } | null;
  cashflows: Cashflow[];
  irr: number | null;
  valueHistory: { date: string; value: number }[];
}

const timeRanges = ["1D", "1W", "1M", "1Y", "5Y"] as const;
type TimeRange = typeof timeRanges[number];

export default function HoldingDetail() {
  const [, params] = useRoute("/holding/:id");
  const [, setLocation] = useLocation();
  const { viewCurrency, fxRates } = useAppStore();
  const { toast } = useToast();
  const [showEditForm, setShowEditForm] = useState(false);
  const [chartTimeRange, setChartTimeRange] = useState<TimeRange>("1Y");

  const holdingId = params?.id;

  const { data, isLoading, error } = useQuery<HoldingDetailData>({
    queryKey: ["/api/holdings", holdingId],
    enabled: !!holdingId,
    refetchInterval: 60000,
  });

  const updateHoldingMutation = useMutation({
    mutationFn: async (holding: InsertHolding) => {
      return apiRequest("PATCH", `/api/holdings/${holdingId}`, holding);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/holdings", holdingId] });
      queryClient.invalidateQueries({ queryKey: ["/api/holdings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      setShowEditForm(false);
      toast({
        title: "Holding updated",
        description: "Your investment has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update holding",
        variant: "destructive",
      });
    },
  });

  const deleteHoldingMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/holdings/${holdingId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/holdings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      toast({
        title: "Holding deleted",
        description: "The investment has been removed from your portfolio.",
      });
      setLocation("/holdings");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete holding",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col flex-1">
        <Header title="Loading..." showTimeRange={false} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          <Skeleton className="h-96 w-full" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (error || !data?.holding) {
    return (
      <div className="flex flex-col flex-1">
        <Header title="Not Found" showTimeRange={false} />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">Holding not found</p>
            <Button onClick={() => setLocation("/holdings")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Holdings
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const { holding, currentValue, livePrice, cashflows, irr, valueHistory } = data;

  const convertedValue = convertCurrency(currentValue, "USD", viewCurrency, fxRates);
  const convertedInvested = convertCurrency(holding.investedAmount, holding.nativeCurrency, viewCurrency, fxRates);
  const pl = convertedValue - convertedInvested;
  const plPercent = convertedInvested > 0 ? (pl / convertedInvested) * 100 : 0;
  const multiple = convertedInvested > 0 ? convertedValue / convertedInvested : 1;
  const isPublic = holding.investmentGroup === "public";

  const filterHistoryByRange = (history: { date: string; value: number }[], range: TimeRange) => {
    const now = new Date();
    let cutoff = new Date();
    
    switch (range) {
      case "1D":
        cutoff.setDate(now.getDate() - 1);
        break;
      case "1W":
        cutoff.setDate(now.getDate() - 7);
        break;
      case "1M":
        cutoff.setMonth(now.getMonth() - 1);
        break;
      case "1Y":
        cutoff.setFullYear(now.getFullYear() - 1);
        break;
      case "5Y":
        cutoff.setFullYear(now.getFullYear() - 5);
        break;
    }
    
    return history.filter(point => new Date(point.date) >= cutoff);
  };

  const filteredHistory = filterHistoryByRange(valueHistory || [], chartTimeRange);
  
  const convertedValueHistory = filteredHistory.map((point) => ({
    ...point,
    currentValue: convertCurrency(point.value, "USD", viewCurrency, fxRates),
    investedValue: convertedInvested,
  }));

  const currencySymbol = currencySymbols[viewCurrency] || "$";

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-popover-border rounded-lg p-3 shadow-lg">
          <p className="text-sm text-muted-foreground mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2">
              <div 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-sm text-muted-foreground">{entry.name}:</span>
              <span className="text-sm font-semibold">
                {currencySymbol}{formatCompactNumber(entry.value, 1)}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col flex-1">
      <Header title={holding.name} showTimeRange={false} />

      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => setLocation("/holdings")} data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setShowEditForm(true)} data-testid="button-edit-holding">
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" data-testid="button-delete-holding">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Holding</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete "{holding.name}"? This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => deleteHoldingMutation.mutate()}
                    className="bg-destructive text-destructive-foreground"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-semibold">{holding.name}</h2>
          {holding.symbol && (
            <Badge variant="outline" className="font-financial">
              {holding.symbol}
            </Badge>
          )}
          <Badge variant="secondary">
            {investmentTypeLabels[holding.investmentType]}
          </Badge>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-lg">Value History</CardTitle>
            <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
              {timeRanges.map((range) => (
                <Button
                  key={range}
                  variant={chartTimeRange === range ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setChartTimeRange(range)}
                  className="px-3 text-xs"
                  data-testid={`button-chart-range-${range}`}
                >
                  {range}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6 mb-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "hsl(var(--chart-1))" }} />
                <span className="text-muted-foreground">Current Value</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "hsl(var(--chart-2))" }} />
                <span className="text-muted-foreground">Invested</span>
              </div>
            </div>
            <div className="h-64 md:h-80" data-testid="chart-holding-value">
              {convertedValueHistory && convertedValueHistory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={convertedValueHistory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCurrentValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorInvestedValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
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
                      tickFormatter={(value) => `${currencySymbol}${formatCompactNumber(value, 1)}`}
                      width={70}
                      orientation="right"
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="investedValue"
                      name="Invested"
                      stroke="hsl(var(--chart-2))"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      fill="url(#colorInvestedValue)"
                      animationDuration={300}
                    />
                    <Area
                      type="monotone"
                      dataKey="currentValue"
                      name="Current Value"
                      stroke="hsl(var(--chart-1))"
                      strokeWidth={2}
                      fill="url(#colorCurrentValue)"
                      animationDuration={300}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  <p>No historical data available yet</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {isPublic && livePrice && (
            <KPICard
              label="Live Price"
              value={livePrice.price}
              currency={holding.nativeCurrency}
              isMoney
              testId="kpi-live-price"
            />
          )}
          {holding.quantity && (
            <KPICard
              label="Quantity"
              value={holding.quantity.toLocaleString()}
              testId="kpi-quantity"
            />
          )}
          <KPICard
            label="Current Value"
            value={convertedValue}
            currency={viewCurrency}
            isMoney
            testId="kpi-current-value"
          />
          <KPICard
            label="Total Invested"
            value={convertedInvested}
            currency={viewCurrency}
            isMoney
            testId="kpi-invested"
          />
          <KPICard
            label="P/L"
            value={pl}
            change={plPercent}
            currency={viewCurrency}
            isMoney
            testId="kpi-pl"
          />
          <KPICard
            label="Multiple"
            value={formatMultiple(multiple)}
            testId="kpi-multiple"
          />
          {irr !== null && (
            <KPICard
              label="IRR"
              value={irr}
              isPercent
              testId="kpi-irr"
            />
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Cashflow Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cashflows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground">
                        No cashflows recorded
                      </TableCell>
                    </TableRow>
                  ) : (
                    cashflows.map((cf) => (
                      <TableRow key={cf.id}>
                        <TableCell className="font-financial text-sm">
                          {new Date(cf.date).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {cf.type}
                          </Badge>
                        </TableCell>
                        <TableCell className={cn("text-right font-financial", getValueClass(cf.amount))}>
                          {formatCurrency(cf.amount, holding.nativeCurrency)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                  <TableRow className="font-medium bg-muted/50">
                    <TableCell>Today</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">Current Value</Badge>
                    </TableCell>
                    <TableCell className="text-right font-financial value-positive">
                      {formatCurrency(convertedValue, viewCurrency)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {holding.notes ? (
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {holding.notes}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No notes for this holding
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Investment Date</dt>
                <dd className="font-medium">{new Date(holding.investDate).toLocaleDateString()}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Native Currency</dt>
                <dd className="font-medium">{holding.nativeCurrency}</dd>
              </div>
              {holding.exchange && (
                <div>
                  <dt className="text-muted-foreground">Exchange</dt>
                  <dd className="font-medium">{holding.exchange}</dd>
                </div>
              )}
              <div>
                <dt className="text-muted-foreground">Mode</dt>
                <dd className="font-medium">{holding.mode === "sip" ? "SIP" : "Lump Sum"}</dd>
              </div>
              {!isPublic && holding.manualValueUpdatedAt && (
                <div>
                  <dt className="text-muted-foreground">Valuation Updated</dt>
                  <dd className="font-medium">{formatRelativeTime(new Date(holding.manualValueUpdatedAt))}</dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>
      </main>

      <HoldingForm
        open={showEditForm}
        onOpenChange={setShowEditForm}
        onSubmit={(data) => updateHoldingMutation.mutate(data)}
        initialData={holding}
        isSubmitting={updateHoldingMutation.isPending}
      />
    </div>
  );
}
