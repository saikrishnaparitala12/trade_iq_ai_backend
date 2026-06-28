import { PaymentConfig } from "../models/PaymentConfig";
import { Plan } from "../models/Plan";
import { HttpError } from "../utils/responseHandler";

export class PaymentConfigService {

    /**
     * Get the active payment configuration
     */
    async getConfig() {
        let config = await PaymentConfig.findOne({
            where: { isActive: true } as any,
            order: [["createdAt", "DESC"]],
        });

        // If no config exists, create a default one
        if (!config) {
            config = await PaymentConfig.create({
                configKey: "DEFAULT",
                upiId: process.env.UPI_ID || "",
                upiName: process.env.UPI_NAME || "TradeIQ AI",
                cashfreeAppId: process.env.CASHFREE_APP_ID || "",
                cashfreeSecretKey: process.env.CASHFREE_SECRET_KEY || "",
                cashfreeEnv: process.env.CASHFREE_ENV || "sandbox",
                currency: process.env.PAYMENT_CURRENCY || "INR",
                isActive: true,
                description: "Default payment configuration"
            });
        }

        const plans = await Plan.findAll({
            where: { isActive: true } as any,
            order: [["priceMonthly", "ASC"]],
        });

        return {
            id: config.id,
            upiId: config.upiId || "",
            upiName: config.upiName || "TradeIQ AI",
            currency: config.currency || "INR",
            cashfreeAppId: config.cashfreeAppId || "",
            cashfreeSecretKey: config.cashfreeSecretKey ? "••••••" : "",
            cashfreeEnv: config.cashfreeEnv || "sandbox",
            created_at: config.createdAt,
            updated_at: config.updatedAt,
            plans: plans.map((p) => ({
                id: p.id,
                tier: p.tier,
                name: p.name,
                planType: p.planType,
                currency: p.currency,
                priceMonthly: p.priceMonthly,
                priceQuarterly: p.priceQuarterly,
                priceYearly: p.priceYearly,
                features: p.features ?? [],
                isActive: p.isActive,
            })),
        };
    }

    /**
     * Update payment configuration (persistent DB storage)
     */
    async updateConfig(body: {
        upiId?: string;
        upiName?: string;
        cashfreeAppId?: string;
        cashfreeSecretKey?: string;
        cashfreeEnv?: string;
        currency?: string;
    }) {
        let config = await PaymentConfig.findOne({
            where: { isActive: true } as any,
            order: [["createdAt", "DESC"]],
        });

        if (!config) {
            config = await PaymentConfig.create({
                configKey: "DEFAULT",
                isActive: true,
                ...body,
            } as any);
        } else {
            await config.update(body as any);
        }

        // Also update runtime env vars for immediate effect
        if (body.upiId) process.env.UPI_ID = body.upiId;
        if (body.upiName) process.env.UPI_NAME = body.upiName;
        if (body.cashfreeAppId) process.env.CASHFREE_APP_ID = body.cashfreeAppId;
        if (body.cashfreeEnv) process.env.CASHFREE_ENV = body.cashfreeEnv;
        if (body.currency) process.env.PAYMENT_CURRENCY = body.currency;

        return { success: true, message: "Payment config updated successfully" };
    }

    /**
     * Update a plan's pricing
     */
    async updatePlan(planId: string, body: {
        priceMonthly?: number;
        priceQuarterly?: number;
        priceYearly?: number;
        features?: string[];
        name?: string;
        isActive?: boolean;
        planType?: string;
        currency?: string;
    }) {
        const plan = await Plan.findByPk(planId);
        if (!plan) throw new HttpError("Plan not found", 404);

        await plan.update(body as any);
        return plan;
    }

    /**
     * Create a new plan
     */
    async createPlan(body: {
        tier: string;
        name: string;
        planType?: string;
        currency?: string;
        priceMonthly?: number;
        priceQuarterly?: number;
        priceYearly?: number;
        features?: string[];
        isActive: boolean;
    }) {
        const plan = await Plan.create(body as any);
        return plan;
    }
}