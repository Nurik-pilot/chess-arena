import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { db, roomsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateRoomBody } from "@workspace/api-zod";

const router = Router();

async function getSessionUser(req: any) {
  const token = req.cookies?.session;
  if (!token) return null;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.sessionToken, token)).limit(1);
  return user ?? null;
}

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function roomToResponse(r: typeof roomsTable.$inferSelect) {
  return {
    id: r.id,
    code: r.code,
    hostId: r.hostId ?? null,
    guestId: r.guestId ?? null,
    hostUsername: r.hostUsername ?? null,
    guestUsername: r.guestUsername ?? null,
    status: r.status,
    gameId: r.gameId ?? null,
    createdAt: r.createdAt.toISOString(),
  };
}

router.post("/create", async (req, res) => {
  const user = await getSessionUser(req);
  const parsed = CreateRoomBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid body" });
  const { hostColor } = parsed.data;
  const code = generateRoomCode();
  const roomId = uuidv4();
  const [room] = await db.insert(roomsTable).values({
    id: roomId,
    code,
    hostId: user?.id ?? null,
    hostUsername: user?.username ?? null,
    hostColor: hostColor === "random" ? (Math.random() > 0.5 ? "white" : "black") : hostColor,
    status: "waiting",
  }).returning();
  return res.status(201).json(roomToResponse(room));
});

router.get("/:roomCode", async (req, res) => {
  const { roomCode } = req.params;
  const [room] = await db.select().from(roomsTable).where(eq(roomsTable.code, roomCode)).limit(1);
  if (!room) return res.status(404).json({ error: "Room not found" });
  return res.json(roomToResponse(room));
});

export default router;
