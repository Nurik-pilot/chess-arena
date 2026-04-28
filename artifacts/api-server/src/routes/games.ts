import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { db, gamesTable, usersTable } from "@workspace/db";
import { eq, or, and, desc } from "drizzle-orm";
import { CreateGameBody, AddMoveBody } from "@workspace/api-zod";

const router = Router();

async function getSessionUser(req: any) {
  const token = req.cookies?.session;
  if (!token) return null;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.sessionToken, token)).limit(1);
  return user ?? null;
}

function gameToResponse(g: typeof gamesTable.$inferSelect) {
  return {
    id: g.id,
    whitePlayerId: g.whitePlayerId ?? null,
    blackPlayerId: g.blackPlayerId ?? null,
    whiteUsername: g.whiteUsername ?? null,
    blackUsername: g.blackUsername ?? null,
    pgn: g.pgn,
    fen: g.fen,
    status: g.status,
    result: g.result ?? null,
    gameType: g.gameType,
    aiDifficulty: g.aiDifficulty ?? null,
    roomCode: g.roomCode ?? null,
    moveCount: g.moveCount,
    analysisStatus: g.analysisStatus ?? null,
    createdAt: g.createdAt.toISOString(),
    updatedAt: g.updatedAt.toISOString(),
  };
}

router.get("/", async (req, res) => {
  const userId = req.query.userId ? parseInt(req.query.userId as string) : null;
  const limit = parseInt((req.query.limit as string) ?? "20");
  const offset = parseInt((req.query.offset as string) ?? "0");

  let query = db.select().from(gamesTable).orderBy(desc(gamesTable.createdAt)).limit(limit).offset(offset);

  if (userId) {
    const games = await db
      .select()
      .from(gamesTable)
      .where(or(eq(gamesTable.whitePlayerId, userId), eq(gamesTable.blackPlayerId, userId)))
      .orderBy(desc(gamesTable.createdAt))
      .limit(limit)
      .offset(offset);
    return res.json({
      games: games.map((g) => ({
        id: g.id,
        whiteUsername: g.whiteUsername ?? null,
        blackUsername: g.blackUsername ?? null,
        result: g.result ?? null,
        gameType: g.gameType,
        moveCount: g.moveCount,
        createdAt: g.createdAt.toISOString(),
      })),
      total: games.length,
    });
  }

  const games = await query;
  return res.json({
    games: games.map((g) => ({
      id: g.id,
      whiteUsername: g.whiteUsername ?? null,
      blackUsername: g.blackUsername ?? null,
      result: g.result ?? null,
      gameType: g.gameType,
      moveCount: g.moveCount,
      createdAt: g.createdAt.toISOString(),
    })),
    total: games.length,
  });
});

router.post("/", async (req, res) => {
  const user = await getSessionUser(req);
  const parsed = CreateGameBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });
  const { gameType, aiDifficulty, roomCode } = parsed.data;
  const gameId = uuidv4();

  const isWhite = Math.random() > 0.5;
  const [game] = await db.insert(gamesTable).values({
    id: gameId,
    whitePlayerId: user ? (isWhite ? user.id : null) : null,
    blackPlayerId: user ? (isWhite ? null : user.id) : null,
    whiteUsername: user ? (isWhite ? user.username : "AI") : null,
    blackUsername: user ? (isWhite ? "AI" : user.username) : null,
    gameType,
    aiDifficulty: aiDifficulty ?? null,
    roomCode: roomCode ?? null,
    status: "active",
  }).returning();
  return res.status(201).json(gameToResponse(game));
});

router.get("/:gameId", async (req, res) => {
  const { gameId } = req.params;
  const [game] = await db.select().from(gamesTable).where(eq(gamesTable.id, gameId)).limit(1);
  if (!game) return res.status(404).json({ error: "Game not found" });
  return res.json(gameToResponse(game));
});

router.post("/:gameId/moves", async (req, res) => {
  const { gameId } = req.params;
  const parsed = AddMoveBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });
  const { fen, pgn } = parsed.data;
  const [game] = await db.select().from(gamesTable).where(eq(gamesTable.id, gameId)).limit(1);
  if (!game) return res.status(404).json({ error: "Game not found" });
  const [updated] = await db
    .update(gamesTable)
    .set({
      fen,
      pgn,
      moveCount: game.moveCount + 1,
      updatedAt: new Date(),
    })
    .where(eq(gamesTable.id, gameId))
    .returning();
  return res.json(gameToResponse(updated));
});

router.post("/:gameId/resign", async (req, res) => {
  const { gameId } = req.params;
  const user = await getSessionUser(req);
  const [game] = await db.select().from(gamesTable).where(eq(gamesTable.id, gameId)).limit(1);
  if (!game) return res.status(404).json({ error: "Game not found" });
  let result: string = "draw";
  if (user) {
    result = game.whitePlayerId === user.id ? "black" : "white";
  }
  const [updated] = await db
    .update(gamesTable)
    .set({ status: "completed", result, updatedAt: new Date() })
    .where(eq(gamesTable.id, gameId))
    .returning();

  if (user && updated.status === "completed") {
    const isWinner = (result === "white" && updated.whitePlayerId === user.id) ||
                     (result === "black" && updated.blackPlayerId === user.id);
    const isDraw = result === "draw";
    const eloDelta = isWinner ? 10 : isDraw ? 0 : -10;
    await db.update(usersTable).set({
      gamesPlayed: user.gamesPlayed + 1,
      wins: isWinner ? user.wins + 1 : user.wins,
      losses: !isWinner && !isDraw ? user.losses + 1 : user.losses,
      draws: isDraw ? user.draws + 1 : user.draws,
      elo: Math.max(100, user.elo + eloDelta),
    }).where(eq(usersTable.id, user.id));
  }
  return res.json(gameToResponse(updated));
});

export default router;
