import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { authMiddleware } from "../middleware/authMiddleware";
import { subscriptionMiddleware } from "../middleware/subscriptionMiddleware";
import { AnalyticsService } from "../services/AnalyticsService";

const router = Router();

const analyticsService =
    new AnalyticsService();

router.get(
    "/overview",
    authMiddleware,
    handleRequest(async (req: any) => {

        return await analyticsService
            .getOverview(
                req.user.userId
            );
    })
);

router.get(
    "/equity-curve",
    authMiddleware,
    handleRequest(async (req: any) => {

        return await analyticsService
            .getEquityCurve(
                req.user.userId
            );
    })
);

router.get(
    "/monthly-returns",
    authMiddleware,
    handleRequest(async (req: any) => {

        return await analyticsService
            .getMonthlyReturns(
                req.user.userId
            );
    })
);

router.get(
    "/win-loss",
    authMiddleware,
    handleRequest(async (req: any) => {

        return await analyticsService
            .getWinLossStats(
                req.user.userId
            );
    })
);

export default router;