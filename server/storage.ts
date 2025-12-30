import { 
  holdings, 
  settings, 
  priceCache, 
  portfolioSnapshots, 
  cashflows,
  type Holding, 
  type InsertHolding,
  type Settings,
  type InsertSettings,
  type PriceCache,
  type InsertPriceCache,
  type PortfolioSnapshot,
  type InsertPortfolioSnapshot,
  type Cashflow,
  type InsertCashflow,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, gte, and } from "drizzle-orm";

export interface IStorage {
  // Holdings
  getHoldings(): Promise<Holding[]>;
  getHolding(id: string): Promise<Holding | undefined>;
  createHolding(holding: InsertHolding): Promise<Holding>;
  updateHolding(id: string, holding: Partial<InsertHolding>): Promise<Holding | undefined>;
  deleteHolding(id: string): Promise<void>;
  deleteAllHoldings(): Promise<void>;

  // Settings
  getSettings(): Promise<Settings>;
  updateSettings(settings: Partial<InsertSettings>): Promise<Settings>;

  // Price Cache
  getCachedPrice(symbol: string): Promise<PriceCache | undefined>;
  setCachedPrice(price: InsertPriceCache): Promise<PriceCache>;
  getAllCachedPrices(): Promise<PriceCache[]>;

  // Portfolio Snapshots
  getSnapshots(since?: Date): Promise<PortfolioSnapshot[]>;
  createSnapshot(snapshot: InsertPortfolioSnapshot): Promise<PortfolioSnapshot>;

  // Cashflows
  getCashflowsForHolding(holdingId: string): Promise<Cashflow[]>;
  createCashflow(cashflow: InsertCashflow): Promise<Cashflow>;
  deleteCashflowsForHolding(holdingId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Holdings
  async getHoldings(): Promise<Holding[]> {
    return db.select().from(holdings).orderBy(desc(holdings.createdAt));
  }

  async getHolding(id: string): Promise<Holding | undefined> {
    const [holding] = await db.select().from(holdings).where(eq(holdings.id, id));
    return holding || undefined;
  }

  async createHolding(holding: InsertHolding): Promise<Holding> {
    const [created] = await db.insert(holdings).values(holding).returning();
    return created;
  }

  async updateHolding(id: string, updates: Partial<InsertHolding>): Promise<Holding | undefined> {
    const [updated] = await db
      .update(holdings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(holdings.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteHolding(id: string): Promise<void> {
    await db.delete(holdings).where(eq(holdings.id, id));
  }

  async deleteAllHoldings(): Promise<void> {
    await db.delete(cashflows);
    await db.delete(holdings);
    await db.delete(portfolioSnapshots);
  }

  // Settings (singleton pattern)
  async getSettings(): Promise<Settings> {
    const [existing] = await db.select().from(settings).where(eq(settings.id, "default"));
    if (existing) return existing;

    // Create default settings if none exist
    const [created] = await db.insert(settings).values({
      id: "default",
      baseCurrency: "USD",
      viewCurrency: "USD",
      fxRates: {
        USD: 1,
        INR: 83.5,
        AED: 3.67,
        EUR: 0.92,
        GBP: 0.79,
      },
      refreshIntervalSeconds: 60,
      showPrivateInOverview: true,
    }).returning();
    return created;
  }

  async updateSettings(updates: Partial<InsertSettings>): Promise<Settings> {
    const existing = await this.getSettings();
    const [updated] = await db
      .update(settings)
      .set(updates)
      .where(eq(settings.id, "default"))
      .returning();
    return updated;
  }

  // Price Cache
  async getCachedPrice(symbol: string): Promise<PriceCache | undefined> {
    const [cached] = await db.select().from(priceCache).where(eq(priceCache.symbol, symbol));
    return cached || undefined;
  }

  async setCachedPrice(price: InsertPriceCache): Promise<PriceCache> {
    // Upsert
    const existing = await this.getCachedPrice(price.symbol);
    if (existing) {
      const [updated] = await db
        .update(priceCache)
        .set({ ...price, timestamp: new Date() })
        .where(eq(priceCache.symbol, price.symbol))
        .returning();
      return updated;
    }
    const [created] = await db.insert(priceCache).values(price).returning();
    return created;
  }

  async getAllCachedPrices(): Promise<PriceCache[]> {
    return db.select().from(priceCache);
  }

  // Portfolio Snapshots
  async getSnapshots(since?: Date): Promise<PortfolioSnapshot[]> {
    if (since) {
      return db
        .select()
        .from(portfolioSnapshots)
        .where(gte(portfolioSnapshots.timestamp, since))
        .orderBy(portfolioSnapshots.timestamp);
    }
    return db.select().from(portfolioSnapshots).orderBy(portfolioSnapshots.timestamp);
  }

  async createSnapshot(snapshot: InsertPortfolioSnapshot): Promise<PortfolioSnapshot> {
    const [created] = await db.insert(portfolioSnapshots).values(snapshot).returning();
    return created;
  }

  // Cashflows
  async getCashflowsForHolding(holdingId: string): Promise<Cashflow[]> {
    return db
      .select()
      .from(cashflows)
      .where(eq(cashflows.holdingId, holdingId))
      .orderBy(cashflows.date);
  }

  async createCashflow(cashflow: InsertCashflow): Promise<Cashflow> {
    const [created] = await db.insert(cashflows).values(cashflow).returning();
    return created;
  }

  async deleteCashflowsForHolding(holdingId: string): Promise<void> {
    await db.delete(cashflows).where(eq(cashflows.holdingId, holdingId));
  }
}

export const storage = new DatabaseStorage();
