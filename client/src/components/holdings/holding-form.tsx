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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { investmentTypeLabels, getInvestmentGroup } from "@/lib/utils";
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
  mode: z.enum(["lump_sum", "sip"]).default("lump_sum"),
  investDate: z.string(),
  investedAmount: z.coerce.number().min(0, "Amount must be positive"),
  manualCurrentValue: z.coerce.number().optional(),
  notes: z.string().optional(),
});

type HoldingFormValues = z.infer<typeof holdingFormSchema>;

interface HoldingFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: InsertHolding) => void;
  initialData?: Holding;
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
      investmentType: initialData?.investmentType || "public_market",
      nativeCurrency: initialData?.nativeCurrency || "USD",
      quantity: initialData?.quantity || undefined,
      mode: initialData?.mode || "lump_sum",
      investDate: initialData?.investDate
        ? new Date(initialData.investDate).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
      investedAmount: initialData?.investedAmount || 0,
      manualCurrentValue: initialData?.manualCurrentValue || undefined,
      notes: initialData?.notes || "",
    },
  });

  const investmentType = form.watch("investmentType");
  const isPublicAsset = investmentType === "public_market" || investmentType === "crypto";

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
      sipStartDate: null,
      sipFrequency: null,
      sipAmount: null,
      sipEndDate: null,
      manualValueUpdatedAt: values.manualCurrentValue ? new Date() : null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Holding" : "Add New Holding"}</DialogTitle>
          <DialogDescription>
            {initialData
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

            {isPublicAsset && (
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="symbol"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Symbol</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder={investmentType === "crypto" ? "BTC" : "AAPL"} 
                          {...field} 
                          data-testid="input-symbol"
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        {investmentType === "crypto" ? "CoinGecko ID" : "Stock ticker"}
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
            )}

            <div className="grid grid-cols-2 gap-4">
              {isPublicAsset && (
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
              )}

              <FormField
                control={form.control}
                name="investedAmount"
                render={({ field }) => (
                  <FormItem className={isPublicAsset ? "" : "col-span-2"}>
                    <FormLabel>Invested Amount</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="any" 
                        placeholder="10000" 
                        {...field} 
                        data-testid="input-invested-amount"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="investDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Investment Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} data-testid="input-invest-date" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!isPublicAsset && (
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
                      For private investments, enter the current valuation manually
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
                {isSubmitting ? "Saving..." : initialData ? "Update" : "Add Holding"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
