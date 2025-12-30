import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAppStore } from "@/lib/store";
import { Check, X, AlertTriangle, RefreshCw, Trash2 } from "lucide-react";
import type { Settings, Currency } from "@shared/schema";

interface SettingsData {
  settings: Settings;
}

export default function SettingsPage() {
  const { toast } = useToast();
  const { setFxRates } = useAppStore();
  const [editingRates, setEditingRates] = useState<Record<string, string>>({});
  const [apiKey, setApiKey] = useState("");
  const [apiProvider, setApiProvider] = useState<"twelve_data" | "alpha_vantage" | "finnhub">("alpha_vantage");

  const { data, isLoading, refetch } = useQuery<SettingsData>({
    queryKey: ["/api/settings"],
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (updates: Partial<Settings>) => {
      return apiRequest("PATCH", "/api/settings", updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      toast({
        title: "Settings updated",
        description: "Your settings have been saved.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update settings",
        variant: "destructive",
      });
    },
  });

  const seedDemoMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/seed-demo", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/holdings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      toast({
        title: "Demo data added",
        description: "Sample holdings have been added to your portfolio.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to seed demo data",
        variant: "destructive",
      });
    },
  });

  const resetMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", "/api/reset", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/holdings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      toast({
        title: "Portfolio reset",
        description: "All holdings have been removed.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reset portfolio",
        variant: "destructive",
      });
    },
  });

  const settings = data?.settings;
  const currencies: Currency[] = ["USD", "INR", "AED", "EUR", "GBP"];
  const fxRates = (settings?.fxRates as Record<string, number>) || {};

  const handleSaveApiKey = () => {
    updateSettingsMutation.mutate({
      stockApiKey: apiKey || null,
      stockApiProvider: apiProvider,
    });
    setApiKey("");
  };

  const handleSaveRate = (currency: Currency) => {
    const newRate = parseFloat(editingRates[currency]);
    if (isNaN(newRate) || newRate <= 0) {
      toast({
        title: "Invalid rate",
        description: "Rate must be a positive number",
        variant: "destructive",
      });
      return;
    }

    const updatedRates = { ...fxRates, [currency]: newRate };
    updateSettingsMutation.mutate({ fxRates: updatedRates });
    setFxRates(updatedRates);
    setEditingRates((prev) => {
      const next = { ...prev };
      delete next[currency];
      return next;
    });
  };

  const hasApiKey = !!settings?.stockApiKey;

  return (
    <div className="flex flex-col flex-1">
      <Header title="Settings" showTimeRange={false} />

      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Market Data Connection
              {hasApiKey ? (
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                  <Check className="h-3 w-3 mr-1" />
                  Connected
                </Badge>
              ) : (
                <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Not Connected
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              Connect to a market data provider for real-time stock prices.
              Crypto prices from CoinGecko are always available.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="api-provider">Provider</Label>
                <Select
                  value={apiProvider}
                  onValueChange={(v) => setApiProvider(v as typeof apiProvider)}
                >
                  <SelectTrigger id="api-provider" data-testid="select-api-provider">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="alpha_vantage">Alpha Vantage</SelectItem>
                    <SelectItem value="twelve_data">Twelve Data</SelectItem>
                    <SelectItem value="finnhub">Finnhub</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="api-key">API Key</Label>
                <div className="flex gap-2">
                  <Input
                    id="api-key"
                    type="password"
                    placeholder={hasApiKey ? "••••••••" : "Enter your API key"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    data-testid="input-api-key"
                  />
                  <Button onClick={handleSaveApiKey} disabled={!apiKey} data-testid="button-save-api-key">
                    Save
                  </Button>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Get a free API key from{" "}
              <a
                href="https://www.alphavantage.co/support/#api-key"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Alpha Vantage
              </a>
              ,{" "}
              <a
                href="https://twelvedata.com/pricing"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Twelve Data
              </a>
              , or{" "}
              <a
                href="https://finnhub.io/register"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Finnhub
              </a>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>FX Rates</CardTitle>
            <CardDescription>
              Set exchange rates to USD for currency conversion. USD is always 1.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Currency</TableHead>
                  <TableHead className="text-right">Rate to USD</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currencies.map((currency) => {
                  const isEditing = currency in editingRates;
                  const currentRate = fxRates[currency] || 1;

                  return (
                    <TableRow key={currency}>
                      <TableCell className="font-medium">{currency}</TableCell>
                      <TableCell className="text-right">
                        {isEditing ? (
                          <Input
                            type="number"
                            step="0.0001"
                            className="w-32 ml-auto text-right"
                            value={editingRates[currency]}
                            onChange={(e) =>
                              setEditingRates((prev) => ({
                                ...prev,
                                [currency]: e.target.value,
                              }))
                            }
                            data-testid={`input-fx-${currency}`}
                          />
                        ) : (
                          <span className="font-financial">{currentRate.toFixed(4)}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {currency === "USD" ? null : isEditing ? (
                          <div className="flex gap-1 justify-end">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleSaveRate(currency)}
                              data-testid={`button-save-fx-${currency}`}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() =>
                                setEditingRates((prev) => {
                                  const next = { ...prev };
                                  delete next[currency];
                                  return next;
                                })
                              }
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setEditingRates((prev) => ({
                                ...prev,
                                [currency]: currentRate.toString(),
                              }))
                            }
                            data-testid={`button-edit-fx-${currency}`}
                          >
                            Edit
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Display Settings</CardTitle>
            <CardDescription>
              Configure how your portfolio is displayed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="show-private">Show Private in Overview</Label>
                <p className="text-sm text-muted-foreground">
                  Include private investments in the main overview charts
                </p>
              </div>
              <Switch
                id="show-private"
                checked={settings?.showPrivateInOverview ?? true}
                onCheckedChange={(checked) =>
                  updateSettingsMutation.mutate({ showPrivateInOverview: checked })
                }
                data-testid="switch-show-private"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="refresh-interval">Refresh Interval</Label>
                <p className="text-sm text-muted-foreground">
                  How often to refresh market prices (in seconds)
                </p>
              </div>
              <Select
                value={String(settings?.refreshIntervalSeconds || 60)}
                onValueChange={(v) =>
                  updateSettingsMutation.mutate({ refreshIntervalSeconds: parseInt(v) })
                }
              >
                <SelectTrigger className="w-24" data-testid="select-refresh-interval">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30s</SelectItem>
                  <SelectItem value="60">60s</SelectItem>
                  <SelectItem value="120">120s</SelectItem>
                  <SelectItem value="300">5min</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200 dark:border-amber-900">
          <CardHeader>
            <CardTitle className="text-amber-600 dark:text-amber-400">Data Management</CardTitle>
            <CardDescription>
              Manage your portfolio data. These actions cannot be undone.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Seed Demo Portfolio</Label>
                <p className="text-sm text-muted-foreground">
                  Add sample holdings to test the application
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => seedDemoMutation.mutate()}
                disabled={seedDemoMutation.isPending}
                data-testid="button-seed-demo"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${seedDemoMutation.isPending ? "animate-spin" : ""}`} />
                Seed Demo
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-destructive">Reset Portfolio</Label>
                <p className="text-sm text-muted-foreground">
                  Remove all holdings and start fresh
                </p>
              </div>
              <Button
                variant="destructive"
                onClick={() => {
                  if (confirm("Are you sure you want to delete all holdings?")) {
                    resetMutation.mutate();
                  }
                }}
                disabled={resetMutation.isPending}
                data-testid="button-reset"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Reset
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
