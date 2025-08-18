import { pgTable, text, serial, integer, boolean, decimal, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const symbols = pgTable("symbols", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull().unique(),
  displayName: text("display_name").notNull(),
  market: text("market").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  lastUpdated: timestamp("last_updated").defaultNow(),
});

export const tradingSignals = pgTable("trading_signals", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  type: text("type").notNull(), // 'CALL' or 'PUT'
  strategy: text("strategy").notNull(),
  confidence: decimal("confidence", { precision: 5, scale: 2 }).notNull(),
  entryPrice: decimal("entry_price", { precision: 10, scale: 5 }).notNull(),
  takeProfit: decimal("take_profit", { precision: 10, scale: 5 }).notNull(),
  stopLoss: decimal("stop_loss", { precision: 10, scale: 5 }).notNull(),
  reasoning: text("reasoning").notNull(),
  timeframe: text("timeframe").notNull(),
  marketCondition: text("market_condition").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  isActive: boolean("is_active").notNull().default(true),
});

export const trades = pgTable("trades", {
  id: serial("id").primaryKey(),
  signalId: integer("signal_id").references(() => tradingSignals.id),
  symbol: text("symbol").notNull(),
  type: text("type").notNull(), // 'CALL' or 'PUT'
  entryPrice: decimal("entry_price", { precision: 10, scale: 5 }).notNull(),
  takeProfit: decimal("take_profit", { precision: 10, scale: 5 }).notNull(),
  stopLoss: decimal("stop_loss", { precision: 10, scale: 5 }).notNull(),
  exitPrice: decimal("exit_price", { precision: 10, scale: 5 }),
  status: text("status").notNull().default('ACTIVE'), // 'ACTIVE', 'CLOSED', 'CANCELLED'
  strategy: text("strategy").notNull(),
  profitLoss: decimal("profit_loss", { precision: 10, scale: 2 }),
  entryTime: timestamp("entry_time").defaultNow(),
  exitTime: timestamp("exit_time"),
  notes: text("notes"),
});

export const marketAnalysis = pgTable("market_analysis", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  timeframe: text("timeframe").notNull(),
  condition: text("condition").notNull(), // 'TRENDING', 'RANGING', 'SIDEWAYS'
  volatility: text("volatility").notNull(), // 'LOW', 'MODERATE', 'HIGH'
  trend: text("trend"), // 'BULLISH', 'BEARISH', 'NEUTRAL'
  strength: decimal("strength", { precision: 5, scale: 2 }),
  priceData: json("price_data"), // Store recent price data
  indicators: json("indicators"), // Store calculated indicators
  createdAt: timestamp("created_at").defaultNow(),
});

export const priceHistory = pgTable("price_history", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  price: decimal("price", { precision: 10, scale: 5 }).notNull(),
  timestamp: timestamp("timestamp").notNull(),
  volume: decimal("volume", { precision: 15, scale: 2 }),
  source: text("source").notNull().default('deriv'),
});

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertSymbolSchema = createInsertSchema(symbols).omit({
  id: true,
  lastUpdated: true,
});

export const insertTradingSignalSchema = createInsertSchema(tradingSignals).omit({
  id: true,
  createdAt: true,
});

export const insertTradeSchema = createInsertSchema(trades).omit({
  id: true,
  entryTime: true,
});

export const insertMarketAnalysisSchema = createInsertSchema(marketAnalysis).omit({
  id: true,
  createdAt: true,
});

export const insertPriceHistorySchema = createInsertSchema(priceHistory).omit({
  id: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type Symbol = typeof symbols.$inferSelect;
export type InsertSymbol = z.infer<typeof insertSymbolSchema>;

export type TradingSignal = typeof tradingSignals.$inferSelect;
export type InsertTradingSignal = z.infer<typeof insertTradingSignalSchema>;

export type Trade = typeof trades.$inferSelect;
export type InsertTrade = z.infer<typeof insertTradeSchema>;

export type MarketAnalysis = typeof marketAnalysis.$inferSelect;
export type InsertMarketAnalysis = z.infer<typeof insertMarketAnalysisSchema>;

export type PriceHistory = typeof priceHistory.$inferSelect;
export type InsertPriceHistory = z.infer<typeof insertPriceHistorySchema>;
