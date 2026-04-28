import { Router } from "express";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { RegisterBody, LoginBody, CreateGuestSessionBody } from "@workspace/api-zod";

const router = Router();

function userToResponse(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    username: user.username,
    email: user.email ?? null,
    city: user.city ?? null,
    country: user.country ?? null,
    elo: user.elo,
    isGuest: user.isGuest,
    isPro: user.isPro,
    activeSkin: user.activeSkin,
    unlockedSkins: user.unlockedSkins,
    gamesPlayed: user.gamesPlayed,
    wins: user.wins,
    losses: user.losses,
    draws: user.draws,
    createdAt: user.createdAt.toISOString(),
  };
}

router.get("/me", async (req, res) => {
  const token = req.cookies?.session;
  if (!token) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.sessionToken, token)).limit(1);
  if (!user) {
    return res.status(401).json({ error: "Session expired" });
  }
  return res.json(userToResponse(user));
});

router.post("/guest", async (req, res) => {
  const parsed = CreateGuestSessionBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid body" });
  }
  const { username, city, country } = parsed.data;
  const token = uuidv4();
  const guestUsername = username + "_" + Math.floor(Math.random() * 10000);
  const [user] = await db.insert(usersTable).values({
    username: guestUsername,
    isGuest: true,
    city: city ?? null,
    country: country ?? null,
    sessionToken: token,
    unlockedSkins: ["classic", "neon", "wood", "crystal"],
  }).returning();
  res.cookie("session", token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000, sameSite: "lax" });
  return res.json(userToResponse(user));
});

router.post("/register", async (req, res) => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid body" });
  }
  const { username, email, password, city, country } = parsed.data;
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing.length > 0) {
    return res.status(400).json({ error: "Email already in use" });
  }
  const existingUsername = await db.select().from(usersTable).where(eq(usersTable.username, username)).limit(1);
  if (existingUsername.length > 0) {
    return res.status(400).json({ error: "Username already taken" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const token = uuidv4();
  const [user] = await db.insert(usersTable).values({
    username,
    email,
    passwordHash,
    city: city ?? null,
    country: country ?? null,
    sessionToken: token,
    unlockedSkins: ["classic", "neon", "wood", "crystal"],
  }).returning();
  res.cookie("session", token, { httpOnly: true, maxAge: 30 * 24 * 60 * 60 * 1000, sameSite: "lax" });
  return res.status(201).json(userToResponse(user));
});

router.post("/login", async (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid body" });
  }
  const { email, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = uuidv4();
  const [updated] = await db.update(usersTable).set({ sessionToken: token }).where(eq(usersTable.id, user.id)).returning();
  res.cookie("session", token, { httpOnly: true, maxAge: 30 * 24 * 60 * 60 * 1000, sameSite: "lax" });
  return res.json(userToResponse(updated));
});

router.post("/logout", async (req, res) => {
  const token = req.cookies?.session;
  if (token) {
    await db.update(usersTable).set({ sessionToken: null }).where(eq(usersTable.sessionToken, token));
  }
  res.clearCookie("session");
  return res.json({ message: "Logged out" });
});

export default router;
