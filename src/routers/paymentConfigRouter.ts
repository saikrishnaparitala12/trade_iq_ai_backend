import { Router } from "express";
import { handleRequest, HttpError } from "../utils/responseHandler";
import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";
import { PaymentConfigService } from "../services/PaymentConfigService";

const router = Router();
const paymentConfigService = new PaymentConfigService();

// Public: get payment config (UPI ID, plans, currency)
router.get("/config", handleRequest(async () => {
    return await paymentConfigService.getConfig();
}));

// Admin: update payment gateway config (UPI, Cashfree, currency) - persisted to DB
router.patch("/update", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    const { upiId, upiName, cashfreeAppId, cashfreeSecretKey, cashfreeEnv, currency } = req.body;
    return await paymentConfigService.updateConfig({
        upiId,
        upiName,
        cashfreeAppId,
        cashfreeSecretKey,
        cashfreeEnv,
        currency,
    });
}));

// Admin: create a new plan
router.post("/plans", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    const { tier, name, planType, currency, priceMonthly, priceQuarterly, priceYearly, features, isActive } = req.body;
    if (!tier || !name) throw new HttpError("tier and name are required", 400);
    return await paymentConfigService.createPlan({
        tier,
        name,
        planType: planType || "GATEWAY",
        currency: currency || "INR",
        priceMonthly,
        priceQuarterly,
        priceYearly,
        features,
        isActive: isActive !== undefined ? isActive : true,
    });
}));

// Admin: update plan pricing/details
router.patch("/plans/:id", authMiddleware, adminMiddleware, handleRequest(async (req) => {
    const { priceMonthly, priceQuarterly, priceYearly, features, name, isActive, planType, currency } = req.body;
    return await paymentConfigService.updatePlan(String(req.params.id), {
        priceMonthly,
        priceQuarterly,
        priceYearly,
        features,
        name,
        isActive,
        planType,
        currency,
    });
}));

export default router;