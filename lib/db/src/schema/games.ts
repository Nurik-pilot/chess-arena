import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const gamesTable = pgTable("games", {
  id: text("id").primaryKey(),
  whitePlayerId: integer("white_player_id"),
  blackPlayerId: integer("black_player_id"),
  whiteUsername: text("white_username"),
  blackUsername: text("black_username"),
  pgn: text("pgn").notNull().default(""),
  fen: text("fen").notNull().default("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"),
  status: text("status").notNull().default("active"),
  result: text("result"),
  gameType: text("game_type").notNull().default("vs_ai"),
  aiDifficulty: integer("ai_difficulty"),
  roomCode: text("room_code"),
  moveCount: integer("move_count").notNull().default(0),
  analysisStatus: text("analysis_status"),
  analysisData: text("analysis_data"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertGameSchema = createInsertSchema(gamesTable).omit({ createdAt: true, updatedAt: true });
export type InsertGame = z.infer<typeof insertGameSchema>;
export type Game = typeof gamesTable.$inferSelect;
