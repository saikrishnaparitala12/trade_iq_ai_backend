import axios from "axios";
import crypto from "crypto";
import { Op, fn, col } from "sequelize";
import { Plan } from "../models/Plan";
import { Subscription } from "../models/Subscription";
import { User } from "../models/User";
import { PaymentConfig } from "../models/PaymentConfig";
import { PaymentTransaction } from "../models/PaymentTransaction";
import { WebhookLog } from "../models/WebhookLog";
import { HttpError } from "../utils/responseHandler";
import { sendEmail, subscriptionConfirmationHtml, subscriptionExpiredHtml, subscriptionRenewedHtml } from "./EmailService";
import { NotificationService } from "./NotificationService";
import { AuditLog } from "../models/AuditLog";

const notificationService = new NotificationService();

const CF_BASE = "https://api.cashfree.com/pg";
const CF_SANDBOX = "https://sandbox.cashfree.com/pg";

/** Grace period in days after subscription expiry before access is revoked */
const GRACE_PERIOD_DAYS = 3;

function cfBase() {
    return process.env.CASHFREE_ENV === "production" ? CF_BASE : CF_SANDBOX;
}

function cfHeaders() {
    return {
        "x-client-id": process.env.CASHFREE_APP_ID || "",
        "x-client-secret": process.env.CASHFREE_SECRET_KEY || "",
        "x-api-version": "2023-08-01",
        "Content-Type": "application/json",
    };
}

/**
 * Calculate subscription end date based on billing cycle
 */
function calculateEndDate(startDate: Date, billingCycle: string): Date {
    const end = new Date(startDate);
    switch (billingCycle) {
        case "MONTHLY":
            end.setMonth(end.getMonth() + 1);
            break;
        case "QUARTERLY":
            end.setMonth(end.getMonth() + 3);
            break;
        case "YEARLY":
            end.setFullYear(end.getFullYear() + 1);
            break;
        default:
            end.setMonth(end.getMonth() + 1);
    }
    return end;
}

/**
 * Get the grace period end date
 */
function calculateGraceEnd(periodEnd: Date): Date {
    const graceEnd = new Date(periodEnd);
    graceEnd.setDate(graceEnd.getDate() + GRACE_PERIOD_DAYS);
    return graceEnd;
}

/**
 * Get the price for a plan based on billing cycle
 */
function getPlanPrice(plan: Plan, billingCycle: string): number {
    switch (billingCycle) {
        case "MONTHLY":
            return plan.priceMonthly || 0;
        case "QUARTERLY":
            return plan.priceQuarterly || (plan.priceMonthly ? plan.priceMonthly * 3 : 0);
        case "YEARLY":
            return plan.priceYearly || (plan.priceMonthly ? plan.priceMonthly * 12 : 0);
        default:
            return plan.priceMonthly || 0;
    }
}

/**
 * Generate a receipt number
 */
function generateReceiptNumber(): string {
    const date = new Date();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const rand = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
    return `RCP-${y}${m}${d}-${rand}`;
}

/**
 * Generate simple invoice HTML
 */
function generateInvoiceHtml(data: {
    receiptNumber: string;
    userName: string;
    userEmail: string;
    planName: string;
    billingCycle: string;
    amount: number;
    currency: string;
    paidAt: Date;
    subscriptionStart?: Date;
    subscriptionEnd?: Date;
    paymentMethod: string;
    transactionId: string;
    gstPercent?: number;
}): string {
    const currencySymbol = data.currency === "INR" ? "₹" : "$";
    const subtotal = data.amount / 100;
    const gstPercent = data.gstPercent ?? 18;
    const gstAmount = subtotal * (gstPercent / 100);
    const total = subtotal + gstAmount;

    return `
    <div style="font-family:sans-serif;max-width:640px;margin:auto;padding:32px;border:1px solid #e5e7eb;border-radius:8px">
      <div style="display:flex;justify-content:space-between;align-items:start;border-bottom:2px solid #6366f1;padding-bottom:16px">
        <div>
          <h2 style="color:#6366f1;margin:0">TradeIQ AI</h2>
          <p style="margin:4px 0;color:#6b7280;font-size:12px">AI-powered trading signals</p>
        </div>
        <div style="text-align:right">
          <h3 style="margin:0">INVOICE</h3>
          <p style="margin:4px 0;font-size:12px"><strong>Receipt #:</strong> ${data.receiptNumber}</p>
          <p style="margin:4px 0;font-size:12px"><strong>Date:</strong> ${data.paidAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
      </div>

      <div style="padding:16px 0;border-bottom:1px solid #e5e7eb">
        <p style="margin:0;font-size:14px"><strong>Bill To:</strong></p>
        <p style="margin:4px 0;font-size:14px">${data.userName}</p>
        <p style="margin:4px 0;font-size:14px;color:#6b7280">${data.userEmail}</p>
      </div>

      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <thead>
          <tr style="background:#f3f4f6">
            <th style="padding:10px;border:1px solid #e5e7eb;text-align:left">Description</th>
            <th style="padding:10px;border:1px solid #e5e7eb;text-align:right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="padding:10px;border:1px solid #e5e7eb">
              <strong>${data.planName}</strong> — ${data.billingCycle.toLowerCase()} subscription
              ${data.subscriptionStart && data.subscriptionEnd ? `<br><span style="color:#6b7280;font-size:12px">${data.subscriptionStart.toLocaleDateString()} to ${data.subscriptionEnd.toLocaleDateString()}</span>` : ""}
              <br><span style="color:#6b7280;font-size:12px">Payment: ${data.paymentMethod} | TXN: ${data.transactionId.slice(0, 8)}...</span>
            </td>
            <td style="padding:10px;border:1px solid #e5e7eb;text-align:right">${currencySymbol}${subtotal.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="padding:10px;border:1px solid #e5e7eb">GST (${gstPercent}%)</td>
            <td style="padding:10px;border:1px solid #e5e7eb;text-align:right">${currencySymbol}${gstAmount.toFixed(2)}</td>
          </tr>
          <tr style="background:#f9fafb">
            <td style="padding:10px;border:1px solid #e5e7eb;font-weight:bold">Total</td>
            <td style="padding:10px;border:1px solid #e5e7eb;text-align:right;font-weight:bold;font-size:16px">${currencySymbol}${total.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>

      <div style="border-top:2px solid #6366f1;padding-top:16px;margin-top:16px;text-align:center;color:#6b7280;font-size:12px">
        <p style="margin:4px 0">TradeIQ AI — Thank you for your business!</p>
        <p style="margin:4px 0">For any questions, contact support@tradeiqai.com</p>
      </div>
    </div>`;
}

export class PaymentService {

    // ===================== ORDER CREATION =====================

    async createOrder(userId: string, planId: string, billingCycle: string = "MONTHLY") {
        const plan = await Plan.findByPk(planId);
        if (!plan) throw new HttpError("Plan not found", 404);

        const amount = getPlanPrice(plan, billingCycle);
        if (amount === 0) throw new HttpError("Free plan needs no payment", 400);

        if (!process.env.CASHFREE_APP_ID || !process.env.CASHFREE_SECRET_KEY) {
            throw new HttpError("Payment gateway not configured. Add CASHFREE_APP_ID and CASHFREE_SECRET_KEY to .env", 500);
        }

        const user = await User.findByPk(userId);
        if (!user) throw new HttpError("User not found", 404);

        const orderId = `order_${userId.slice(0, 8)}_${Date.now()}`;
        const amountInRupees = (amount / 100).toFixed(2);

        const body = {
            order_id: orderId,
            order_amount: Number(amountInRupees),
            order_currency: process.env.PAYMENT_CURRENCY || "INR",
            customer_details: {
                customer_id: userId,
                customer_email: user.email,
                customer_name: user.fullName,
                customer_phone: "9999999999",
            },
            order_meta: {
                return_url: `${process.env.CLIENT_URL}/subscription?order_id={order_id}&status={order_status}`,
            },
            order_note: `${plan.name} - ${billingCycle} subscription`,
            order_tags: {
                planId,
                billingCycle,
                userId,
            },
        };

        let data;
        try {
            const response = await axios.post(`${cfBase()}/orders`, body, { headers: cfHeaders() });
            data = response.data;
        } catch (err: any) {
            if (err?.response?.status === 401) {
                throw new HttpError(
                    "Payment gateway authentication failed. Check CASHFREE_APP_ID and CASHFREE_SECRET_KEY in .env — they may be set to placeholder values.",
                    500
                );
            }
            throw new HttpError(
                err?.response?.data?.message || "Payment gateway error. Please try again later.",
                500
            );
        }

        // Create a pending transaction record
        await this.createTransaction({
            userId,
            planId,
            paymentMethod: "CASHFREE",
            billingCycle,
            amount,
            currency: process.env.PAYMENT_CURRENCY || "INR",
            gatewayOrderId: data.order_id,
            status: "PENDING",
            planSnapshot: {
                tier: plan.tier,
                name: plan.name,
                price: amount,
            },
        });

        return {
            orderId: data.order_id,
            paymentSessionId: data.payment_session_id,
            amount,
            amountInRupees,
            currency: process.env.PAYMENT_CURRENCY || "INR",
            planName: plan.name,
            planId,
            billingCycle,
        };
    }

    // ===================== TRANSACTION MANAGEMENT =====================

    async createTransaction(data: {
        userId: string;
        planId?: string;
        paymentMethod: string;
        billingCycle: string;
        amount: number;
        currency: string;
        gatewayOrderId?: string;
        gatewayPaymentId?: string;
        status: string;
        planSnapshot?: object;
        subscriptionStart?: Date;
        subscriptionEnd?: Date;
    }) {
        return await PaymentTransaction.create(data as any);
    }

    async updateTransaction(
        transactionId: string,
        updates: Partial<{
            status: string;
            paidAt: Date;
            verifiedAt: Date;
            gatewayPaymentId: string;
            gatewayResponse: object;
            webhookResponse: object;
            failureReason: string | null;
            gatewayStatus: string;
            paymentMode: string;
            bankReference: string | null;
            subscriptionStart: Date;
            subscriptionEnd: Date;
        }>
    ) {
        const transaction = await PaymentTransaction.findByPk(transactionId);
        if (!transaction) throw new HttpError("Transaction not found", 404);
        await transaction.update(updates as any);
        return transaction;
    }

    // ===================== CASHFREE ORDER VERIFICATION =====================

    async verifyCashfreeOrder(orderId: string): Promise<any> {
        try {
            const { data } = await axios.get(`${cfBase()}/orders/${orderId}`, { headers: cfHeaders() });
            return data;
        } catch (err: any) {
            throw new HttpError(
                err?.response?.data?.message || "Failed to verify payment with gateway",
                502
            );
        }
    }

    // ===================== SUBSCRIPTION ACTIVATION =====================

    /**
     * Activate or update subscription for a user.
     * If renewing before expiry, extends from existing end date (not today).
     */
    async activateSubscription(
        userId: string,
        planId: string,
        billingCycle: string,
        paymentMethod: string,
        transactionId: string
    ): Promise<Subscription> {
        const now = new Date();

        let subscription = await Subscription.findOne({ where: { userId } as any });

        if (subscription) {
            const isActive = subscription.status === "ACTIVE" || subscription.status === "PAST_DUE";
            const hasFuturePeriodEnd = subscription.currentPeriodEnd && subscription.currentPeriodEnd > now;

            if (isActive && hasFuturePeriodEnd) {
                // Renewal — extend from current period end, not today
                const newStart = subscription.currentPeriodEnd!;
                const newEnd = calculateEndDate(newStart, billingCycle);
                await subscription.update({
                    planId,
                    billingCycle,
                    paymentMethod,
                    status: "ACTIVE",
                    lastTransactionId: transactionId,
                    currentPeriodStart: newStart,
                    currentPeriodEnd: newEnd,
                    cancelAtPeriodEnd: false,
                    canceledAt: null,
                    autoRenew: paymentMethod === "CASHFREE" || paymentMethod === "STRIPE",
                    renewCount: (subscription.renewCount || 0) + 1,
                    nextBillingDate: newEnd,
                } as any);
            } else {
                // Fresh start — subscription expired or doesn't have a valid period
                const periodStart = now;
                const periodEnd = calculateEndDate(periodStart, billingCycle);
                await subscription.update({
                    planId,
                    billingCycle,
                    paymentMethod,
                    status: "ACTIVE",
                    lastTransactionId: transactionId,
                    currentPeriodStart: periodStart,
                    currentPeriodEnd: periodEnd,
                    cancelAtPeriodEnd: false,
                    canceledAt: null,
                    autoRenew: paymentMethod === "CASHFREE" || paymentMethod === "STRIPE",
                    renewCount: (subscription.renewCount || 0) + 1,
                    nextBillingDate: periodEnd,
                } as any);
            }
        } else {
            const periodStart = now;
            const periodEnd = calculateEndDate(periodStart, billingCycle);
            subscription = await Subscription.create({
                userId,
                planId,
                billingCycle,
                paymentMethod,
                status: "ACTIVE",
                lastTransactionId: transactionId,
                currentPeriodStart: periodStart,
                currentPeriodEnd: periodEnd,
                cancelAtPeriodEnd: false,
                autoRenew: paymentMethod === "CASHFREE" || paymentMethod === "STRIPE",
                renewCount: 1,
                nextBillingDate: periodEnd,
            } as any);
        }

        return subscription;
    }

    // ===================== EMAIL NOTIFICATIONS =====================

    async sendConfirmationEmail(userId: string, planName: string, amount: number, billingCycle: string) {
        const user = await User.findByPk(userId);
        if (!user) return;

        const formattedAmount = `₹${(amount / 100).toFixed(0)}/${billingCycle.toLowerCase()}`;
        await sendEmail(
            user.email,
            `TradeIQ AI — ${planName} Plan Activated`,
            subscriptionConfirmationHtml(user.fullName, planName, formattedAmount)
        );
    }

    /**
     * Send payment failed email
     */
    async sendPaymentFailedEmail(userId: string, planName: string, reason: string) {
        const user = await User.findByPk(userId);
        if (!user) return;

        const html = `
        <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px">
          <h2 style="color:#6366f1">TradeIQ AI</h2>
          <h3 style="color:#dc2626">Payment Failed ❌</h3>
          <p>Hi ${user.fullName},</p>
          <p>Your payment for <strong>${planName}</strong> could not be completed.</p>
          <p style="color:#6b7280;font-size:14px">Reason: ${reason}</p>
          <p>Don't worry — you can try again.</p>
          <p><a href="${process.env.CLIENT_URL}/subscription" style="display:inline-block;background:#6366f1;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">Try Again</a></p>
          <p style="color:#6b7280;font-size:12px;margin-top:24px">TradeIQ AI — AI-powered trading signals</p>
        </div>`;

        await sendEmail(
            user.email,
            `TradeIQ AI — Payment Failed for ${planName}`,
            html
        );
    }

    /**
     * Send renewal email with invoice
     */
    async sendRenewalEmail(userId: string, planName: string, amount: number, billingCycle: string, endDate: Date) {
        const user = await User.findByPk(userId);
        if (!user) return;

        const formattedAmount = `₹${(amount / 100).toFixed(0)}/${billingCycle.toLowerCase()}`;
        const endDateStr = endDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
        await sendEmail(
            user.email,
            `TradeIQ AI — ${planName} Plan Renewed Successfully`,
            subscriptionRenewedHtml(user.fullName, planName, formattedAmount, endDateStr)
        );
    }

    // ===================== INVOICE GENERATION =====================

    /**
     * Generate and send invoice email for a completed transaction
     */
    async sendInvoice(transactionId: string) {
        const transaction = await PaymentTransaction.findByPk(transactionId, {
            include: [
                { model: User, as: "user", attributes: ["id", "email", "fullName"] },
                { model: Plan, as: "plan", attributes: ["id", "name", "tier"] },
            ],
        });
        if (!transaction || !transaction.user) return;

        const user = transaction.user as User;
        const plan = transaction.plan as Plan | undefined;
        const receiptNumber = generateReceiptNumber();

        const invoiceHtml = generateInvoiceHtml({
            receiptNumber,
            userName: user.fullName,
            userEmail: user.email,
            planName: plan?.name || "Subscription",
            billingCycle: transaction.billingCycle,
            amount: transaction.amount,
            currency: transaction.currency || "INR",
            paidAt: transaction.paidAt || new Date(),
            subscriptionStart: transaction.subscriptionStart,
            subscriptionEnd: transaction.subscriptionEnd,
            paymentMethod: transaction.paymentMethod,
            transactionId: transaction.id,
        });

        await sendEmail(
            user.email,
            `TradeIQ AI — Invoice #${receiptNumber}`,
            invoiceHtml
        );

        // Store receipt number in transaction notes
        const existingNotes = transaction.notes || "";
        const updatedNotes = existingNotes
            ? `${existingNotes} | Receipt: ${receiptNumber}`
            : `Receipt: ${receiptNumber}`;
        await transaction.update({ notes: updatedNotes } as any);

        return { receiptNumber };
    }

    // ===================== WEBHOOK HANDLER =====================

    /**
     * Handle Cashfree webhook — this is the PRIMARY payment confirmation flow.
     * Features:
     * - Webhook payload logging (for audit)
     * - Idempotency protection (ignores duplicate webhooks)
     * - Signature verification
     * - Payment verification with Cashfree API
     * - Subscription activation
     * - Notifications + emails + invoices
     */
    async handleWebhook(rawBody: string, headers: Record<string, string>): Promise<{ received: boolean }> {
        const timestamp = headers["x-webhook-timestamp"];
        const signature = headers["x-webhook-signature"];

        // 1. Parse event
        let event: any;
        try {
            event = JSON.parse(rawBody);
        } catch {
            // Log malformed webhook
            await WebhookLog.create({
                provider: "CASHFREE",
                eventType: "UNKNOWN",
                payload: { raw: rawBody },
                receivedAt: new Date(),
                status: "FAILED",
                error: "Failed to parse JSON body",
            } as any);
            throw new HttpError("Invalid JSON", 400);
        }

        const eventType = event?.type || event?.event || "UNKNOWN";
        const orderIdFromPayload = event?.data?.order?.order_id;

        // 2. Log the webhook for audit
        const webhookLog = await WebhookLog.create({
            provider: "CASHFREE",
            eventType: eventType,
            payload: event,
            receivedAt: new Date(),
            status: "PENDING",
            orderId: orderIdFromPayload,
        } as any);

        // 3. Verify signature
        if (!this.verifyWebhookSignature(rawBody, timestamp, signature)) {
            await webhookLog.update({ status: "FAILED", error: "Invalid signature" });
            throw new HttpError("Invalid webhook signature", 400);
        }

        // 4. Handle PAYMENT_SUCCESS event
        if (eventType === "PAYMENT_SUCCESS_WEBHOOK" || event?.data?.order?.order_status === "PAID") {
            const orderId = orderIdFromPayload;
            const orderTags = event.data.order.order_tags || {};
            const planId = orderTags.planId;
            const userId = event.data.order?.customer_details?.customer_id || orderTags.userId;

            if (!orderId || !planId || !userId) {
                console.warn("[WEBHOOK] Missing required fields:", { orderId, planId, userId });
                await webhookLog.update({ status: "IGNORED", error: "Missing required fields" });
                return { received: true };
            }

            // 5. Idempotency: Check if we've already processed this payment
            const existingTransaction = await PaymentTransaction.findOne({
                where: { gatewayOrderId: orderId } as any,
            });

            if (existingTransaction && existingTransaction.status === "SUCCESS") {
                console.log(`[WEBHOOK] Order ${orderId} already processed as SUCCESS. Skipping (idempotency).`);
                await webhookLog.update({
                    status: "IGNORED",
                    error: "Duplicate webhook — already processed",
                    gatewayPaymentId: existingTransaction.gatewayPaymentId,
                });
                return { received: true };
            }

            // 6. Verify with Cashfree API
            const cfOrderData = await this.verifyCashfreeOrder(orderId);

            if (cfOrderData.order_status !== "PAID") {
                console.warn(`[WEBHOOK] Cashfree order ${orderId} status is ${cfOrderData.order_status}, not PAID`);
                await webhookLog.update({
                    status: "IGNORED",
                    error: `Order status is ${cfOrderData.order_status}, not PAID`,
                });
                return { received: true };
            }

            const billingCycle = cfOrderData.order_tags?.billingCycle || orderTags.billingCycle || "MONTHLY";
            const amount = Math.round(Number(cfOrderData.order_amount) * 100);
            const gatewayPaymentId = cfOrderData.cf_payment_id || cfOrderData.payment_id || "unknown";

            // 7. Create or update transaction
            let transaction = existingTransaction;

            if (transaction) {
                await this.updateTransaction(transaction.id, {
                    status: "SUCCESS",
                    paidAt: new Date(),
                    verifiedAt: new Date(),
                    gatewayPaymentId,
                    gatewayResponse: cfOrderData,
                    webhookResponse: event,
                    gatewayStatus: cfOrderData.order_status,
                    paymentMode: cfOrderData.payment_mode || cfOrderData.order_status,
                    bankReference: cfOrderData.bank_reference || null,
                    failureReason: null,
                });
            } else {
                const plan = await Plan.findByPk(planId);
                transaction = await this.createTransaction({
                    userId,
                    planId,
                    paymentMethod: "CASHFREE",
                    billingCycle,
                    amount,
                    currency: cfOrderData.order_currency || "INR",
                    gatewayOrderId: orderId,
                    gatewayPaymentId,
                    status: "SUCCESS",
                    planSnapshot: plan ? {
                        tier: plan.tier,
                        name: plan.name,
                        price: amount,
                    } : undefined,
                });
                await this.updateTransaction(transaction.id, {
                    paidAt: new Date(),
                    verifiedAt: new Date(),
                    gatewayResponse: cfOrderData,
                    webhookResponse: event,
                    gatewayStatus: cfOrderData.order_status,
                    paymentMode: cfOrderData.payment_mode || cfOrderData.order_status,
                    bankReference: cfOrderData.bank_reference || null,
                });
            }

            // 8. Activate subscription (handles renewal vs new)
            const plan = await Plan.findByPk(planId);
            const subscription = await this.activateSubscription(
                userId,
                planId,
                billingCycle,
                "CASHFREE",
                transaction.id
            );

            // 9. Update transaction with subscription dates
            await this.updateTransaction(transaction.id, {
                subscriptionStart: subscription.currentPeriodStart,
                subscriptionEnd: subscription.currentPeriodEnd,
            });

            // 10. Send in-app notification
            const formattedNotifAmount = `₹${(amount / 100).toFixed(0)}`;
            const endDateStr = subscription.currentPeriodEnd
                ? subscription.currentPeriodEnd.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                : "N/A";
            await notificationService.create({
                userId,
                type: "PAYMENT_SUCCESS",
                title: "Payment Successful",
                message: `Your ${plan?.name || "Plan"} subscription is now active. Valid until ${endDateStr}.`,
                subscriptionId: subscription.id,
                transactionId: transaction.id,
                metadata: { planName: plan?.name, amount: formattedNotifAmount, billingCycle, endDate: endDateStr },
            });

            // 11. Send emails
            if (plan) {
                const isRenewal = subscription.renewCount > 1;
                if (isRenewal) {
                    await this.sendRenewalEmail(userId, plan.name, amount, billingCycle, subscription.currentPeriodEnd!);
                } else {
                    await this.sendConfirmationEmail(userId, plan.name, amount, billingCycle);
                }

                // 12. Send invoice
                await this.sendInvoice(transaction.id);
            }

            // 13. Mark webhook log as processed
            await webhookLog.update({
                status: "PROCESSED",
                gatewayPaymentId,
            });
        }

        // Handle PAYMENT_FAILED event (use else if to avoid double-processing after success)
        else if (eventType === "PAYMENT_FAILED_WEBHOOK" || event?.data?.order?.order_status === "FAILED") {
            const orderId = orderIdFromPayload;
            const orderTags = event.data.order?.order_tags || {};
            const planId = orderTags.planId;
            const userId = event.data.order?.customer_details?.customer_id || orderTags.userId;

            let failedCfData = undefined;
            try { failedCfData = await this.verifyCashfreeOrder(orderId); } catch {}

            if (orderId && planId && userId) {
                const transaction = await PaymentTransaction.findOne({
                    where: { gatewayOrderId: orderId } as any,
                });

                if (transaction && transaction.status === "PENDING") {
                    const failureReason = event.data.order?.failure_reason || "Payment declined by gateway";
                    await this.updateTransaction(transaction.id, {
                        status: "FAILED",
                        gatewayStatus: "FAILED",
                        failureReason,
                        gatewayResponse: failedCfData || event,
                        webhookResponse: event,
                    });

                    // Send failure notification
                    const plan = await Plan.findByPk(planId);
                    await notificationService.create({
                        userId,
                        type: "PAYMENT_FAILED",
                        title: "Payment Failed",
                        message: `Your payment for ${plan?.name || "Plan"} failed. Reason: ${failureReason}`,
                        transactionId: transaction.id,
                        metadata: { planName: plan?.name, reason: failureReason },
                    });

                    // Send failure email
                    await this.sendPaymentFailedEmail(userId, plan?.name || "Plan", failureReason);
                }
            }

            if (webhookLog) {
                await webhookLog.update({
                    status: "PROCESSED",
                    error: event?.data?.order?.failure_reason || "Payment failed",
                });
            }
        }

        return { received: true };
    }

    // ===================== VERIFY PAYMENT (FALLBACK) =====================

    /**
     * Verify payment status — FALLBACK for frontend to check status.
     * If webhook hasn't fired, this will trigger activation as a safety net.
     */
    async verifyPayment(payload: {
        orderId: string;
        userId: string;
        planId: string;
        billingCycle?: string;
    }) {
        const { orderId, userId, planId } = payload;

        const cfOrderData = await this.verifyCashfreeOrder(orderId);

        let transaction = await PaymentTransaction.findOne({
            where: { gatewayOrderId: orderId } as any,
        });

        const plan = await Plan.findByPk(planId);
        if (!plan) throw new HttpError("Plan not found", 404);

        const billingCycle = payload.billingCycle || cfOrderData.order_tags?.billingCycle || "MONTHLY";
        const amount = Math.round(Number(cfOrderData.order_amount) * 100);

        if (cfOrderData.order_status === "PAID") {
            // Idempotency check: if already SUCCESS, return immediately
            if (transaction && transaction.status === "SUCCESS") {
                return {
                    success: true,
                    message: `${plan.name} plan is already active`,
                    planName: plan.name,
                    billingCycle,
                    subscription: await Subscription.findOne({ where: { userId } as any }),
                    transaction: {
                        id: transaction.id,
                        gatewayOrderId: transaction.gatewayOrderId,
                        amount: transaction.amount,
                        status: transaction.status,
                        paidAt: transaction.paidAt,
                        verifiedAt: transaction.verifiedAt,
                    },
                };
            }

            if (!transaction) {
                transaction = await this.createTransaction({
                    userId,
                    planId,
                    paymentMethod: "CASHFREE",
                    billingCycle,
                    amount,
                    currency: cfOrderData.order_currency || "INR",
                    gatewayOrderId: orderId,
                    gatewayPaymentId: cfOrderData.cf_payment_id || cfOrderData.payment_id,
                    status: "SUCCESS",
                    planSnapshot: {
                        tier: plan.tier,
                        name: plan.name,
                        price: amount,
                    },
                });

                await this.updateTransaction(transaction.id, {
                    paidAt: new Date(),
                    verifiedAt: new Date(),
                    gatewayResponse: cfOrderData,
                    gatewayStatus: cfOrderData.order_status,
                    paymentMode: cfOrderData.payment_mode || cfOrderData.order_status,
                    bankReference: cfOrderData.bank_reference || null,
                });

                const subscription = await this.activateSubscription(
                    userId, planId, billingCycle, "CASHFREE", transaction.id
                );

                await this.updateTransaction(transaction.id, {
                    subscriptionStart: subscription.currentPeriodStart,
                    subscriptionEnd: subscription.currentPeriodEnd,
                });

                await this.sendConfirmationEmail(userId, plan.name, amount, billingCycle);
                await this.sendInvoice(transaction.id);
            } else if (transaction.status !== "SUCCESS") {
                await this.updateTransaction(transaction.id, {
                    status: "SUCCESS",
                    paidAt: new Date(),
                    verifiedAt: new Date(),
                    gatewayPaymentId: cfOrderData.cf_payment_id || cfOrderData.payment_id,
                    gatewayResponse: cfOrderData,
                    gatewayStatus: cfOrderData.order_status,
                    paymentMode: cfOrderData.payment_mode || cfOrderData.order_status,
                    bankReference: cfOrderData.bank_reference || null,
                    failureReason: null,
                });

                const sub = await Subscription.findOne({ where: { userId, lastTransactionId: transaction.id } as any });
                if (!sub) {
                    const subscription = await this.activateSubscription(
                        userId, planId, billingCycle, "CASHFREE", transaction.id
                    );
                    await this.updateTransaction(transaction.id, {
                        subscriptionStart: subscription.currentPeriodStart,
                        subscriptionEnd: subscription.currentPeriodEnd,
                    });
                    await this.sendConfirmationEmail(userId, plan.name, amount, billingCycle);
                    await this.sendInvoice(transaction.id);
                }
            }

            return {
                success: true,
                message: `${plan.name} plan activated successfully`,
                planName: plan.name,
                billingCycle,
                subscription: await Subscription.findOne({ where: { userId } as any }),
                transaction: {
                    id: transaction!.id,
                    gatewayOrderId: transaction!.gatewayOrderId,
                    amount: transaction!.amount,
                    status: transaction!.status,
                    paidAt: transaction!.paidAt,
                    verifiedAt: transaction!.verifiedAt,
                },
            };
        } else {
            // Payment not completed — mark as failed in our DB
            if (transaction) {
                await this.updateTransaction(transaction.id, {
                    gatewayStatus: cfOrderData.order_status,
                    gatewayResponse: cfOrderData,
                    failureReason: `Payment not completed. Status: ${cfOrderData.order_status}`,
                    status: cfOrderData.order_status === "FAILED" ? "FAILED" : undefined,
                } as any);

                if (cfOrderData.order_status === "FAILED") {
                    await notificationService.create({
                        userId,
                        type: "PAYMENT_FAILED",
                        title: "Payment Failed",
                        message: `Your payment for ${plan.name} was not completed.`,
                        transactionId: transaction.id,
                        metadata: { planName: plan.name, reason: `Status: ${cfOrderData.order_status}` },
                    });
                }
            }

            throw new HttpError(`Payment not completed. Status: ${cfOrderData.order_status}`, 400);
        }
    }

    // ===================== UPI PAYMENT =====================

    async verifyUPIPayment(payload: {
        transactionId: string;
        adminId: string;
        status: "SUCCESS" | "FAILED";
        notes?: string;
    }) {
        const { transactionId, status, notes } = payload;

        const transaction = await PaymentTransaction.findByPk(transactionId, {
            include: [
                { model: Plan, as: "plan" },
                { model: User, as: "user" },
            ],
        });
        if (!transaction) throw new HttpError("Transaction not found", 404);
        if (transaction.status !== "PENDING") {
            throw new HttpError(`Transaction already ${transaction.status}`, 400);
        }

        // Admin audit log
        await AuditLog.create({
            userId: payload.adminId,
            action: status === "SUCCESS" ? "VERIFY_PAYMENT" : "REJECT_PAYMENT",
            resource: "PaymentTransaction",
            meta: { transactionId, status, notes },
        } as any);

        await transaction.update({
            status,
            paidAt: status === "SUCCESS" ? new Date() : undefined,
            verifiedAt: status === "SUCCESS" ? new Date() : undefined,
            notes: notes ? `${notes} | Verified by admin: ${payload.adminId}` : `Verified by admin: ${payload.adminId}`,
        } as any);

        if (status === "SUCCESS" && transaction.planId && transaction.userId) {
            const plan = transaction.plan;
            if (plan) {
                const subscription = await this.activateSubscription(
                    transaction.userId,
                    transaction.planId,
                    transaction.billingCycle,
                    "UPI",
                    transaction.id
                );

                await transaction.update({
                    subscriptionStart: subscription.currentPeriodStart,
                    subscriptionEnd: subscription.currentPeriodEnd,
                } as any);

                const user = transaction.user;
                if (user) {
                    const formattedAmount = `₹${(transaction.amount / 100).toFixed(0)}/${transaction.billingCycle.toLowerCase()}`;
                    await sendEmail(
                        user.email,
                        `TradeIQ AI — ${plan.name} Plan Activated (UPI)`,
                        subscriptionConfirmationHtml(user.fullName, plan.name, formattedAmount)
                    );
                }

                await this.sendInvoice(transaction.id);
            }
        } else if (status === "FAILED") {
            const user = transaction.user;
            const plan = transaction.plan;
            if (user && plan) {
                await this.sendPaymentFailedEmail(user.id, plan.name, "UPI payment verification rejected by admin");
                await notificationService.create({
                    userId: user.id,
                    type: "PAYMENT_FAILED",
                    title: "UPI Payment Rejected",
                    message: `Your UPI payment for ${plan.name} was rejected by admin. Please submit again.`,
                    transactionId: transaction.id,
                    metadata: { planName: plan.name },
                });
            }
        }

        return {
            success: true,
            message: `Payment ${status === "SUCCESS" ? "verified and subscription activated" : "marked as failed"}`,
            transaction: {
                id: transaction.id,
                utrNumber: transaction.utrNumber,
                status: transaction.status,
                paidAt: transaction.paidAt,
            },
        };
    }

    async submitUPIPayment(payload: {
        userId: string;
        planId: string;
        billingCycle: string;
        utrNumber: string;
        amount: number;
        source?: string;
    }) {
        const { userId, planId, billingCycle, utrNumber, amount, source } = payload;

        const plan = await Plan.findByPk(planId);
        if (!plan) throw new HttpError("Plan not found", 404);

        const existing = await PaymentTransaction.findOne({
            where: { utrNumber } as any,
        });
        if (existing) {
            throw new HttpError("This UTR number has already been submitted", 400);
        }

        const transaction = await PaymentTransaction.create({
            userId,
            planId,
            paymentMethod: "UPI",
            billingCycle,
            amount,
            currency: plan.currency || "INR",
            utrNumber,
            status: "PENDING",
            source: source || "web",
            planSnapshot: {
                tier: plan.tier,
                name: plan.name,
                price: amount,
            },
        } as any);

        return {
            success: true,
            message: "UPI payment details submitted. Waiting for admin verification.",
            transaction: {
                id: transaction.id,
                utrNumber: transaction.utrNumber,
                amount: transaction.amount,
                status: transaction.status,
            },
        };
    }

    // ===================== QUERIES =====================

    async getOrderStatus(orderId: string) {
        const transaction = await PaymentTransaction.findOne({
            where: { gatewayOrderId: orderId } as any,
            include: [
                { model: Plan, as: "plan", attributes: ["id", "tier", "name"] },
            ],
        });

        if (!transaction) {
            try {
                const cfData = await this.verifyCashfreeOrder(orderId);
                return {
                    gatewayOrderId: orderId,
                    gatewayStatus: cfData.order_status,
                    orderAmount: cfData.order_amount,
                    paymentMode: cfData.payment_mode,
                    bankReference: cfData.bank_reference,
                    transaction: null,
                };
            } catch {
                throw new HttpError("Order not found", 404);
            }
        }

        return {
            id: transaction.id,
            gatewayOrderId: transaction.gatewayOrderId,
            gatewayPaymentId: transaction.gatewayPaymentId,
            status: transaction.status,
            amount: transaction.amount,
            currency: transaction.currency,
            billingCycle: transaction.billingCycle,
            paidAt: transaction.paidAt,
            verifiedAt: transaction.verifiedAt,
            failureReason: transaction.failureReason,
            gatewayStatus: transaction.gatewayStatus,
            paymentMode: transaction.paymentMode,
            bankReference: transaction.bankReference,
            plan: transaction.plan,
        };
    }

    async getUserTransactions(userId: string) {
        return await PaymentTransaction.findAll({
            where: { userId } as any,
            include: [{ model: Plan, as: "plan", attributes: ["id", "tier", "name"] }],
            order: [["createdAt", "DESC"]],
        });
    }

    async getAllTransactions(filters?: {
        status?: string;
        paymentMethod?: string;
        startDate?: string;
        endDate?: string;
    }) {
        const where: any = {};
        if (filters?.status) where.status = filters.status;
        if (filters?.paymentMethod) where.paymentMethod = filters.paymentMethod;
        if (filters?.startDate || filters?.endDate) {
            where.createdAt = {};
            if (filters?.startDate) where.createdAt[Op.gte] = new Date(filters.startDate);
            if (filters?.endDate) where.createdAt[Op.lte] = new Date(filters.endDate);
        }

        return await PaymentTransaction.findAll({
            where,
            include: [
                { model: User, as: "user", attributes: ["id", "email", "fullName"] },
                { model: Plan, as: "plan", attributes: ["id", "tier", "name"] },
            ],
            order: [["createdAt", "DESC"]],
        });
    }

    async getAllSubscriptions() {
        return await Subscription.findAll({
            include: [
                { model: User, as: "user", attributes: ["id", "email", "fullName"] },
                { model: Plan, as: "plan", attributes: ["id", "tier", "name", "planType"] },
            ],
            order: [["createdAt", "DESC"]],
        });
    }

    /**
     * Cancel a subscription (sets cancelAtPeriodEnd, actual expiry at period end)
     */
    async cancelSubscription(userId: string) {
        const subscription = await Subscription.findOne({ where: { userId } as any });
        if (!subscription) throw new HttpError("No active subscription found", 404);

        await subscription.update({
            cancelAtPeriodEnd: true,
            canceledAt: new Date(),
            autoRenew: false,
        } as any);

        // Create notification
        await notificationService.create({
            userId,
            type: "SUBSCRIPTION_CANCELED",
            title: "Subscription Canceled",
            message: "Your subscription will remain active until the current billing period ends, then expire.",
            subscriptionId: subscription.id,
            metadata: {
                currentPeriodEnd: subscription.currentPeriodEnd,
            },
        });

        return { success: true, message: "Subscription will be canceled at period end" };
    }

    /**
     * Check if a user has an active subscription and if their plan is still valid.
     * Supports grace period — user still has access during grace period.
     */
    async checkUserAccess(userId: string) {
        const subscription = await Subscription.findOne({
            where: { userId } as any,
            include: [{ model: Plan, as: "plan" }],
        });

        if (!subscription) {
            return { hasAccess: false, reason: "No subscription found", subscription: null };
        }

        // Check if subscription is explicitly canceled at period end (grace period still applies)
        const now = new Date();

        if (subscription.status === "ACTIVE" || subscription.status === "PAST_DUE") {
            // Check if past the billing period end
            if (subscription.currentPeriodEnd && subscription.currentPeriodEnd < now) {
                // Within grace period?
                const graceEnd = calculateGraceEnd(subscription.currentPeriodEnd);
                if (now <= graceEnd) {
                    // Still in grace period — allow access but mark as PAST_DUE
                    if (subscription.status !== "PAST_DUE") {
                        await subscription.update({ status: "PAST_DUE" } as any);
                    }
                    return {
                        hasAccess: true,
                        reason: "Grace period",
                        subscription: {
                            id: subscription.id,
                            plan: subscription.plan,
                            billingCycle: subscription.billingCycle,
                            status: "PAST_DUE",
                            currentPeriodEnd: subscription.currentPeriodEnd,
                            gracePeriodEnd: graceEnd,
                            daysRemaining: 0,
                            daysInGrace: Math.ceil((graceEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
                        },
                    };
                }

                // Past grace period — mark as EXPIRED
                await subscription.update({ status: "EXPIRED" } as any);
                return { hasAccess: false, reason: "Subscription has expired", subscription };
            }

            // Active and within period
            // Check if the plan is still available
            if (subscription.plan && !subscription.plan.isActive) {
                return { hasAccess: false, reason: "Plan is no longer available", subscription };
            }

            return {
                hasAccess: true,
                reason: "Active",
                subscription: {
                    id: subscription.id,
                    plan: subscription.plan,
                    billingCycle: subscription.billingCycle,
                    status: subscription.status,
                    currentPeriodEnd: subscription.currentPeriodEnd,
                    daysRemaining: subscription.currentPeriodEnd
                        ? Math.ceil((subscription.currentPeriodEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                        : 0,
                    autoRenew: subscription.autoRenew,
                    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
                },
            };
        }

        return { hasAccess: false, reason: `Subscription status: ${subscription.status}`, subscription };
    }

    // ===================== ADMIN DASHBOARD =====================

    async getPaymentDashboard() {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const yearStart = new Date(now.getFullYear(), 0, 1);

        const [
            totalUsers,
            activeSubscriptions,
            expiredCount,
            allTransactions,
            failedPayments,
            totalRevenueResult,
            monthlyRevenueResult,
            yearlyRevenueResult,
            todayRevenueResult,
            renewalsToday,
            pendingPayments,
        ] = await Promise.all([
            User.count(),
            Subscription.count({ where: { status: "ACTIVE" } as any }),
            Subscription.count({ where: { status: "EXPIRED" } as any }),
            PaymentTransaction.findAll({
                include: [
                    { model: User, as: "user", attributes: ["id", "email", "fullName"] },
                    { model: Plan, as: "plan", attributes: ["id", "tier", "name"] },
                ],
                order: [["createdAt", "DESC"]],
            }),
            PaymentTransaction.count({ where: { status: "FAILED" } as any }),
            PaymentTransaction.sum("amount", { where: { status: "SUCCESS" } as any }),
            PaymentTransaction.sum("amount", {
                where: { status: "SUCCESS", createdAt: { [Op.gte]: monthStart } } as any,
            }),
            PaymentTransaction.sum("amount", {
                where: { status: "SUCCESS", createdAt: { [Op.gte]: yearStart } } as any,
            }),
            PaymentTransaction.sum("amount", {
                where: { status: "SUCCESS", createdAt: { [Op.gte]: todayStart } } as any,
            }),
            PaymentTransaction.count({
                where: { status: "SUCCESS", createdAt: { [Op.gte]: todayStart } } as any,
            }),
            PaymentTransaction.count({ where: { status: "PENDING" } as any }),
        ]);

        const totalRevenue = totalRevenueResult || 0;
        const monthlyRevenue = monthlyRevenueResult || 0;
        const yearlyRevenue = yearlyRevenueResult || 0;
        const todayRevenue = todayRevenueResult || 0;

        // Most popular plan
        const planBreakdown = await PaymentTransaction.findAll({
            attributes: [
                "planId",
                [fn("COUNT", col("id")), "count"],
                [fn("SUM", col("amount")), "total"],
            ],
            where: { status: "SUCCESS" } as any,
            group: ["planId"],
            raw: true,
        });

        // Find most popular plan name
        let mostPopularPlan = "N/A";
        if (planBreakdown.length > 0) {
            const top = planBreakdown.sort((a: any, b: any) => Number(b.count) - Number(a.count))[0];
            if (top.planId) {
                const plan = await Plan.findByPk(top.planId);
                if (plan) mostPopularPlan = plan.name;
            }
        }

        // Monthly revenue trend
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const monthlyTrend = await PaymentTransaction.findAll({
            attributes: [
                [fn("date_trunc", "month", col("createdAt")), "month"],
                [fn("SUM", col("amount")), "revenue"],
                [fn("COUNT", col("id")), "count"],
            ],
            where: {
                status: "SUCCESS",
                createdAt: { [Op.gte]: sixMonthsAgo },
            } as any,
            group: [fn("date_trunc", "month", col("createdAt"))],
            order: [[fn("date_trunc", "month", col("createdAt")), "ASC"]],
            raw: true,
        });

        return {
            totalRevenue: totalRevenue / 100,
            totalUsers,
            activeSubscriptions,
            expiredSubscriptions: expiredCount,
            monthlyRevenue: monthlyRevenue / 100,
            yearlyRevenue: yearlyRevenue / 100,
            todayRevenue: todayRevenue / 100,
            failedPayments,
            pendingPayments,
            renewalsToday,
            totalTransactions: allTransactions.length,
            mostPopularPlan,
            successRate: allTransactions.length > 0
                ? Math.round((allTransactions.filter(t => t.status === "SUCCESS").length / allTransactions.length) * 100)
                : 0,
            monthlyTrend: monthlyTrend.map((m: any) => ({
                month: m.month,
                revenue: Number(m.revenue) / 100,
                count: Number(m.count),
            })),
            recentTransactions: allTransactions.slice(0, 20),
        };
    }

    // ===================== WEBHOOK SIGNATURE VERIFICATION =====================

    verifyWebhookSignature(rawBody: string, timestamp: string, signature: string): boolean {
        const secret = process.env.CASHFREE_SECRET_KEY || "";
        const data = timestamp + rawBody;
        const generated = crypto.createHmac("sha256", secret).update(data).digest("base64");
        return generated === signature;
    }
}