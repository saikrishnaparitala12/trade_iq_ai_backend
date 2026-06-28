import { Router } from "express";
import { handleRequest, HttpError } from "../utils/responseHandler";
import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";
import { PaymentService } from "../services/PaymentService";

const router = Router();
const paymentService = new PaymentService();

// ===================== CASHFREE PAYMENT =====================

// Create Cashfree order — returns paymentSessionId for the JS SDK
router.post("/create-order", authMiddleware, handleRequest(async (req: any) => {
    const { planId, billingCycle } = req.body;
    if (!planId) throw new HttpError("planId is required", 400);
    return await paymentService.createOrder(req.user.userId, planId, billingCycle || "MONTHLY");
}));

// Verify payment after Cashfree redirect / SDK callback
// NOTE: This is a FALLBACK status check. The webhook is the primary activation flow.
// This endpoint exists so the frontend can check if the webhook has already processed the payment.
router.post("/verify", authMiddleware, handleRequest(async (req: any) => {
    const { orderId, planId, billingCycle } = req.body;
    if (!orderId || !planId) throw new HttpError("orderId and planId are required", 400);
    return await paymentService.verifyPayment({
        orderId,
        planId,
        userId: req.user.userId,
        billingCycle,
    });
}));

// ===================== ORDER STATUS =====================

// Get order status by orderId (useful for frontend to check after Cashfree return)
router.get("/order/:orderId", authMiddleware, handleRequest(async (req: any) => {
    return await paymentService.getOrderStatus(req.params.orderId);
}));

// ===================== UPI PAYMENT =====================

// Submit UPI payment details (user provides UTR)
router.post("/upi/submit", authMiddleware, handleRequest(async (req: any) => {
    const { planId, billingCycle, utrNumber, amount } = req.body;
    if (!planId || !billingCycle || !utrNumber || !amount) {
        throw new HttpError("planId, billingCycle, utrNumber, and amount are required", 400);
    }
    return await paymentService.submitUPIPayment({
        userId: req.user.userId,
        planId,
        billingCycle,
        utrNumber,
        amount,
        source: req.headers["user-agent"] || "web",
    });
}));

// Admin: Verify a UPI payment (mark as SUCCESS or FAILED)
router.post("/upi/verify", authMiddleware, adminMiddleware, handleRequest(async (req: any) => {
    const { transactionId, status, notes } = req.body;
    if (!transactionId || !status) {
        throw new HttpError("transactionId and status (SUCCESS/FAILED) are required", 400);
    }
    if (!["SUCCESS", "FAILED"].includes(status)) {
        throw new HttpError("status must be SUCCESS or FAILED", 400);
    }
    return await paymentService.verifyUPIPayment({
        transactionId,
        adminId: req.user.userId,
        status,
        notes,
    });
}));

// ===================== TRANSACTIONS =====================

// Get user's own transaction history
router.get("/transactions", authMiddleware, handleRequest(async (req: any) => {
    return await paymentService.getUserTransactions(req.user.userId);
}));

// Get payment history for the logged-in user
router.get("/history", authMiddleware, handleRequest(async (req: any) => {
    return await paymentService.getUserTransactions(req.user.userId);
}));

// Admin: Get all transactions (with optional filters)
router.get("/admin/transactions", authMiddleware, adminMiddleware, handleRequest(async (req: any) => {
    const { status, paymentMethod, startDate, endDate } = req.query;
    return await paymentService.getAllTransactions({
        status: status as string,
        paymentMethod: paymentMethod as string,
        startDate: startDate as string,
        endDate: endDate as string,
    } as any);
}));

// Admin: Get all subscriptions
router.get("/admin/subscriptions", authMiddleware, adminMiddleware, handleRequest(async (req: any) => {
    return await paymentService.getAllSubscriptions();
}));

// Admin: Payment dashboard with metrics
router.get("/admin/dashboard", authMiddleware, adminMiddleware, handleRequest(async (req: any) => {
    return await paymentService.getPaymentDashboard();
}));

// ===================== SUBSCRIPTION MANAGEMENT =====================

// Get current user's subscription status
router.get("/subscription", authMiddleware, handleRequest(async (req: any) => {
    return await paymentService.checkUserAccess(req.user.userId);
}));

// Cancel subscription
router.post("/cancel", authMiddleware, handleRequest(async (req: any) => {
    return await paymentService.cancelSubscription(req.user.userId);
}));

// ===================== WEBHOOK =====================

// Cashfree webhook — PRIMARY payment confirmation flow
// Only this endpoint activates subscriptions for Cashfree payments.
// The frontend verify endpoint is a fallback for status checking only.
router.post("/webhook", async (req, res) => {
    try {
        const rawBody = JSON.stringify(req.body);
        const headers = req.headers as Record<string, string>;
        await paymentService.handleWebhook(rawBody, headers);
        res.json({ received: true });
    } catch (err: any) {
        console.error("[WEBHOOK ERROR]", err.message);
        res.status(500).json({ error: err.message });
    }
});

export default router;