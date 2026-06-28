import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";
import { UserService } from "../services/UserService";
import { SignalService } from "../services/SignalService";
import { SubscriptionService } from "../services/SubscriptionService";
import { Trade } from "../models/Trade";
import { Signal } from "../models/Signal";
import { User } from "../models/User";
import { Subscription } from "../models/Subscription";
import { Plan } from "../models/Plan";

const router = Router();
const userService = new UserService();
const signalService = new SignalService();
const subscriptionService = new SubscriptionService();

router.get("/users", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.limit) || Number(req.query.pageSize) || 100;
    const result = await userService.getAllUsers(page, pageSize);
    return result.data;
}));

router.patch("/users/:id", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    return await userService.updateUser(req.params.id as any, req.body);
}));

router.delete("/users/:id", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    return await userService.deleteUser(req.params.id as any);
}));

router.get("/subscriptions", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 100;
    const offset = (page - 1) * pageSize;
    const subs = await Subscription.findAll({
        include: [{ model: Plan, as: "plan" }] as any,
        offset,
        limit: pageSize,
        order: [["createdAt", "DESC"]],
    });
    return subs;
}));

router.get("/signals", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 100;
    const result = await signalService.getAllSignals(page, pageSize);
    return result.data.map((s: any) => ({ ...s.toJSON() }));
}));

router.get("/analytics/kpis", authMiddleware, adminMiddleware, handleRequest(async () => {
    const [users, activeSubs, signals, trades] = await Promise.all([
        User.count(),
        Subscription.count({ where: { status: "ACTIVE" } as any }),
        Signal.count(),
        Trade.count(),
    ]);
    return { users, activeSubs, signals, trades };
}));

router.get("/analytics/revenue", authMiddleware, adminMiddleware, handleRequest(async () => {
    const subs = await Subscription.findAll({
        include: [{ model: Plan, as: "plan" }] as any,
        where: { status: "ACTIVE" } as any,
    });
    const monthMap: Record<string, number> = {};
    subs.forEach((sub: any) => {
        const month = new Date(sub.createdAt).toISOString().slice(0, 7);
        const monthly = sub.plan ? Number((sub.plan as any).priceMonthly) : 0;
        monthMap[month] = (monthMap[month] || 0) + monthly;
    });
    return Object.entries(monthMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, mrr]) => ({ month, mrr }));
}));

export default router;
