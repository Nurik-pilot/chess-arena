import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const roomsTable = pgTable("rooms", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  hostId: integer("host_id"),
  guestId: integer("guest_id"),
  hostUsername: text("host_username"),
  guestUsername: text("guest_username"),
  status: text("status").notNull().default("waiting"),
  gameId: text("game_id"),
  hostColor: text("host_color").notNull().default("white"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertRoomSchema = createInsertSchema(roomsTable).omit({ createdAt: true });
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof roomsTable.$inferSelect;
