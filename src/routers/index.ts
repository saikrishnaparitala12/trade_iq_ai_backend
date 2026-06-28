import { Router } from "express";

import authRouter from "./authRouter";
import userRouter from "./userRouter";
import planRouter from "./planRouter";
import signalRouter from "./signalRouter";
import tradeRouter from "./tradeRouter";
import subscriptionRouter from "./subscriptionRouter";
import watchlistItemRouter from "./watchlistItemRouter";
import referralEarningRouter from "./referralEarningRouter";
import analyticsRouter from "./analyticsRouter";
import calculatorRouter from "./calculatorRouter";
import leaderboardRouter from "./leaderboardRouter";
import adminRouter from "./adminRouter";
import paymentRouter from "./paymentRouter";
import twoFARouter from "./twoFARouter";
import paymentConfigRouter from "./paymentConfigRouter";
import notificationRouter from "./notificationRouter";

const router = Router();
router.get("/", (_req, res) => {
    res.send("Welcome to the TradeIQ AI Backend!");
});
router.use("/auth", authRouter);
router.use("/users", userRouter);
router.use("/plans", planRouter);
router.use("/signals", signalRouter);
router.use("/trades", tradeRouter);
router.use("/subscriptions", subscriptionRouter);
router.use("/watchlist", watchlistItemRouter);
router.use("/referrals", referralEarningRouter);
router.use("/analytics", analyticsRouter);
router.use("/calculator", calculatorRouter);
router.use("/leaderboard", leaderboardRouter);
router.use("/admin", adminRouter);
router.use("/payment", paymentRouter);
router.use("/2fa", twoFARouter);
router.use("/payment-config", paymentConfigRouter);
router.use("/notifications", notificationRouter);

export default router;


