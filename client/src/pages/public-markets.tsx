import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { HoldingsTable } from "@/components/holdings/holdings-table";
import { HoldingForm } from "@/components/holdings/holding-form";
import { APIBanner } from "@/components/api-banner";
import { CompactMetrics } from "@/components/dashboard/compact-metrics";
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

export default function PublicMarkets() {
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

  const publicHoldings = data?.holdings?.filter(h => h.investmentGroup === "public") || [];
  
  let totalValue = 0;
  let totalInvested = 0;
  publicHoldings.forEach(h => {
    totalValue += data?.currentValues?.[h.id] || 0;
    totalInvested += h.investedAmount;
  });

  totalValue = convertCurrency(totalValue, "USD", viewCurrency, fxRates);
  totalInvested = convertCurrency(totalInvested, "USD", viewCurrency, fxRates);
  const totalPL = totalValue - totalInvested;
  const plPercent = totalInvested > 0 ? (totalPL / totalInvested) * 100 : 0;

  const livePricesForTable: Record<string, { price: number; timestamp: Date }> = {};
  if (data?.livePrices) {
    Object.entries(data.livePrices).forEach(([symbol, priceData]) => {
      livePricesForTable[symbol] = {
        price: priceData.price,
        timestamp: new Date(priceData.timestamp),
      };
    });
  }

  return (
    <div className="flex flex-col flex-1">
      <APIBanner hasApiKey={!!data?.settings?.stockApiKey} />
      <Header
        title="Public Markets"
        showTimeRange={false}
        onAddHolding={() => setShowAddHolding(true)}
      />

      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        <CompactMetrics
          totalValue={totalValue}
          totalInvested={totalInvested}
          totalPL={totalPL}
          plPercent={plPercent}
          irr={null}
          holdingsCount={publicHoldings.length}
          currency={viewCurrency}
          isLoading={isLoading}
        />

        <HoldingsTable
          holdings={data?.holdings || []}
          currentValues={data?.currentValues || {}}
          livePrices={livePricesForTable}
          isLoading={isLoading}
          filterGroup="public"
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
