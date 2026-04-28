import { Router } from "express";
import { db, usersTable, gamesTable } from "@workspace/db";
import { eq, and, or, desc } from "drizzle-orm";
import { UpdateUserSkinBody } from "@workspace/api-zod";

const router = Router();

async function getSessionUser(req: any) {
  const token = req.cookies?.session;
  if (!token) return null;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.sessionToken, token)).limit(1);
  return user ?? null;
}

router.get("/:userId", async (req, res) => {
  const userId = parseInt(req.params.userId);
  if (isNaN(userId)) return res.status(400).json({ error: "Invalid userId" });
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) return res.status(404).json({ error: "User not found" });
  const winRate = user.gamesPlayed > 0 ? (user.wins / user.gamesPlayed) * 100 : 0;
  return res.json({
    id: user.id,
    username: user.username,
    city: user.city ?? null,
    country: user.country ?? null,
    elo: user.elo,
    isPro: user.isPro,
    activeSkin: user.activeSkin,
    gamesPlayed: user.gamesPlayed,
    wins: user.wins,
    losses: user.losses,
    draws: user.draws,
    winRate: Math.round(winRate * 10) / 10,
    createdAt: user.createdAt.toISOString(),
  });
});

router.get("/:userId/stats", async (req, res) => {
  const userId = parseInt(req.params.userId);
  if (isNaN(userId)) return res.status(400).json({ error: "Invalid userId" });
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) return res.status(404).json({ error: "User not found" });

  const recentGames = await db
    .select()
    .from(gamesTable)
    .where(
      and(
        or(eq(gamesTable.whitePlayerId, userId), eq(gamesTable.blackPlayerId, userId)),
        eq(gamesTable.status, "completed")
      )
    )
    .orderBy(desc(gamesTable.createdAt))
    .limit(10);

  const winRate = user.gamesPlayed > 0 ? (user.wins / user.gamesPlayed) * 100 : 0;

  return res.json({
    userId: user.id,
    elo: user.elo,
    eloChange30d: 0,
    gamesPlayed: user.gamesPlayed,
    wins: user.wins,
    losses: user.losses,
    draws: user.draws,
    winRate: Math.round(winRate * 10) / 10,
    avgGameLength: 25,
    longestWinStreak: user.longestWinStreak,
    currentStreak: user.currentStreak,
    favoriteOpening: null,
    recentGames: recentGames.map((g) => ({
      id: g.id,
      whiteUsername: g.whiteUsername ?? null,
      blackUsername: g.blackUsername ?? null,
      result: g.result ?? null,
      gameType: g.gameType,
      moveCount: g.moveCount,
      createdAt: g.createdAt.toISOString(),
    })),
  });
});

router.put("/me/skin", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Not authenticated" });
  const parsed = UpdateUserSkinBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });
  const { skin } = parsed.data;
  if (skin === "gold" && !user.isPro) {
    return res.status(403).json({ error: "Pro subscription required" });
  }
  const validSkins = ["classic", "neon", "wood", "crystal", "gold"];
  if (!validSkins.includes(skin)) return res.status(400).json({ error: "Invalid skin" });
  const [updated] = await db.update(usersTable).set({ activeSkin: skin }).where(eq(usersTable.id, user.id)).returning();
  return res.json({
    id: updated.id,
    username: updated.username,
    email: updated.email ?? null,
    city: updated.city ?? null,
    country: updated.country ?? null,
    elo: updated.elo,
    isGuest: updated.isGuest,
    isPro: updated.isPro,
    activeSkin: updated.activeSkin,
    unlockedSkins: updated.unlockedSkins,
    gamesPlayed: updated.gamesPlayed,
    wins: updated.wins,
    losses: updated.losses,
    draws: updated.draws,
    createdAt: updated.createdAt.toISOString(),
  });
});

export default router;
