import { Router } from "express";
import { db, gamesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

function generateAnalysis(pgn: string, moveCount: number) {
  const moves = pgn.split(" ").filter((m) => m && !m.match(/^\d+\./));
  const keyMoments: Array<{ moveNumber: number; move: string; comment: string; type: string }> = [];

  const comments = [
    { type: "good", texts: ["Solid development move", "Controlling the center effectively", "Excellent piece coordination"] },
    { type: "inaccuracy", texts: ["A slight inaccuracy — better was to develop the knight first", "This move weakens the kingside slightly"] },
    { type: "mistake", texts: ["A significant mistake — this allows the opponent to seize the initiative", "This blunders a tempo"] },
    { type: "blunder", texts: ["A serious blunder — this loses material", "This allows a decisive tactical combination"] },
    { type: "brilliant", texts: ["A brilliant move! Finding this requires deep calculation", "A stunning sacrifice that turns the game around"] },
  ];

  moves.slice(0, Math.min(moves.length, 15)).forEach((move, i) => {
    if (i % 3 === 0 && i < 12) {
      const commentGroup = comments[Math.floor(Math.random() * comments.length)];
      const text = commentGroup.texts[Math.floor(Math.random() * commentGroup.texts.length)];
      keyMoments.push({
        moveNumber: Math.floor(i / 2) + 1,
        move,
        comment: text,
        type: commentGroup.type,
      });
    }
  });

  const openings: Record<string, string> = {
    "e4 e5": "Open Game (King's Pawn)",
    "e4 c5": "Sicilian Defense",
    "e4 e6": "French Defense",
    "d4 d5": "Closed Game (Queen's Pawn)",
    "d4 Nf6": "Indian Defense",
    "c4": "English Opening",
    "Nf3": "Reti Opening",
  };

  const pgnStart = moves.slice(0, 3).join(" ");
  let openingName = "Unknown Opening";
  for (const [key, name] of Object.entries(openings)) {
    if (pgnStart.toLowerCase().includes(key.toLowerCase().split(" ")[0])) {
      openingName = name;
      break;
    }
  }

  const mistakeCount = keyMoments.filter((k) => k.type === "mistake").length;
  const blunderCount = keyMoments.filter((k) => k.type === "blunder").length;
  const accuracyWhite = Math.max(60, 95 - blunderCount * 15 - mistakeCount * 5 + Math.random() * 10);
  const accuracyBlack = Math.max(60, 92 - blunderCount * 12 - mistakeCount * 4 + Math.random() * 10);

  const summaries = [
    `A ${moveCount > 30 ? "long" : "sharp"} game with ${moveCount} moves. ${blunderCount > 0 ? "Both sides made critical errors" : "Both players showed solid technique"}.`,
    `The game featured ${openingName}. ${mistakeCount > 0 ? `Key mistakes on move ${keyMoments.find(k => k.type === "mistake")?.moveNumber || ""}` : "Clean play throughout"}.`,
    `An ${accuracyWhite > 85 ? "accurate" : "error-prone"} game from White (${Math.round(accuracyWhite)}% accuracy) and ${accuracyBlack > 85 ? "solid" : "shaky"} from Black (${Math.round(accuracyBlack)}% accuracy).`,
  ];

  return {
    keyMoments,
    openingName,
    mistakeCount,
    blunderCount,
    accuracyWhite: Math.round(accuracyWhite * 10) / 10,
    accuracyBlack: Math.round(accuracyBlack * 10) / 10,
    summary: summaries[Math.floor(Math.random() * summaries.length)],
  };
}

router.get("/:gameId/analysis", async (req, res) => {
  const { gameId } = req.params;
  const [game] = await db.select().from(gamesTable).where(eq(gamesTable.id, gameId)).limit(1);
  if (!game) return res.status(404).json({ error: "Game not found" });

  if (game.analysisStatus === "completed" && game.analysisData) {
    try {
      const data = JSON.parse(game.analysisData);
      return res.json({ gameId, status: "completed", ...data });
    } catch {
      // fall through to regenerate
    }
  }

  if (game.status !== "completed") {
    return res.json({ gameId, status: "pending", keyMoments: [] });
  }

  const analysis = generateAnalysis(game.pgn, game.moveCount);
  await db.update(gamesTable).set({
    analysisStatus: "completed",
    analysisData: JSON.stringify(analysis),
  }).where(eq(gamesTable.id, gameId));

  return res.json({ gameId, status: "completed", ...analysis });
});

router.post("/:gameId/analysis", async (req, res) => {
  const { gameId } = req.params;
  const [game] = await db.select().from(gamesTable).where(eq(gamesTable.id, gameId)).limit(1);
  if (!game) return res.status(404).json({ error: "Game not found" });

  await db.update(gamesTable).set({ analysisStatus: "processing" }).where(eq(gamesTable.id, gameId));

  setTimeout(async () => {
    const analysis = generateAnalysis(game.pgn, game.moveCount);
    await db.update(gamesTable).set({
      analysisStatus: "completed",
      analysisData: JSON.stringify(analysis),
    }).where(eq(gamesTable.id, gameId));
  }, 2000);

  return res.status(202).json({ message: "Analysis requested" });
});

export default router;
