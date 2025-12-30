import type { Settings, PriceCache } from "@shared/schema";
import { storage } from "../storage";

const CACHE_TTL_MS = 60000; // 60 seconds

interface PriceResult {
  price: number;
  currency: string;
  source: string;
  timestamp: Date;
  fromCache: boolean;
}

// CoinGecko API for crypto (no API key needed)
async function fetchCryptoPrice(symbol: string): Promise<PriceResult | null> {
  try {
    // CoinGecko uses lowercase IDs like 'bitcoin', 'ethereum'
    const coinId = symbol.toLowerCase();
    const response = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${coinId}&vs_currencies=usd`
    );
    
    if (!response.ok) {
      console.error(`CoinGecko API error: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    if (data[coinId]?.usd) {
      return {
        price: data[coinId].usd,
        currency: "USD",
        source: "coingecko",
        timestamp: new Date(),
        fromCache: false,
      };
    }
    return null;
  } catch (error) {
    console.error("CoinGecko fetch error:", error);
    return null;
  }
}

// Alpha Vantage API for stocks
async function fetchStockPriceAlphaVantage(symbol: string, apiKey: string): Promise<PriceResult | null> {
  try {
    const response = await fetch(
      `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${apiKey}`
    );
    
    if (!response.ok) {
      console.error(`Alpha Vantage API error: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    if (data["Global Quote"]?.["05. price"]) {
      return {
        price: parseFloat(data["Global Quote"]["05. price"]),
        currency: "USD",
        source: "alpha_vantage",
        timestamp: new Date(),
        fromCache: false,
      };
    }
    
    // Check for rate limit or error messages
    if (data.Note || data["Error Message"]) {
      console.error("Alpha Vantage:", data.Note || data["Error Message"]);
    }
    
    return null;
  } catch (error) {
    console.error("Alpha Vantage fetch error:", error);
    return null;
  }
}

// Twelve Data API for stocks
async function fetchStockPriceTwelveData(symbol: string, apiKey: string): Promise<PriceResult | null> {
  try {
    const response = await fetch(
      `https://api.twelvedata.com/price?symbol=${symbol}&apikey=${apiKey}`
    );
    
    if (!response.ok) {
      console.error(`Twelve Data API error: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    if (data.price) {
      return {
        price: parseFloat(data.price),
        currency: "USD",
        source: "twelve_data",
        timestamp: new Date(),
        fromCache: false,
      };
    }
    
    return null;
  } catch (error) {
    console.error("Twelve Data fetch error:", error);
    return null;
  }
}

// Finnhub API for stocks
async function fetchStockPriceFinnhub(symbol: string, apiKey: string): Promise<PriceResult | null> {
  try {
    const response = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`
    );
    
    if (!response.ok) {
      console.error(`Finnhub API error: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    if (data.c) { // 'c' is current price
      return {
        price: data.c,
        currency: "USD",
        source: "finnhub",
        timestamp: new Date(),
        fromCache: false,
      };
    }
    
    return null;
  } catch (error) {
    console.error("Finnhub fetch error:", error);
    return null;
  }
}

export async function getPrice(
  symbol: string,
  investmentType: string,
  settings: Settings
): Promise<PriceResult | null> {
  if (!symbol) return null;

  // Check cache first
  const cached = await storage.getCachedPrice(symbol);
  if (cached) {
    const cacheAge = Date.now() - new Date(cached.timestamp).getTime();
    if (cacheAge < CACHE_TTL_MS) {
      return {
        price: cached.price,
        currency: cached.currency,
        source: cached.source,
        timestamp: new Date(cached.timestamp),
        fromCache: true,
      };
    }
  }

  let result: PriceResult | null = null;

  // Fetch based on investment type
  if (investmentType === "crypto") {
    result = await fetchCryptoPrice(symbol);
  } else if (investmentType === "public_market") {
    const apiKey = settings.stockApiKey;
    if (!apiKey) {
      // Return cached value if available, even if stale
      if (cached) {
        return {
          price: cached.price,
          currency: cached.currency,
          source: cached.source + " (stale)",
          timestamp: new Date(cached.timestamp),
          fromCache: true,
        };
      }
      return null;
    }

    switch (settings.stockApiProvider) {
      case "twelve_data":
        result = await fetchStockPriceTwelveData(symbol, apiKey);
        break;
      case "finnhub":
        result = await fetchStockPriceFinnhub(symbol, apiKey);
        break;
      case "alpha_vantage":
      default:
        result = await fetchStockPriceAlphaVantage(symbol, apiKey);
        break;
    }
  }

  // Update cache if we got a fresh result
  if (result && !result.fromCache) {
    await storage.setCachedPrice({
      symbol,
      price: result.price,
      currency: result.currency,
      source: result.source,
      timestamp: result.timestamp,
    });
  }

  // If fetch failed but we have stale cache, use it
  if (!result && cached) {
    return {
      price: cached.price,
      currency: cached.currency,
      source: cached.source + " (stale)",
      timestamp: new Date(cached.timestamp),
      fromCache: true,
    };
  }

  return result;
}

export async function getPricesForHoldings(
  holdingsData: { symbol: string | null; investmentType: string }[],
  settings: Settings
): Promise<Record<string, PriceResult>> {
  const prices: Record<string, PriceResult> = {};

  // Fetch prices in parallel with rate limiting
  const uniqueSymbols = [...new Set(
    holdingsData
      .filter(h => h.symbol && (h.investmentType === "public_market" || h.investmentType === "crypto"))
      .map(h => ({ symbol: h.symbol!, type: h.investmentType }))
  )];

  const results = await Promise.all(
    uniqueSymbols.map(async ({ symbol, type }) => {
      const price = await getPrice(symbol, type, settings);
      return { symbol, price };
    })
  );

  results.forEach(({ symbol, price }) => {
    if (price) {
      prices[symbol] = price;
    }
  });

  return prices;
}
