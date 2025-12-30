import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { HoldingsTable } from "@/components/holdings/holdings-table";
import { HoldingForm } from "@/components/holdings/holding-form";
import { KPICard } from "@/components/dashboard/kpi-card";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAppStore, convertCurrency } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";
import type { Holding, Settings, InsertHolding } from "@shared/schema";

interface HoldingsData {
  holdings: Holding[];
  settings: Settings;
  currentValues: Record<string, number>;
  livePrices: Record<string, { price: number; currency: string; timestamp: string }>;
}

export default function PrivateInvestments() {
  const [showAddHolding, setShowAddHolding] = useState(false);
  const { viewCurrency, fxRates } = useAppStore();
  const { toast } = useToast();

  const { data, isLoading } = useQuery<HoldingsData>({
    queryKey: ["/api/holdings"],
    refetchInterval: 60000,
  });

  const addHoldingMutation = useMutation({
    mutationFn: async (holding: InsertHolding) => {
      return apiRequest("POST", "/api/holdings", holding);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/holdings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      setShowAddHolding(false);
      toast({
        title: "Holding added",
        description: "Your investment has been added to the portfolio.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add holding",
        variant: "destructive",
      });
    },
  });

  const privateHoldings = data?.holdings?.filter(h => h.investmentGroup === "private") || [];
  
  let totalValue = 0;
  let totalInvested = 0;
  privateHoldings.forEach(h => {
    totalValue += data?.currentValues?.[h.id] || 0;
    totalInvested += h.investedAmount;
  });

  totalValue = convertCurrency(totalValue, "USD", viewCurrency, fxRates);
  totalInvested = convertCurrency(totalInvested, "USD", viewCurrency, fxRates);
  const totalPL = totalValue - totalInvested;
  const plPercent = totalInvested > 0 ? (totalPL / totalInvested) * 100 : 0;

  return (
    <div className="flex flex-col flex-1">
      <Header
        title="Private Investments"
        showTimeRange={false}
        onAddHolding={() => setShowAddHolding(true)}
      />

      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <KPICard
            label="Private Investment Value"
            value={totalValue}
            currency={viewCurrency}
            isMoney
            large
            isLoading={isLoading}
            testId="kpi-private-value"
          />
          <KPICard
            label="Total Invested"
            value={totalInvested}
            currency={viewCurrency}
            isMoney
            isLoading={isLoading}
          />
          <KPICard
            label="Total P/L"
            value={totalPL}
            change={plPercent}
            currency={viewCurrency}
            isMoney
            isLoading={isLoading}
          />
          <KPICard
            label="Private Holdings"
            value={privateHoldings.length}
            isLoading={isLoading}
          />
        </div>

        <div className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
          <p>
            Private investments use manually entered valuations. Update the current value
            in the holding details to reflect the latest valuation.
          </p>
        </div>

        <HoldingsTable
          holdings={data?.holdings || []}
          currentValues={data?.currentValues || {}}
          livePrices={{}}
          isLoading={isLoading}
          filterGroup="private"
        />
      </main>

      <HoldingForm
        open={showAddHolding}
        onOpenChange={setShowAddHolding}
        onSubmit={(data) => addHoldingMutation.mutate(data)}
        isSubmitting={addHoldingMutation.isPending}
      />
    </div>
  );
}
