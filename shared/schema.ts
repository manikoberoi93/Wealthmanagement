import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, real, timestamp, boolean, jsonb, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums as TypeScript types
export const investmentTypes = [
  "public_market",
  "crypto",
  "private_investment",
  "seed_venture",
  "bonds_fixed_income",
  "real_estate",
  "cash_mmf"
] as const;

export const investmentGroups = ["public", "private", "others"] as const;

export const currencies = ["USD", "INR", "AED", "EUR", "GBP"] as const;

export const sipFrequencies = ["weekly", "monthly", "quarterly"] as const;

// Holdings table
export const holdings = pgTable("holdings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  symbol: text("symbol"),
  exchange: text("exchange"),
  investmentType: text("investment_type").notNull().$type<typeof investmentTypes[number]>(),
  investmentGroup: text("investment_group").notNull().$type<typeof investmentGroups[number]>(),
  nativeCurrency: text("native_currency").notNull().$type<typeof currencies[number]>().default("USD"),
  quantity: real("quantity"),
  mode: text("mode").$type<"lump_sum" | "sip">().default("lump_sum"),
  investDate: timestamp("invest_date").notNull().defaultNow(),
  investedAmount: real("invested_amount").notNull().default(0),
  sipStartDate: timestamp("sip_start_date"),
  sipFrequency: text("sip_frequency").$type<typeof sipFrequencies[number]>(),
  sipAmount: real("sip_amount"),
  sipEndDate: timestamp("sip_end_date"),
  manualCurrentValue: real("manual_current_value"),
  manualValueUpdatedAt: timestamp("manual_value_updated_at"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Settings table (singleton - only one row)
export const settings = pgTable("settings", {
  id: varchar("id").primaryKey().default("default"),
  baseCurrency: text("base_currency").notNull().$type<typeof currencies[number]>().default("USD"),
  viewCurrency: text("view_currency").notNull().$type<typeof currencies[number]>().default("USD"),
  fxRates: jsonb("fx_rates").$type<Record<string, number>>().default({
    "USD": 1,
    "INR": 83.5,
    "AED": 3.67,
    "EUR": 0.92,
    "GBP": 0.79
  }),
  refreshIntervalSeconds: real("refresh_interval_seconds").default(60),
  showPrivateInOverview: boolean("show_private_in_overview").default(true),
  stockApiKey: text("stock_api_key"),
  stockApiProvider: text("stock_api_provider").$type<"twelve_data" | "alpha_vantage" | "finnhub">().default("alpha_vantage"),
});

// Price cache table
export const priceCache = pgTable("price_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull().unique(),
  price: real("price").notNull(),
  currency: text("currency").notNull(),
  source: text("source").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

// Portfolio snapshots for historical chart data
export const portfolioSnapshots = pgTable("portfolio_snapshots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  totalValue: real("total_value").notNull(),
  totalInvested: real("total_invested").notNull(),
  currency: text("currency").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

// Cashflows for IRR calculation
export const cashflows = pgTable("cashflows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  holdingId: varchar("holding_id").notNull().references(() => holdings.id, { onDelete: "cascade" }),
  amount: real("amount").notNull(),
  date: timestamp("date").notNull(),
  type: text("type").$type<"investment" | "dividend" | "withdrawal">().notNull(),
});

// Relations
export const holdingsRelations = relations(holdings, ({ many }) => ({
  cashflows: many(cashflows),
}));

export const cashflowsRelations = relations(cashflows, ({ one }) => ({
  holding: one(holdings, {
    fields: [cashflows.holdingId],
    references: [holdings.id],
  }),
}));

// Insert schemas
export const insertHoldingSchema = createInsertSchema(holdings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSettingsSchema = createInsertSchema(settings).omit({
  id: true,
});

export const insertPriceCacheSchema = createInsertSchema(priceCache).omit({
  id: true,
});

export const insertPortfolioSnapshotSchema = createInsertSchema(portfolioSnapshots).omit({
  id: true,
});

export const insertCashflowSchema = createInsertSchema(cashflows).omit({
  id: true,
});

// Types
export type Holding = typeof holdings.$inferSelect;
export type InsertHolding = z.infer<typeof insertHoldingSchema>;

export type Settings = typeof settings.$inferSelect;
export type InsertSettings = z.infer<typeof insertSettingsSchema>;

export type PriceCache = typeof priceCache.$inferSelect;
export type InsertPriceCache = z.infer<typeof insertPriceCacheSchema>;

export type PortfolioSnapshot = typeof portfolioSnapshots.$inferSelect;
export type InsertPortfolioSnapshot = z.infer<typeof insertPortfolioSnapshotSchema>;

export type Cashflow = typeof cashflows.$inferSelect;
export type InsertCashflow = z.infer<typeof insertCashflowSchema>;

export type Currency = typeof currencies[number];
export type InvestmentType = typeof investmentTypes[number];
export type InvestmentGroup = typeof investmentGroups[number];

// Chat conversations for AI features
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// Legacy types for compatibility
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
