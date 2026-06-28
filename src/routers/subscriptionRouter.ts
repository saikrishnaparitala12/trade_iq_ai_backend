import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { SubscriptionService } from "../services/SubscriptionService";
import { authMiddleware } from "../middleware/authMiddleware";
import { Plan } from "../models/Plan";

const router = Router();
const subscriptionService = new SubscriptionService();

// Public: list plans
router.get("/plans", handleRequest(async () => {
    const result = await subscriptionService.getPlans();
    return result.data;
}));

// Authenticated user: get own subscription
router.get("/me", authMiddleware, handleRequest(async (req: any) => {
    const sub = await subscriptionService.getSubscriptionByUserId(req.user.userId);
    if (!sub) return null;
    let plan = null;
    try { plan = sub.planId ? await Plan.findByPk(sub.planId) : null; } catch { plan = null; }
    return { ...sub.toJSON(), plan: plan ? plan.toJSON() : null };
}));

// Cancel subscription (marks as CANCELED in DB)
router.post("/cancel", authMiddleware, handleRequest(async (req: any) => {
    return await subscriptionService.cancelSubscriptionByUser(req.user.userId);
}));

// Generic CRUD (admin / internal use)
router.get("/", handleRequest(async (req) => {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 10;
    return await subscriptionService.getAllSubscriptions(page, pageSize);
}));

router.post("/", handleRequest(async (req) => {
    return await subscriptionService.createSubscription(req.body);
}));

router.get("/user/:userId", handleRequest(async (req) => {
    return await subscriptionService.getSubscriptionByUserId(String(req.params.userId));
}));

router.get("/:id", handleRequest(async (req) => {
    return await subscriptionService.getSubscriptionById(String(req.params.id));
}));

router.put("/:id", handleRequest(async (req) => {
    return await subscriptionService.updateSubscription(String(req.params.id), req.body);
}));

router.patch("/cancel/:id", handleRequest(async (req) => {
    return await subscriptionService.cancelSubscription(String(req.params.id));
}));

router.delete("/:id", handleRequest(async (req) => {
    return await subscriptionService.deleteSubscription(String(req.params.id));
}));

export default router;
