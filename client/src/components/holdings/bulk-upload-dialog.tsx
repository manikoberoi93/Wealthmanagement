import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCompactNumber, currencySymbols, investmentTypeLabels, getInvestmentGroup } from "@/lib/utils";
import type { InvestmentType } from "@shared/schema";
import { 
  Sparkles, 
  Check, 
  AlertCircle, 
  Upload, 
  Trash2, 
  ChevronRight, 
  ChevronLeft,
  Edit,
  CheckCircle2,
  Circle,
  HelpCircle
} from "lucide-react";

interface ParsedHolding {
  holding_index: number;
  raw_line: string;
  name: string | null;
  type: string | null;
  currency: string | null;
  symbol: string | null;
  exchange: string | null;
  quantity: number | null;
  mode: string | null;
  investment_start_date: string | null;
  total_invested_so_far: number | null;
  manual_current_value: number | null;
  valuation_date: string | null;
  notes: string | null;
  missing_fields: string[];
  warnings: string[];
}

interface ParseResponse {
  draft_holdings: ParsedHolding[];
  questions: { holding_index: number; field: string; question: string }[];
}

interface BulkUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = "paste" | "review" | "resolve";

export function BulkUploadDialog({ open, onOpenChange }: BulkUploadDialogProps) {
  const [step, setStep] = useState<Step>("paste");
  const [text, setText] = useState("");
  const [parsedHoldings, setParsedHoldings] = useState<ParsedHolding[]>([]);
  const [questions, setQuestions] = useState<{ holding_index: number; field: string; question: string }[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [currentResolveIndex, setCurrentResolveIndex] = useState(0);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const parseMutation = useMutation({
    mutationFn: async (inputText: string) => {
      const res = await apiRequest("POST", "/api/holdings/parse-text", { text: inputText });
      return res.json() as Promise<ParseResponse>;
    },
    onSuccess: (data) => {
      if (data.draft_holdings && data.draft_holdings.length > 0) {
        setParsedHoldings(data.draft_holdings);
        setQuestions(data.questions || []);
        const readyIndices = data.draft_holdings
          .map((h, i) => (h.missing_fields.length === 0 ? i : -1))
          .filter(i => i >= 0);
        setSelectedIndices(new Set(readyIndices));
        setStep("review");
      } else {
        toast({
          title: "No holdings found",
          description: "Could not parse any holdings from the text. Try adding more details.",
          variant: "destructive",
        });
      }
    },
    onError: () => {
      toast({
        title: "Parsing failed",
        description: "Failed to parse holdings from text. Please try again.",
        variant: "destructive",
      });
    },
  });

  const bulkCreateMutation = useMutation({
    mutationFn: async (holdings: any[]) => {
      const res = await apiRequest("POST", "/api/holdings/bulk", { holdings });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      queryClient.invalidateQueries({ queryKey: ["/api/holdings"] });
      toast({
        title: "Holdings added",
        description: `Successfully added ${data.summary.successful} of ${data.summary.total} holdings.`,
      });
      handleClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create holdings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleParse = () => {
    if (text.trim()) {
      parseMutation.mutate(text);
    }
  };

  const handleClose = () => {
    setText("");
    setParsedHoldings([]);
    setQuestions([]);
    setSelectedIndices(new Set());
    setStep("paste");
    setEditingIndex(null);
    setCurrentResolveIndex(0);
    onOpenChange(false);
  };

  const toggleSelection = (index: number) => {
    const newSelected = new Set(selectedIndices);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedIndices(newSelected);
  };

  const updateHolding = (index: number, field: string, value: any) => {
    setParsedHoldings(prev => {
      const updated = [...prev];
      (updated[index] as any)[field] = value;
      updated[index].missing_fields = updated[index].missing_fields.filter(f => f !== field);
      return updated;
    });
  };

  const isHoldingReady = (holding: ParsedHolding) => {
    const isPublic = holding.type === "public_market" || holding.type === "crypto";
    const requiredFields = ["name", "type", "currency", "investment_start_date", "total_invested_so_far"];
    if (isPublic) {
      requiredFields.push("symbol", "quantity");
    }
    return requiredFields.every(f => (holding as any)[f] !== null && (holding as any)[f] !== undefined);
  };

  const getReadyHoldings = () => {
    return parsedHoldings.filter((h, i) => selectedIndices.has(i) && isHoldingReady(h));
  };

  const holdingsWithMissingFields = parsedHoldings.filter(h => h.missing_fields.length > 0);

  const handleAddSelected = () => {
    const readyHoldings = getReadyHoldings()
      .filter(h => h.type !== null)
      .map(h => ({
        name: h.name!,
        symbol: h.symbol || null,
        exchange: h.exchange || null,
        investmentType: h.type!,
        investmentGroup: getInvestmentGroup(h.type as InvestmentType),
        nativeCurrency: h.currency!,
        quantity: h.quantity || null,
        mode: h.mode || "lump_sum",
        investDate: h.investment_start_date!,
        investedAmount: h.total_invested_so_far!,
        manualCurrentValue: h.manual_current_value || null,
        notes: h.notes || null,
      }));
    
    if (readyHoldings.length > 0) {
      bulkCreateMutation.mutate(readyHoldings);
    }
  };

  const exampleText = `50 shares of Apple (AAPL) bought in Jan 2023 for $7,500 USD
0.25 Bitcoin purchased in June 2023 for $5,000
Invested $25,000 in TechStartup seed round (now worth $45,000)
$20,000 in corporate bonds since March 2022`;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Smart Import
          </DialogTitle>
          <DialogDescription>
            {step === "paste" && "Describe your investments in plain text and we'll parse them."}
            {step === "review" && "Review extracted holdings and fix any missing information."}
            {step === "resolve" && "Complete missing fields for each holding."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 py-2">
          <div className={`flex items-center gap-1 text-sm ${step === "paste" ? "text-foreground font-medium" : "text-muted-foreground"}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "paste" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>1</div>
            Paste
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
          <div className={`flex items-center gap-1 text-sm ${step === "review" ? "text-foreground font-medium" : "text-muted-foreground"}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "review" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>2</div>
            Review
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
          <div className={`flex items-center gap-1 text-sm ${step === "resolve" ? "text-foreground font-medium" : "text-muted-foreground"}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === "resolve" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>3</div>
            Resolve
          </div>
        </div>

        <Separator />

        {step === "paste" && (
          <div className="space-y-4 flex-1">
            <div className="space-y-2">
              <Textarea
                placeholder={exampleText}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="min-h-[200px] resize-none"
                data-testid="input-bulk-text"
              />
              <p className="text-xs text-muted-foreground">
                Include: name, type, currency, quantity, amount invested, and investment date
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                onClick={handleParse}
                disabled={!text.trim() || parseMutation.isPending}
                data-testid="button-parse-text"
              >
                {parseMutation.isPending ? (
                  <>Parsing...</>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Parse Holdings
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {step === "review" && (
          <div className="flex flex-col flex-1 min-h-0 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Found {parsedHoldings.length} holdings. 
                {holdingsWithMissingFields.length > 0 && (
                  <span className="text-amber-500 ml-1">
                    {holdingsWithMissingFields.length} need attention
                  </span>
                )}
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStep("paste");
                  setParsedHoldings([]);
                }}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Start Over
              </Button>
            </div>

            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-2">
                {parsedHoldings.map((holding, index) => {
                  const isSelected = selectedIndices.has(index);
                  const isReady = isHoldingReady(holding);
                  const symbol = currencySymbols[holding.currency || "USD"] || "$";
                  const hasMissing = holding.missing_fields.length > 0;
                  
                  return (
                    <Card
                      key={index}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? "ring-2 ring-primary" : "opacity-60"
                      } ${hasMissing ? "border-amber-500/50" : ""}`}
                      onClick={() => toggleSelection(index)}
                      data-testid={`parsed-holding-${index}`}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                              isSelected ? "bg-primary border-primary" : "border-muted-foreground"
                            }`}>
                              {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium truncate">{holding.name || "Unnamed"}</span>
                                {holding.symbol && (
                                  <Badge variant="secondary" className="text-xs">
                                    {holding.symbol.toUpperCase()}
                                  </Badge>
                                )}
                                {holding.type && (
                                  <Badge variant="outline" className="text-xs">
                                    {investmentTypeLabels[holding.type as keyof typeof investmentTypeLabels] || holding.type}
                                  </Badge>
                                )}
                                {isReady && (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                )}
                              </div>
                              <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1 flex-wrap">
                                {holding.quantity && <span>{holding.quantity} units</span>}
                                {holding.total_invested_so_far && (
                                  <span>Invested: {symbol}{formatCompactNumber(holding.total_invested_so_far, 1)}</span>
                                )}
                                {holding.manual_current_value && (
                                  <span>Value: {symbol}{formatCompactNumber(holding.manual_current_value, 1)}</span>
                                )}
                              </div>
                              {hasMissing && (
                                <div className="flex items-center gap-1 mt-2 flex-wrap">
                                  <AlertCircle className="h-3 w-3 text-amber-500" />
                                  <span className="text-xs text-amber-500">Missing:</span>
                                  {holding.missing_fields.map(field => (
                                    <Badge key={field} variant="outline" className="text-xs border-amber-500/50 text-amber-500">
                                      {field.replace(/_/g, " ")}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                              {holding.warnings.length > 0 && (
                                <div className="flex items-start gap-1 mt-1">
                                  <HelpCircle className="h-3 w-3 text-blue-500 mt-0.5" />
                                  <span className="text-xs text-blue-500">{holding.warnings[0]}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingIndex(index);
                              setStep("resolve");
                            }}
                            data-testid={`button-edit-holding-${index}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </ScrollArea>

            <div className="flex justify-between items-center pt-2 border-t gap-4">
              <p className="text-sm text-muted-foreground">
                {getReadyHoldings().length} ready to import
              </p>
              <div className="flex gap-2">
                {holdingsWithMissingFields.length > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCurrentResolveIndex(0);
                      setEditingIndex(parsedHoldings.findIndex(h => h.missing_fields.length > 0));
                      setStep("resolve");
                    }}
                    data-testid="button-resolve-missing"
                  >
                    <AlertCircle className="h-4 w-4 mr-2" />
                    Fix {holdingsWithMissingFields.length} Missing
                  </Button>
                )}
                <Button
                  onClick={handleAddSelected}
                  disabled={getReadyHoldings().length === 0 || bulkCreateMutation.isPending}
                  data-testid="button-add-holdings"
                >
                  {bulkCreateMutation.isPending ? (
                    <>Adding...</>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Import {getReadyHoldings().length} Holdings
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === "resolve" && editingIndex !== null && (
          <div className="flex flex-col flex-1 min-h-0 space-y-4">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditingIndex(null);
                  setStep("review");
                }}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back to Review
              </Button>
              <p className="text-sm text-muted-foreground">
                Editing: {parsedHoldings[editingIndex]?.name || `Holding ${editingIndex + 1}`}
              </p>
            </div>

            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-4">
                <Card>
                  <CardContent className="p-4 space-y-4">
                    <p className="text-sm text-muted-foreground italic">
                      Original: "{parsedHoldings[editingIndex]?.raw_line}"
                    </p>

                    <Separator />

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Name</label>
                        <Input
                          value={parsedHoldings[editingIndex]?.name || ""}
                          onChange={(e) => updateHolding(editingIndex, "name", e.target.value)}
                          placeholder="Asset name"
                          data-testid="resolve-input-name"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Type</label>
                        <Select
                          value={parsedHoldings[editingIndex]?.type || ""}
                          onValueChange={(v) => updateHolding(editingIndex, "type", v)}
                        >
                          <SelectTrigger data-testid="resolve-select-type">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(investmentTypeLabels).map(([key, label]) => (
                              <SelectItem key={key} value={key}>{label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Currency</label>
                        <Select
                          value={parsedHoldings[editingIndex]?.currency || ""}
                          onValueChange={(v) => updateHolding(editingIndex, "currency", v)}
                        >
                          <SelectTrigger data-testid="resolve-select-currency">
                            <SelectValue placeholder="Select currency" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="USD">USD</SelectItem>
                            <SelectItem value="INR">INR</SelectItem>
                            <SelectItem value="AED">AED</SelectItem>
                            <SelectItem value="EUR">EUR</SelectItem>
                            <SelectItem value="GBP">GBP</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Mode</label>
                        <Select
                          value={parsedHoldings[editingIndex]?.mode || "lump_sum"}
                          onValueChange={(v) => updateHolding(editingIndex, "mode", v)}
                        >
                          <SelectTrigger data-testid="resolve-select-mode">
                            <SelectValue placeholder="Select mode" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="lump_sum">Lump Sum</SelectItem>
                            <SelectItem value="sip">SIP / Recurring</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {(parsedHoldings[editingIndex]?.type === "public_market" || 
                        parsedHoldings[editingIndex]?.type === "crypto") && (
                        <>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Symbol</label>
                            <Input
                              value={parsedHoldings[editingIndex]?.symbol || ""}
                              onChange={(e) => updateHolding(editingIndex, "symbol", e.target.value)}
                              placeholder="AAPL, BTC, etc."
                              data-testid="resolve-input-symbol"
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium">Quantity</label>
                            <Input
                              type="number"
                              step="any"
                              value={parsedHoldings[editingIndex]?.quantity || ""}
                              onChange={(e) => updateHolding(editingIndex, "quantity", parseFloat(e.target.value) || null)}
                              placeholder="Number of units"
                              data-testid="resolve-input-quantity"
                            />
                          </div>
                        </>
                      )}

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Investment Start Date</label>
                        <Input
                          type="date"
                          value={parsedHoldings[editingIndex]?.investment_start_date || ""}
                          onChange={(e) => updateHolding(editingIndex, "investment_start_date", e.target.value)}
                          data-testid="resolve-input-date"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Total Invested (so far)</label>
                        <Input
                          type="number"
                          step="any"
                          value={parsedHoldings[editingIndex]?.total_invested_so_far || ""}
                          onChange={(e) => updateHolding(editingIndex, "total_invested_so_far", parseFloat(e.target.value) || null)}
                          placeholder="Total amount invested"
                          data-testid="resolve-input-invested"
                        />
                      </div>

                      {parsedHoldings[editingIndex]?.type !== "public_market" && 
                       parsedHoldings[editingIndex]?.type !== "crypto" && (
                        <>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Current Value (Manual)</label>
                            <Input
                              type="number"
                              step="any"
                              value={parsedHoldings[editingIndex]?.manual_current_value || ""}
                              onChange={(e) => updateHolding(editingIndex, "manual_current_value", parseFloat(e.target.value) || null)}
                              placeholder="Current valuation"
                              data-testid="resolve-input-value"
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium">Valuation Date</label>
                            <Input
                              type="date"
                              value={parsedHoldings[editingIndex]?.valuation_date || ""}
                              onChange={(e) => updateHolding(editingIndex, "valuation_date", e.target.value)}
                              data-testid="resolve-input-valuation-date"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    {parsedHoldings[editingIndex]?.missing_fields.length > 0 && (
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                        <AlertCircle className="h-4 w-4 text-amber-500" />
                        <span className="text-sm text-amber-500">
                          Still missing: {parsedHoldings[editingIndex]?.missing_fields.map(f => f.replace(/_/g, " ")).join(", ")}
                        </span>
                      </div>
                    )}

                    {isHoldingReady(parsedHoldings[editingIndex]) && (
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span className="text-sm text-emerald-500">
                          This holding is ready to import
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>

            <div className="flex justify-between items-center pt-2 border-t gap-4">
              <div className="flex gap-2">
                {holdingsWithMissingFields.length > 1 && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={editingIndex === 0}
                      onClick={() => {
                        const prev = parsedHoldings.findLastIndex((h, i) => i < editingIndex && h.missing_fields.length > 0);
                        if (prev >= 0) setEditingIndex(prev);
                      }}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const next = parsedHoldings.findIndex((h, i) => i > editingIndex && h.missing_fields.length > 0);
                        if (next >= 0) setEditingIndex(next);
                        else {
                          setEditingIndex(null);
                          setStep("review");
                        }
                      }}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
              <Button
                onClick={() => {
                  if (!selectedIndices.has(editingIndex)) {
                    toggleSelection(editingIndex);
                  }
                  setEditingIndex(null);
                  setStep("review");
                }}
                data-testid="button-done-editing"
              >
                <Check className="h-4 w-4 mr-2" />
                Done Editing
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
