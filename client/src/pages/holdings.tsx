import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { HoldingsTable } from "@/components/holdings/holdings-table";
import { HoldingForm } from "@/components/holdings/holding-form";
import { BulkUploadDialog } from "@/components/holdings/bulk-upload-dialog";
import { APIBanner } from "@/components/api-banner";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Holding, Settings, InsertHolding } from "@shared/schema";

interface HoldingsData {
  holdings: Holding[];
  settings: Settings;
  currentValues: Record<string, number>;
  livePrices: Record<string, { price: number; currency: string; timestamp: string }>;
}

export default function Holdings() {
  const [showAddHolding, setShowAddHolding] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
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
        title="All Holdings"
        showTimeRange={false}
        onAddHolding={() => setShowAddHolding(true)}
        onBulkUpload={() => setShowBulkUpload(true)}
      />

      <main className="flex-1 overflow-y-auto p-4 md:p-6">
        <HoldingsTable
          holdings={data?.holdings || []}
          currentValues={data?.currentValues || {}}
          livePrices={livePricesForTable}
          isLoading={isLoading}
        />
      </main>

      <HoldingForm
        open={showAddHolding}
        onOpenChange={setShowAddHolding}
        onSubmit={(data) => addHoldingMutation.mutate(data)}
        isSubmitting={addHoldingMutation.isPending}
      />

      <BulkUploadDialog
        open={showBulkUpload}
        onOpenChange={setShowBulkUpload}
      />
    </div>
  );
}
