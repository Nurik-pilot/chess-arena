import { Router } from "express";
import { db, usersTable, gamesTable } from "@workspace/db";
import { desc, sql, count } from "drizzle-orm";

const router = Router();

router.get("/global", async (req, res) => {
  const limit = Math.min(parseInt((req.query.limit as string) ?? "50"), 100);
  const users = await db
    .select()
    .from(usersTable)
    .orderBy(desc(usersTable.elo))
    .limit(limit);

  const entries = users.map((u, i) => ({
    rank: i + 1,
    userId: u.id,
    username: u.username,
    elo: u.elo,
    city: u.city ?? null,
    country: u.country ?? null,
    wins: u.wins,
    gamesPlayed: u.gamesPlayed,
    isPro: u.isPro,
    activeSkin: u.activeSkin,
  }));

  return res.json({ entries, total: entries.length });
});

router.get("/cities", async (req, res) => {
  const city = req.query.city as string | undefined;

  const allUsersWithCity = await db
    .select()
    .from(usersTable)
    .orderBy(desc(usersTable.elo));

  const citiesSet = new Set<string>();
  allUsersWithCity.forEach((u) => { if (u.city) citiesSet.add(u.city); });
  const cities = Array.from(citiesSet).slice(0, 20);

  let filtered = allUsersWithCity;
  if (city) {
    filtered = allUsersWithCity.filter((u) => u.city?.toLowerCase() === city.toLowerCase());
  }

  const entries = filtered.map((u, i) => ({
    rank: i + 1,
    userId: u.id,
    username: u.username,
    elo: u.elo,
    city: u.city ?? null,
    country: u.country ?? null,
    wins: u.wins,
    gamesPlayed: u.gamesPlayed,
    isPro: u.isPro,
    activeSkin: u.activeSkin,
  }));

  return res.json({ city: city ?? null, entries, cities });
});

router.get("/stats", async (req, res) => {
  const [userCountResult] = await db.select({ count: count() }).from(usersTable);
  const [gameCountResult] = await db.select({ count: count() }).from(gamesTable);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayGames = await db
    .select({ count: count() })
    .from(gamesTable)
    .where(sql`${gamesTable.createdAt} >= ${today}`);

  const allUsers = await db.select({ city: usersTable.city, elo: usersTable.elo }).from(usersTable);
  const cityElos: Record<string, { total: number; count: number }> = {};
  allUsers.forEach((u) => {
    if (u.city) {
      if (!cityElos[u.city]) cityElos[u.city] = { total: 0, count: 0 };
      cityElos[u.city].total += u.elo;
      cityElos[u.city].count += 1;
    }
  });
  let topCity: string | null = null;
  let topAvgElo = 0;
  for (const [city, data] of Object.entries(cityElos)) {
    const avg = data.total / data.count;
    if (avg > topAvgElo) { topAvgElo = avg; topCity = city; }
  }

  const totalElo = allUsers.reduce((s, u) => s + u.elo, 0);
  const avgElo = allUsers.length > 0 ? Math.round(totalElo / allUsers.length) : 1200;

  return res.json({
    totalPlayers: userCountResult.count,
    totalGames: gameCountResult.count,
    topCity,
    avgElo,
    gamesPlayedToday: todayGames[0]?.count ?? 0,
  });
});

export default router;
