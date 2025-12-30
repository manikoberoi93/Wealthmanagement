import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { investmentTypeLabels, getInvestmentGroup, currencySymbols } from "@/lib/utils";
import { AlertCircle, Info } from "lucide-react";
import type { Holding, InsertHolding } from "@shared/schema";

const holdingFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  symbol: z.string().optional(),
  exchange: z.string().optional(),
  investmentType: z.enum([
    "public_market",
    "crypto",
    "private_investment",
    "seed_venture",
    "bonds_fixed_income",
    "real_estate",
    "cash_mmf",
  ]),
  nativeCurrency: z.enum(["USD", "INR", "AED", "EUR", "GBP"]),
  quantity: z.coerce.number().optional(),
  avgBuyPrice: z.coerce.number().optional(),
  mode: z.enum(["lump_sum", "sip"]).default("lump_sum"),
  investDate: z.string(),
  investedAmount: z.coerce.number().min(0, "Amount must be positive"),
  sipAmount: z.coerce.number().optional(),
  sipFrequency: z.enum(["weekly", "monthly", "quarterly"]).optional(),
  manualCurrentValue: z.coerce.number().optional(),
  valuationDate: z.string().optional(),
  notes: z.string().optional(),
});

type HoldingFormValues = z.infer<typeof holdingFormSchema>;

interface HoldingFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: InsertHolding) => void;
  initialData?: Holding | Partial<InsertHolding>;
  isSubmitting?: boolean;
}

export function HoldingForm({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  isSubmitting = false,
}: HoldingFormProps) {
  const form = useForm<HoldingFormValues>({
    resolver: zodResolver(holdingFormSchema),
    defaultValues: {
      name: initialData?.name || "",
      symbol: initialData?.symbol || "",
      exchange: initialData?.exchange || "",
      investmentType: (initialData?.investmentType as HoldingFormValues["investmentType"]) || "public_market",
      nativeCurrency: (initialData?.nativeCurrency as HoldingFormValues["nativeCurrency"]) || "USD",
      quantity: initialData?.quantity || undefined,
      avgBuyPrice: undefined,
      mode: (initialData?.mode as HoldingFormValues["mode"]) || "lump_sum",
      investDate: initialData?.investDate
        ? new Date(initialData.investDate).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
      investedAmount: initialData?.investedAmount || 0,
      sipAmount: initialData?.sipAmount || undefined,
      sipFrequency: (initialData?.sipFrequency as HoldingFormValues["sipFrequency"]) || undefined,
      manualCurrentValue: initialData?.manualCurrentValue || undefined,
      valuationDate: initialData?.manualValueUpdatedAt
        ? new Date(initialData.manualValueUpdatedAt).toISOString().split("T")[0]
        : undefined,
      notes: initialData?.notes || "",
    },
  });

  const investmentType = form.watch("investmentType");
  const mode = form.watch("mode");
  const quantity = form.watch("quantity");
  const investedAmount = form.watch("investedAmount");
  const avgBuyPrice = form.watch("avgBuyPrice");
  const nativeCurrency = form.watch("nativeCurrency");
  
  const isPublicAsset = investmentType === "public_market" || investmentType === "crypto";
  const isSIP = mode === "sip";
  const currencySymbol = currencySymbols[nativeCurrency] || "$";

  const expectedInvested = quantity && avgBuyPrice ? quantity * avgBuyPrice : null;
  const hasPriceMismatch = expectedInvested !== null && investedAmount > 0 && 
    Math.abs(expectedInvested - investedAmount) > investedAmount * 0.05;

  const handleSubmit = (values: HoldingFormValues) => {
    const investmentGroup = getInvestmentGroup(values.investmentType);
    onSubmit({
      ...values,
      investmentGroup,
      investDate: new Date(values.investDate),
      symbol: values.symbol || null,
      exchange: values.exchange || null,
      quantity: values.quantity || null,
      manualCurrentValue: values.manualCurrentValue || null,
      notes: values.notes || null,
      sipStartDate: isSIP ? new Date(values.investDate) : null,
      sipFrequency: isSIP ? values.sipFrequency || null : null,
      sipAmount: isSIP ? values.sipAmount || null : null,
      sipEndDate: null,
      manualValueUpdatedAt: values.manualCurrentValue 
        ? (values.valuationDate ? new Date(values.valuationDate) : new Date()) 
        : null,
    });
  };

  const isEditing = !!(initialData && 'id' in initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Holding" : "Add New Holding"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the details of your investment"
              : "Add a new investment to your portfolio"}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Apple Inc." {...field} data-testid="input-holding-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="investmentType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-investment-type">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(investmentTypeLabels).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="nativeCurrency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-currency">
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="INR">INR</SelectItem>
                        <SelectItem value="AED">AED</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="mode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Investment Mode</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-mode">
                        <SelectValue placeholder="Select mode" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="lump_sum">Lump Sum</SelectItem>
                      <SelectItem value="sip">SIP / Recurring</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {isPublicAsset && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="symbol"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Symbol</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder={investmentType === "crypto" ? "bitcoin" : "AAPL"} 
                            {...field} 
                            data-testid="input-symbol"
                          />
                        </FormControl>
                        <FormDescription className="text-xs">
                          {investmentType === "crypto" ? "CoinGecko ID (e.g., bitcoin)" : "Stock ticker"}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="exchange"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Exchange</FormLabel>
                        <FormControl>
                          <Input placeholder="NASDAQ" {...field} data-testid="input-exchange" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantity</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="any" 
                            placeholder="100" 
                            {...field} 
                            data-testid="input-quantity"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="avgBuyPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Avg Buy Price (optional)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="any" 
                            placeholder="150.00" 
                            {...field} 
                            data-testid="input-avg-price"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {hasPriceMismatch && (
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                    <div className="text-sm">
                      <p className="text-amber-500 font-medium">Price mismatch detected</p>
                      <p className="text-muted-foreground">
                        Expected {currencySymbol}{expectedInvested?.toLocaleString()} based on quantity and avg price, 
                        but invested amount is {currencySymbol}{investedAmount.toLocaleString()}
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            {!isPublicAsset && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50">
                <Info className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <p className="text-sm text-muted-foreground">
                  Private assets never fetch live prices. You update the valuation manually.
                </p>
              </div>
            )}

            <Separator />

            <FormField
              control={form.control}
              name="investDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{isSIP ? "SIP Start Date" : "Investment Start Date"}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} data-testid="input-invest-date" />
                  </FormControl>
                  <FormDescription className="text-xs">
                    {isSIP 
                      ? "The date when your SIP started" 
                      : "The date you made the investment"}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="investedAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Invested (so far)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      step="any" 
                      placeholder="10000" 
                      {...field} 
                      data-testid="input-invested-amount"
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    Total amount invested in this holding up to today
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {isSIP && (
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="sipAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SIP Amount</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="any" 
                          placeholder="5000" 
                          {...field} 
                          data-testid="input-sip-amount"
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Amount per installment
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="sipFrequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Frequency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-sip-frequency">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {!isPublicAsset && (
              <>
                <Separator />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="manualCurrentValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Value (Manual)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="any" 
                            placeholder="15000" 
                            {...field} 
                            data-testid="input-manual-value"
                          />
                        </FormControl>
                        <FormDescription className="text-xs">
                          Latest valuation
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="valuationDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Valuation Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-valuation-date" />
                        </FormControl>
                        <FormDescription className="text-xs">
                          When this was valued
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </>
            )}

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Additional notes about this investment..."
                      className="resize-none"
                      {...field}
                      data-testid="input-notes"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} data-testid="button-submit-holding">
                {isSubmitting ? "Saving..." : isEditing ? "Update" : "Add Holding"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
