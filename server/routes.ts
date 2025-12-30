import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getPrice, getPricesForHoldings } from "./lib/pricing";
import { calculateHoldingIRR, calculatePortfolioIRR } from "./lib/irr";
import { insertHoldingSchema } from "@shared/schema";
import type { Holding, Currency } from "@shared/schema";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

// FX conversion helper
function convertToUSD(amount: number, fromCurrency: Currency, fxRates: Record<string, number>): number {
  const rate = fxRates[fromCurrency] || 1;
  return amount / rate;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Get all holdings with current values
  app.get("/api/holdings", async (req, res) => {
    try {
      const holdings = await storage.getHoldings();
      const settings = await storage.getSettings();
      const fxRates = (settings.fxRates as Record<string, number>) || {};

      // Get live prices for public assets
      const prices = await getPricesForHoldings(
        holdings.map(h => ({ symbol: h.symbol, investmentType: h.investmentType })),
        settings
      );

      // Calculate current values
      const currentValues: Record<string, number> = {};
      const livePrices: Record<string, { price: number; currency: string; timestamp: string }> = {};

      for (const holding of holdings) {
        if (holding.investmentGroup === "public" && holding.symbol && holding.quantity) {
          const priceData = prices[holding.symbol];
          if (priceData) {
            const valueInNative = priceData.price * holding.quantity;
            currentValues[holding.id] = convertToUSD(valueInNative, holding.nativeCurrency, fxRates);
            livePrices[holding.symbol] = {
              price: priceData.price,
              currency: priceData.currency,
              timestamp: priceData.timestamp.toISOString(),
            };
          } else {
            // Fallback to invested amount if no price available
            currentValues[holding.id] = convertToUSD(holding.investedAmount, holding.nativeCurrency, fxRates);
          }
        } else if (holding.manualCurrentValue) {
          // Private investments use manual value
          currentValues[holding.id] = convertToUSD(holding.manualCurrentValue, holding.nativeCurrency, fxRates);
        } else {
          // Default to invested amount
          currentValues[holding.id] = convertToUSD(holding.investedAmount, holding.nativeCurrency, fxRates);
        }
      }

      res.json({
        holdings,
        settings,
        currentValues,
        livePrices,
      });
    } catch (error) {
      console.error("Error fetching holdings:", error);
      res.status(500).json({ error: "Failed to fetch holdings" });
    }
  });

  // Get single holding with details
  app.get("/api/holdings/:id", async (req, res) => {
    try {
      const holding = await storage.getHolding(req.params.id);
      if (!holding) {
        return res.status(404).json({ error: "Holding not found" });
      }

      const settings = await storage.getSettings();
      const fxRates = (settings.fxRates as Record<string, number>) || {};
      const cashflows = await storage.getCashflowsForHolding(holding.id);

      let currentValue = holding.investedAmount;
      let livePrice = null;

      // Get live price for public assets
      if (holding.investmentGroup === "public" && holding.symbol) {
        const priceData = await getPrice(holding.symbol, holding.investmentType, settings);
        if (priceData && holding.quantity) {
          const valueInNative = priceData.price * holding.quantity;
          currentValue = convertToUSD(valueInNative, holding.nativeCurrency, fxRates);
          livePrice = {
            price: priceData.price,
            currency: priceData.currency,
            timestamp: priceData.timestamp.toISOString(),
          };
        }
      } else if (holding.manualCurrentValue) {
        currentValue = convertToUSD(holding.manualCurrentValue, holding.nativeCurrency, fxRates);
      }

      // Calculate IRR
      const irr = calculateHoldingIRR(
        convertToUSD(holding.investedAmount, holding.nativeCurrency, fxRates),
        new Date(holding.investDate),
        currentValue,
        new Date(),
        cashflows.map(cf => ({
          date: new Date(cf.date),
          amount: convertToUSD(cf.amount, holding.nativeCurrency, fxRates),
        }))
      );

      // Generate value history (mock for now - in production would come from snapshots)
      const valueHistory = generateValueHistory(holding, currentValue);

      res.json({
        holding,
        currentValue,
        livePrice,
        cashflows,
        irr,
        valueHistory,
      });
    } catch (error) {
      console.error("Error fetching holding:", error);
      res.status(500).json({ error: "Failed to fetch holding" });
    }
  });

  // Create holding
  app.post("/api/holdings", async (req, res) => {
    try {
      const validationResult = insertHoldingSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ error: validationResult.error.message });
      }

      const holding = await storage.createHolding(validationResult.data);

      // Create initial cashflow
      await storage.createCashflow({
        holdingId: holding.id,
        amount: -holding.investedAmount,
        date: new Date(holding.investDate),
        type: "investment",
      });

      res.status(201).json(holding);
    } catch (error) {
      console.error("Error creating holding:", error);
      res.status(500).json({ error: "Failed to create holding" });
    }
  });

  // Update holding
  app.patch("/api/holdings/:id", async (req, res) => {
    try {
      const holding = await storage.updateHolding(req.params.id, req.body);
      if (!holding) {
        return res.status(404).json({ error: "Holding not found" });
      }
      res.json(holding);
    } catch (error) {
      console.error("Error updating holding:", error);
      res.status(500).json({ error: "Failed to update holding" });
    }
  });

  // Delete holding
  app.delete("/api/holdings/:id", async (req, res) => {
    try {
      await storage.deleteCashflowsForHolding(req.params.id);
      await storage.deleteHolding(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting holding:", error);
      res.status(500).json({ error: "Failed to delete holding" });
    }
  });

  // Parse text input into holdings data using AI
  app.post("/api/holdings/parse-text", async (req, res) => {
    try {
      const { text } = req.body;
      
      if (!text || typeof text !== "string" || text.trim().length === 0) {
        return res.status(400).json({ error: "Text input is required" });
      }

      const systemPrompt = `You are a financial data parser. Parse the user's text description of their investment holdings into structured JSON data.

For each holding mentioned, extract:
- name: The full name of the investment (e.g., "Apple Inc.", "Bitcoin", "Real Estate Fund")
- symbol: The ticker symbol if it's a public stock (e.g., "AAPL", "MSFT") or crypto ID (e.g., "bitcoin", "ethereum"). Leave null for private investments.
- investmentType: One of: "public_market", "crypto", "private_investment", "seed_venture", "bonds_fixed_income", "real_estate", "cash_mmf"
- investmentGroup: One of: "public" (for stocks, ETFs, crypto), "private" (for private/seed investments), "others" (for bonds, real estate, cash)
- quantity: Number of shares/units for public assets. Leave null for private investments.
- investedAmount: Total amount invested in the native currency
- nativeCurrency: Currency code (USD, INR, AED, EUR, GBP). Default to USD if not specified.
- investDate: Investment date in ISO format. Use a reasonable past date if not specified (e.g., 1 year ago for unspecified dates).
- manualCurrentValue: Current value for private investments. Leave null for public market assets.
- notes: Any additional context provided

Return a JSON object with a "holdings" array containing the parsed holdings. If you cannot parse any holdings, return { "holdings": [], "error": "reason" }.

Example output:
{
  "holdings": [
    {
      "name": "Apple Inc.",
      "symbol": "AAPL",
      "investmentType": "public_market",
      "investmentGroup": "public",
      "quantity": 50,
      "investedAmount": 7500,
      "nativeCurrency": "USD",
      "investDate": "2023-01-15",
      "manualCurrentValue": null,
      "notes": null
    }
  ]
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: text }
        ],
        response_format: { type: "json_object" },
        temperature: 0.1,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ error: "Failed to parse text - no response from AI" });
      }

      const parsed = JSON.parse(content);
      res.json(parsed);
    } catch (error) {
      console.error("Error parsing holdings text:", error);
      res.status(500).json({ error: "Failed to parse holdings from text" });
    }
  });

  // Bulk create holdings
  app.post("/api/holdings/bulk", async (req, res) => {
    try {
      const { holdings } = req.body;
      
      if (!Array.isArray(holdings) || holdings.length === 0) {
        return res.status(400).json({ error: "Holdings array is required" });
      }

      const createdHoldings = [];
      const errors = [];

      for (let i = 0; i < holdings.length; i++) {
        try {
          const holdingData = {
            ...holdings[i],
            investDate: holdings[i].investDate ? new Date(holdings[i].investDate) : new Date(),
            mode: "lump_sum" as const,
          };
          
          const parsed = insertHoldingSchema.safeParse(holdingData);
          if (!parsed.success) {
            errors.push({ index: i, error: parsed.error.message });
            continue;
          }
          
          const created = await storage.createHolding(parsed.data);
          
          // Create initial cashflow
          await storage.createCashflow({
            holdingId: created.id,
            type: "investment",
            amount: -created.investedAmount,
            currency: created.nativeCurrency,
            date: created.investDate,
            notes: "Initial investment",
          });
          
          createdHoldings.push(created);
        } catch (err: any) {
          errors.push({ index: i, error: err.message || "Unknown error" });
        }
      }

      res.json({
        created: createdHoldings,
        errors,
        summary: {
          total: holdings.length,
          successful: createdHoldings.length,
          failed: errors.length,
        },
      });
    } catch (error) {
      console.error("Error bulk creating holdings:", error);
      res.status(500).json({ error: "Failed to create holdings" });
    }
  });

  // Get portfolio overview
  app.get("/api/portfolio", async (req, res) => {
    try {
      const holdings = await storage.getHoldings();
      const settings = await storage.getSettings();
      const fxRates = (settings.fxRates as Record<string, number>) || {};
      const snapshots = await storage.getSnapshots();

      // Get live prices
      const prices = await getPricesForHoldings(
        holdings.map(h => ({ symbol: h.symbol, investmentType: h.investmentType })),
        settings
      );

      // Calculate values
      const currentValues: Record<string, number> = {};
      const livePrices: Record<string, { price: number; currency: string; timestamp: string }> = {};
      let totalValue = 0;
      let totalInvested = 0;

      for (const holding of holdings) {
        const investedUSD = convertToUSD(holding.investedAmount, holding.nativeCurrency, fxRates);
        totalInvested += investedUSD;

        if (holding.investmentGroup === "public" && holding.symbol && holding.quantity) {
          const priceData = prices[holding.symbol];
          if (priceData) {
            const valueInNative = priceData.price * holding.quantity;
            const valueUSD = convertToUSD(valueInNative, holding.nativeCurrency, fxRates);
            currentValues[holding.id] = valueUSD;
            totalValue += valueUSD;
            livePrices[holding.symbol] = {
              price: priceData.price,
              currency: priceData.currency,
              timestamp: priceData.timestamp.toISOString(),
            };
          } else {
            currentValues[holding.id] = investedUSD;
            totalValue += investedUSD;
          }
        } else if (holding.manualCurrentValue) {
          const valueUSD = convertToUSD(holding.manualCurrentValue, holding.nativeCurrency, fxRates);
          currentValues[holding.id] = valueUSD;
          totalValue += valueUSD;
        } else {
          currentValues[holding.id] = investedUSD;
          totalValue += investedUSD;
        }
      }

      // Calculate portfolio IRR
      const portfolioIRR = calculatePortfolioIRR(
        holdings.map(h => ({
          investedAmount: convertToUSD(h.investedAmount, h.nativeCurrency, fxRates),
          investDate: new Date(h.investDate),
        })),
        totalValue
      );

      // Create a snapshot for charting
      if (holdings.length > 0) {
        await storage.createSnapshot({
          totalValue,
          totalInvested,
          currency: "USD",
          timestamp: new Date(),
        });
      }

      const totalPL = totalValue - totalInvested;
      const plPercent = totalInvested > 0 ? (totalPL / totalInvested) * 100 : 0;

      res.json({
        holdings,
        snapshots,
        settings,
        currentValues,
        livePrices,
        totalValue,
        totalInvested,
        totalPL,
        plPercent,
        portfolioIRR,
      });
    } catch (error) {
      console.error("Error fetching portfolio:", error);
      res.status(500).json({ error: "Failed to fetch portfolio" });
    }
  });

  // Get settings
  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json({ settings });
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  // Update settings
  app.patch("/api/settings", async (req, res) => {
    try {
      const settings = await storage.updateSettings(req.body);
      res.json({ settings });
    } catch (error) {
      console.error("Error updating settings:", error);
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  // Seed demo data
  app.post("/api/seed-demo", async (req, res) => {
    try {
      const demoHoldings = [
        {
          name: "Apple Inc.",
          symbol: "AAPL",
          exchange: "NASDAQ",
          investmentType: "public_market" as const,
          investmentGroup: "public" as const,
          nativeCurrency: "USD" as const,
          quantity: 50,
          mode: "lump_sum" as const,
          investDate: new Date("2023-01-15"),
          investedAmount: 7500,
        },
        {
          name: "Bitcoin",
          symbol: "bitcoin",
          investmentType: "crypto" as const,
          investmentGroup: "public" as const,
          nativeCurrency: "USD" as const,
          quantity: 0.25,
          mode: "lump_sum" as const,
          investDate: new Date("2023-06-01"),
          investedAmount: 5000,
        },
        {
          name: "Ethereum",
          symbol: "ethereum",
          investmentType: "crypto" as const,
          investmentGroup: "public" as const,
          nativeCurrency: "USD" as const,
          quantity: 2,
          mode: "lump_sum" as const,
          investDate: new Date("2023-03-20"),
          investedAmount: 3500,
        },
        {
          name: "Microsoft Corporation",
          symbol: "MSFT",
          exchange: "NASDAQ",
          investmentType: "public_market" as const,
          investmentGroup: "public" as const,
          nativeCurrency: "USD" as const,
          quantity: 25,
          mode: "lump_sum" as const,
          investDate: new Date("2022-11-10"),
          investedAmount: 6250,
        },
        {
          name: "TechStartup Series A",
          investmentType: "seed_venture" as const,
          investmentGroup: "private" as const,
          nativeCurrency: "USD" as const,
          mode: "lump_sum" as const,
          investDate: new Date("2022-05-01"),
          investedAmount: 25000,
          manualCurrentValue: 45000,
          manualValueUpdatedAt: new Date("2024-12-01"),
          notes: "Series A investment in AI startup. Last valuation from December 2024 funding round.",
        },
        {
          name: "Real Estate Fund",
          investmentType: "real_estate" as const,
          investmentGroup: "others" as const,
          nativeCurrency: "USD" as const,
          mode: "lump_sum" as const,
          investDate: new Date("2021-09-15"),
          investedAmount: 50000,
          manualCurrentValue: 62000,
          manualValueUpdatedAt: new Date("2024-09-15"),
          notes: "Commercial real estate fund with quarterly distributions.",
        },
        {
          name: "Corporate Bonds",
          investmentType: "bonds_fixed_income" as const,
          investmentGroup: "others" as const,
          nativeCurrency: "USD" as const,
          mode: "lump_sum" as const,
          investDate: new Date("2023-08-01"),
          investedAmount: 20000,
          manualCurrentValue: 20800,
          manualValueUpdatedAt: new Date("2024-11-01"),
          notes: "Investment grade corporate bond fund. 4% annual yield.",
        },
      ];

      for (const holdingData of demoHoldings) {
        const holding = await storage.createHolding(holdingData);
        await storage.createCashflow({
          holdingId: holding.id,
          amount: -holdingData.investedAmount,
          date: holdingData.investDate,
          type: "investment",
        });
      }

      res.json({ success: true, message: "Demo data seeded successfully" });
    } catch (error) {
      console.error("Error seeding demo:", error);
      res.status(500).json({ error: "Failed to seed demo data" });
    }
  });

  // Reset all data
  app.delete("/api/reset", async (req, res) => {
    try {
      await storage.deleteAllHoldings();
      res.status(204).send();
    } catch (error) {
      console.error("Error resetting data:", error);
      res.status(500).json({ error: "Failed to reset data" });
    }
  });

  return httpServer;
}

// Helper to generate mock value history
function generateValueHistory(holding: Holding, currentValue: number): { date: string; value: number }[] {
  const history: { date: string; value: number }[] = [];
  const investDate = new Date(holding.investDate);
  const now = new Date();
  const daysDiff = Math.floor((now.getTime() - investDate.getTime()) / (1000 * 60 * 60 * 24));
  const points = Math.min(daysDiff, 90); // Max 90 data points

  if (points < 2) return history;

  const step = daysDiff / points;
  const initialValue = holding.investedAmount;
  const growth = currentValue / initialValue;

  for (let i = 0; i <= points; i++) {
    const date = new Date(investDate);
    date.setDate(date.getDate() + Math.floor(i * step));
    
    // Simulate gradual growth with some noise
    const progress = i / points;
    const noise = 1 + (Math.random() - 0.5) * 0.05;
    const value = initialValue * (1 + (growth - 1) * progress) * noise;

    history.push({
      date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      value: Math.round(value * 100) / 100,
    });
  }

  return history;
}
