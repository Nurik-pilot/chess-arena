import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  city: text("city"),
  country: text("country"),
  elo: integer("elo").notNull().default(1200),
  isGuest: boolean("is_guest").notNull().default(false),
  isPro: boolean("is_pro").notNull().default(false),
  activeSkin: text("active_skin").notNull().default("classic"),
  unlockedSkins: text("unlocked_skins").array().notNull().default(["classic", "neon", "wood", "crystal"]),
  gamesPlayed: integer("games_played").notNull().default(0),
  wins: integer("wins").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  draws: integer("draws").notNull().default(0),
  currentStreak: integer("current_streak").notNull().default(0),
  longestWinStreak: integer("longest_win_streak").notNull().default(0),
  sessionToken: text("session_token"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
