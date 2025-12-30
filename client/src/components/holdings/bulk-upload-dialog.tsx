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
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCompactNumber, currencySymbols, investmentTypeLabels } from "@/lib/utils";
import { Sparkles, Check, X, AlertCircle, Upload, Trash2 } from "lucide-react";

interface ParsedHolding {
  name: string;
  symbol: string | null;
  investmentType: string;
  investmentGroup: string;
  quantity: number | null;
  investedAmount: number;
  nativeCurrency: string;
  investDate: string;
  manualCurrentValue: number | null;
  notes: string | null;
}

interface BulkUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BulkUploadDialog({ open, onOpenChange }: BulkUploadDialogProps) {
  const [text, setText] = useState("");
  const [parsedHoldings, setParsedHoldings] = useState<ParsedHolding[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const { toast } = useToast();

  const parseMutation = useMutation({
    mutationFn: async (inputText: string) => {
      const res = await apiRequest("POST", "/api/holdings/parse-text", { text: inputText });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.holdings && data.holdings.length > 0) {
        setParsedHoldings(data.holdings);
        setSelectedIndices(new Set(data.holdings.map((_: any, i: number) => i)));
      } else {
        toast({
          title: "No holdings found",
          description: data.error || "Could not parse any holdings from the text. Try adding more details.",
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
    mutationFn: async (holdings: ParsedHolding[]) => {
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
    setSelectedIndices(new Set());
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

  const handleAddSelected = () => {
    const selectedHoldings = parsedHoldings.filter((_, i) => selectedIndices.has(i));
    if (selectedHoldings.length > 0) {
      bulkCreateMutation.mutate(selectedHoldings);
    }
  };

  const exampleText = `I have 50 shares of Apple bought in Jan 2023 for $7,500
Also 0.25 Bitcoin purchased in June 2023 for $5,000
And a private investment in TechStartup for $25,000 (now worth $45,000)
Plus $20,000 in corporate bonds`;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Smart Import
          </DialogTitle>
          <DialogDescription>
            Describe your investments in plain text and we'll automatically parse them into holdings.
          </DialogDescription>
        </DialogHeader>

        {parsedHoldings.length === 0 ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Textarea
                placeholder={exampleText}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="min-h-[200px] resize-none"
                data-testid="input-bulk-text"
              />
              <p className="text-xs text-muted-foreground">
                Example: "50 shares of Apple for $7,500 in Jan 2023, 0.25 BTC for $5,000, $25K in a startup now worth $45K"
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
        ) : (
          <div className="flex flex-col flex-1 min-h-0 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Found {parsedHoldings.length} holdings. Select which ones to add:
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setParsedHoldings([]);
                  setSelectedIndices(new Set());
                }}
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Clear
              </Button>
            </div>

            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-2">
                {parsedHoldings.map((holding, index) => {
                  const isSelected = selectedIndices.has(index);
                  const symbol = currencySymbols[holding.nativeCurrency] || "$";
                  
                  return (
                    <Card
                      key={index}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? "ring-2 ring-primary" : "opacity-60"
                      }`}
                      onClick={() => toggleSelection(index)}
                      data-testid={`parsed-holding-${index}`}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                              isSelected ? "bg-primary border-primary" : "border-muted-foreground"
                            }`}>
                              {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium truncate">{holding.name}</span>
                                {holding.symbol && (
                                  <Badge variant="secondary" className="text-xs">
                                    {holding.symbol.toUpperCase()}
                                  </Badge>
                                )}
                                <Badge variant="outline" className="text-xs">
                                  {investmentTypeLabels[holding.investmentType] || holding.investmentType}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5 flex-wrap">
                                {holding.quantity && (
                                  <span>{holding.quantity} units</span>
                                )}
                                <span>Invested: {symbol}{formatCompactNumber(holding.investedAmount, 1)}</span>
                                {holding.manualCurrentValue && (
                                  <span>Value: {symbol}{formatCompactNumber(holding.manualCurrentValue, 1)}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </ScrollArea>

            <div className="flex justify-between items-center pt-2 border-t">
              <p className="text-sm text-muted-foreground">
                {selectedIndices.size} of {parsedHoldings.length} selected
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  onClick={handleAddSelected}
                  disabled={selectedIndices.size === 0 || bulkCreateMutation.isPending}
                  data-testid="button-add-holdings"
                >
                  {bulkCreateMutation.isPending ? (
                    <>Adding...</>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Add {selectedIndices.size} Holdings
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
