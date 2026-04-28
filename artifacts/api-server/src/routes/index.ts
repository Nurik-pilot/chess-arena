import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import gamesRouter from "./games";
import analysisRouter from "./analysis";
import leaderboardRouter from "./leaderboard";
import roomsRouter from "./rooms";

const router: IRouter = Router();

router.use("/healthz", healthRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/games", gamesRouter);
router.use("/games", analysisRouter);
router.use("/leaderboard", leaderboardRouter);
router.use("/rooms", roomsRouter);

export default router;
