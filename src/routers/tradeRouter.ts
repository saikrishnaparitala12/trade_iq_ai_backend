import { Router } from "express";
import { handleRequest, HttpError } from "../utils/responseHandler";
import { TradeService } from "../services/TradeService";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();
const tradeService = new TradeService();

router.get(
    "/",
    authMiddleware,
    handleRequest(async (req: any) => {
        const page = Number(req.query.page) || 1;
        const pageSize = Number(req.query.limit) || Number(req.query.pageSize) || 100;
        const result = await tradeService.getTradesByUserId(req.user.userId, page, pageSize);
        return result.data;
    })
);

router.post(
    "/",
    authMiddleware,
    handleRequest(async (req: any) => {
        // Free plan: max 4 journal entries
        const { Subscription } = await import("../models/Subscription");
        const { Plan } = await import("../models/Plan");
        const sub = await Subscription.findOne({ where: { userId: req.user.userId } as any, include: [{ model: Plan, as: "plan" }] as any });
        const tier = (sub as any)?.plan?.tier ?? "STARTER";
        const isFreePlan = tier === "STARTER" && (sub as any)?.status !== "ACTIVE";
        if (isFreePlan) {
            const count = await (await import("../models/Trade")).Trade.count({ where: { userId: req.user.userId } as any });
            if (count >= 4) throw new HttpError("Free plan allows up to 4 trade journal entries. Upgrade to add more.", 403);
        }
        const trade = await tradeService.createTrade({
            ...req.body,
            userId: req.user.userId,
            date: new Date(req.body.date || Date.now()),
        });
        return trade;
    })
);

router.get(
    "/:id",
    authMiddleware,
    handleRequest(async (req) => {
        return await tradeService.getTradeById(req.params.id as any);
    })
);

router.patch(
    "/:id",
    authMiddleware,
    handleRequest(async (req) => {
        return await tradeService.updateTrade(req.params.id as any, req.body);
    })
);

router.delete(
    "/:id",
    authMiddleware,
    handleRequest(async (req) => {
        return await tradeService.deleteTrade(req.params.id as any);
    })
);

export default router;
