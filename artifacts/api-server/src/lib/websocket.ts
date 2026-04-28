import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage } from "http";
import { Server } from "http";
import { db, gamesTable, roomsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";
import { logger } from "./logger";

interface Client {
  ws: WebSocket;
  userId?: number;
  username?: string;
  roomCode?: string;
  gameId?: string;
}

const clients = new Map<WebSocket, Client>();
const roomClients = new Map<string, Set<WebSocket>>();

function broadcast(roomCode: string, message: object, excludeWs?: WebSocket) {
  const room = roomClients.get(roomCode);
  if (!room) return;
  const data = JSON.stringify(message);
  room.forEach((ws) => {
    if (ws !== excludeWs && ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  });
}

function sendTo(ws: WebSocket, message: object) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

export function setupWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
    const client: Client = { ws };
    clients.set(ws, client);

    ws.on("message", async (data) => {
      try {
        const msg = JSON.parse(data.toString());

        if (msg.type === "join") {
          const { roomCode, userId, username } = msg;
          client.roomCode = roomCode;
          client.userId = userId;
          client.username = username;

          if (!roomClients.has(roomCode)) {
            roomClients.set(roomCode, new Set());
          }
          roomClients.get(roomCode)!.add(ws);

          const [room] = await db.select().from(roomsTable).where(eq(roomsTable.code, roomCode)).limit(1);
          if (!room) {
            sendTo(ws, { type: "error", message: "Room not found" });
            return;
          }

          if (room.status === "waiting" && room.hostId !== userId) {
            const [updatedRoom] = await db
              .update(roomsTable)
              .set({ guestId: userId, guestUsername: username, status: "active" })
              .where(eq(roomsTable.code, roomCode))
              .returning();

            const gameId = uuidv4();
            const hostIsWhite = updatedRoom.hostColor === "white";
            const [game] = await db.insert(gamesTable).values({
              id: gameId,
              whitePlayerId: hostIsWhite ? updatedRoom.hostId : userId ?? null,
              blackPlayerId: hostIsWhite ? userId ?? null : updatedRoom.hostId,
              whiteUsername: hostIsWhite ? updatedRoom.hostUsername : username,
              blackUsername: hostIsWhite ? username : updatedRoom.hostUsername,
              gameType: "vs_human",
              roomCode,
              status: "active",
            }).returning();

            await db.update(roomsTable).set({ gameId }).where(eq(roomsTable.code, roomCode));

            broadcast(roomCode, {
              type: "gameStart",
              gameId: game.id,
              whiteId: game.whitePlayerId,
              blackId: game.blackPlayerId,
              whiteUsername: game.whiteUsername,
              blackUsername: game.blackUsername,
            });
          } else {
            sendTo(ws, { type: "joined", room: { id: room.id, code: room.code, status: room.status, gameId: room.gameId } });
          }
        }

        if (msg.type === "move") {
          const { gameId, move } = msg;
          client.gameId = gameId;
          const roomCode = client.roomCode;
          if (roomCode) {
            broadcast(roomCode, { type: "move", gameId, move, playerId: client.userId }, ws);
          }

          const [game] = await db.select().from(gamesTable).where(eq(gamesTable.id, gameId)).limit(1);
          if (game) {
            await db.update(gamesTable).set({
              moveCount: game.moveCount + 1,
              fen: move.fen ?? game.fen,
              pgn: move.pgn ?? game.pgn,
              updatedAt: new Date(),
            }).where(eq(gamesTable.id, gameId));
          }
        }

        if (msg.type === "gameOver") {
          const { gameId, result } = msg;
          const roomCode = client.roomCode;
          if (roomCode) {
            broadcast(roomCode, { type: "gameOver", gameId, result }, ws);
          }
          await db.update(gamesTable).set({ status: "completed", result, updatedAt: new Date() }).where(eq(gamesTable.id, gameId));
        }

        if (msg.type === "ping") {
          sendTo(ws, { type: "pong" });
        }
      } catch (err) {
        logger.error({ err }, "WebSocket message error");
      }
    });

    ws.on("close", () => {
      const client = clients.get(ws);
      if (client?.roomCode) {
        const room = roomClients.get(client.roomCode);
        if (room) {
          room.delete(ws);
          if (room.size === 0) roomClients.delete(client.roomCode);
          else {
            broadcast(client.roomCode, { type: "playerDisconnected", userId: client.userId });
          }
        }
      }
      clients.delete(ws);
    });

    ws.on("error", (err) => {
      logger.error({ err }, "WebSocket error");
    });

    sendTo(ws, { type: "connected" });
  });

  logger.info("WebSocket server started on /ws");
  return wss;
}
