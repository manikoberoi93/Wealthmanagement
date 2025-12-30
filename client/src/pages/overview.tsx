import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { KPICard } from "@/components/dashboard/kpi-card";
import { PortfolioChart } from "@/components/dashboard/portfolio-chart";
import { AllocationChart } from "@/components/dashboard/allocation-chart";
import { TopContributors } from "@/components/holdings/top-contributors";
import { HoldingForm } from "@/components/holdings/holding-form";
import { APIBanner } from "@/components/api-banner";
import { useAppStore, convertCurrency } from "@/lib/store";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Holding, PortfolioSnapshot, Settings, InsertHolding } from "@shared/schema";

interface PortfolioData {
  holdings: Holding[];
  snapshots: PortfolioSnapshot[];
  settings: Settings;
  currentValues: Record<string, number>;
  livePrices: Record<string, { price: number; currency: string; timestamp: string }>;
  totalValue: number;
  totalInvested: number;
  totalPL: number;
  plPercent: number;
  portfolioIRR: number | null;
}

export default function Overview() {
  const [showAddHolding, setShowAddHolding] = useState(false);
  const { viewCurrency, fxRates, setLastUpdated } = useAppStore();
  const { toast } = useToast();

  const { data, isLoading, error } = useQuery<PortfolioData>({
    queryKey: ["/api/portfolio"],
    refetchInterval: 60000,
  });

  const addHoldingMutation = useMutation({
    mutationFn: async (holding: InsertHolding) => {
      return apiRequest("POST", "/api/holdings", holding);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      queryClient.invalidateQueries({ queryKey: ["/api/holdings"] });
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

  useEffect(() => {
    if (data?.livePrices) {
      const timestamps = Object.values(data.livePrices).map(p => new Date(p.timestamp));
      if (timestamps.length > 0) {
        const latest = new Date(Math.max(...timestamps.map(t => t.getTime())));
        setLastUpdated(latest);
      }
    }
  }, [data?.livePrices, setLastUpdated]);

  const totalValue = data?.totalValue 
    ? convertCurrency(data.totalValue, "USD", viewCurrency, fxRates)
    : 0;
  const totalInvested = data?.totalInvested
    ? convertCurrency(data.totalInvested, "USD", viewCurrency, fxRates)
    : 0;
  const totalPL = totalValue - totalInvested;
  const plPercent = totalInvested > 0 ? (totalPL / totalInvested) * 100 : 0;

  const convertedValues: Record<string, number> = {};
  if (data?.currentValues) {
    Object.entries(data.currentValues).forEach(([id, value]) => {
      convertedValues[id] = convertCurrency(value, "USD", viewCurrency, fxRates);
    });
  }

  return (
    <div className="flex flex-col flex-1">
      <APIBanner hasApiKey={!!data?.settings?.stockApiKey} />
      <Header
        title="Overview"
        onAddHolding={() => setShowAddHolding(true)}
      />

      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <KPICard
            label="Total Portfolio Value"
            value={totalValue}
            currency={viewCurrency}
            isMoney
            large
            isLoading={isLoading}
            testId="kpi-total-value"
          />
          <KPICard
            label="Total Invested"
            value={totalInvested}
            currency={viewCurrency}
            isMoney
            isLoading={isLoading}
            testId="kpi-total-invested"
          />
          <KPICard
            label="Total P/L"
            value={totalPL}
            change={plPercent}
            currency={viewCurrency}
            isMoney
            isLoading={isLoading}
            testId="kpi-total-pl"
          />
          <KPICard
            label="Portfolio IRR"
            value={data?.portfolioIRR ?? 0}
            isPercent
            isLoading={isLoading}
            testId="kpi-irr"
          />
          <KPICard
            label="Holdings"
            value={data?.holdings?.length ?? 0}
            isLoading={isLoading}
            testId="kpi-holdings-count"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <PortfolioChart
              snapshots={data?.snapshots || []}
              isLoading={isLoading}
              totalValue={totalValue}
              totalPL={totalPL}
              plPercent={plPercent}
            />
          </div>
          <AllocationChart
            holdings={data?.holdings || []}
            currentValues={convertedValues}
            isLoading={isLoading}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <TopContributors
            holdings={data?.holdings || []}
            currentValues={convertedValues}
            mode="pl"
            isLoading={isLoading}
          />
          <TopContributors
            holdings={data?.holdings || []}
            currentValues={convertedValues}
            mode="size"
            isLoading={isLoading}
          />
        </div>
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
