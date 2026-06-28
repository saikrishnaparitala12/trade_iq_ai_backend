import { Router } from "express";
import { handleRequest, HttpError } from "../utils/responseHandler";
import { SignalService } from "../services/SignalService";
import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";
import { SignalPerformance } from "../models/SignalPerformance";
import { SubscriptionService } from "../services/SubscriptionService";
import { PaymentService } from "../services/PaymentService";

const router = Router();
const signalService = new SignalService();
const subscriptionService = new SubscriptionService();
const paymentService = new PaymentService();

router.get("/", authMiddleware, handleRequest(async (req: any) => {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.limit) || Number(req.query.pageSize) || 50;
    const status = req.query.status as string;
    const category = req.query.category as string;
    const direction = req.query.direction as string;

    const { Subscription } = await import("../models/Subscription");
    const { Plan } = await import("../models/Plan");
    const sub = await Subscription.findOne({ where: { userId: req.user.userId } as any, include: [{ model: Plan, as: "plan" }] as any });
    const tier = (sub as any)?.plan?.tier ?? "STARTER";
    
    // Check subscription access using new PaymentService
    const accessCheck = await paymentService.checkUserAccess(req.user.userId);
    const isFreePlan = !accessCheck.hasAccess || (tier === "STARTER" && (sub as any)?.status !== "ACTIVE");
    const effectivePageSize = isFreePlan ? Math.min(pageSize, 2) : pageSize;

    const result = await signalService.getSignals(page, effectivePageSize, { status, category, direction });
    return result.data.map((s: any) => ({ ...s.toJSON ? s.toJSON() : s }));
}));

router.get("/search", authMiddleware, handleRequest(async (req) => {
    return await signalService.searchSignals(String(req.query.search || ""));
}));

router.get("/history/all", authMiddleware, handleRequest(async () => {
    const { Signal: SModel } = await import("../models/Signal");
    const { SignalPerformance: SPModel } = await import("../models/SignalPerformance");
    const signals = await SModel.findAll({
        where: { showInHistory: true } as any,
        order: [["closedAt", "DESC"]],
        limit: 100,
    });
    return Promise.all(signals.map(async (s: any) => {
        const perf = await SPModel.findOne({ where: { signalId: s.id } as any });
        return { ...s.toJSON(), performance: perf ? perf.toJSON() : null };
    }));
}));

router.get("/:id", authMiddleware, handleRequest(async (req) => {
    const signal = await signalService.getSignalById(String(req.params.id));
    const perf = await SignalPerformance.findOne({ where: { signalId: signal.id } as any });
    return { ...signal.toJSON(), performance: perf ? perf.toJSON() : null };
}));

router.post("/", authMiddleware, adminMiddleware, handleRequest(async (req: any) => {
    const { symbol, entry, target, stop } = req.body;
    if (!symbol || entry == null || target == null || stop == null) {
        throw new HttpError("symbol, entry, target, and stop are required", 400);
    }
    const signal = await signalService.createSignal({
        ...req.body,
        status: req.body.status || "ACTIVE",
        publishedAt: new Date(),
        publishedById: req.user.userId,
    });
    subscriptionService.sendNewSignalEmail({
        symbol: signal.symbol,
        direction: signal.direction,
        entry: Number(signal.entry),
        target: Number(signal.target),
        stop: Number(signal.stop),
        confidence: signal.confidence,
        tier: req.body.visibleTo || "STARTER",
        rationale: signal.rationale ?? undefined,
    }).catch(() => {});
    return signal.toJSON();
}));

router.patch("/:id", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    return await signalService.updateSignal(String(req.params.id), req.body);
}));

router.patch("/:id/history", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    const signal = await signalService.getSignalById(String(req.params.id));
    return await signalService.updateSignal(String(req.params.id), { showInHistory: !signal.showInHistory });
}));

router.post("/:id/close", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    const { hitTarget, hitStop, maxProfit, maxDrawdown, finalPnlPercent } = req.body;
    const signal = await signalService.getSignalById(String(req.params.id));
    await signalService.updateSignal(String(req.params.id), {
        status: hitTarget ? "FILLED" : "STOPPED",
        closedAt: new Date(),
        pnl: finalPnlPercent,
    });
    const perf = await SignalPerformance.create({
        signalId: signal.id,
        hitTarget: Boolean(hitTarget),
        hitStop: Boolean(hitStop),
        maxProfit: maxProfit ? Number(maxProfit) : undefined,
        maxDrawdown: maxDrawdown ? Number(maxDrawdown) : undefined,
        finalPnlPercent: finalPnlPercent ? Number(finalPnlPercent) : undefined,
        closedAt: new Date(),
    } as any);
    return { signal, performance: perf };
}));

router.delete("/:id", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    return await signalService.deleteSignal(String(req.params.id));
}));

export default router;