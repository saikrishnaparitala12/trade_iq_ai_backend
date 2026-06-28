import { SubscriptionRepository } from "../repositories/SubscriptionRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";
import { PlanRepository } from "../repositories/PlanRepository";
import { sendEmail, newSignalEmailHtml } from "./EmailService";

export class SubscriptionService {
    private readonly planRepository = new PlanRepository();
    private readonly subscriptionRepository = new SubscriptionRepository();

    async createSubscription(payload: any) {
        const sequelize = getSequelizeInstance();
        const transaction = await sequelize.transaction();
        try {
            const subscription = await this.subscriptionRepository.createSubscription(payload, transaction);
            await transaction.commit();
            return subscription;
        } catch (error) {
            await transaction.rollback();
            logger.error(`Error creating subscription: ${error}`);
            throw error;
        }
    }

    async getSubscriptionById(id: string) {
        return await this.subscriptionRepository.getSubscriptionById(id);
    }

    async getSubscriptionByUserId(userId: string) {
        return await this.subscriptionRepository.getSubscriptionByUserId(userId);
    }

    async getAllSubscriptions(page: number, pageSize: number) {
        return await this.subscriptionRepository.getAllSubscriptions(page, pageSize);
    }

    async updateSubscription(id: string, payload: any) {
        const sequelize = getSequelizeInstance();
        const transaction = await sequelize.transaction();
        try {
            const subscription = await this.subscriptionRepository.updateSubscription(id, payload);
            await transaction.commit();
            return subscription;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async cancelSubscription(id: string) {
        const sequelize = getSequelizeInstance();
        const transaction = await sequelize.transaction();
        try {
            const subscription = await this.subscriptionRepository.cancelSubscription(id);
            await transaction.commit();
            return subscription;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async cancelSubscriptionByUser(userId: string) {
        const subscription = await this.subscriptionRepository.getSubscriptionByUserId(userId);
        if (!subscription) throw new Error("No active subscription found");
        return await this.cancelSubscription(subscription.id);
    }

    async deleteSubscription(id: string) {
        const sequelize = getSequelizeInstance();
        const transaction = await sequelize.transaction();
        try {
            const response = await this.subscriptionRepository.deleteSubscription(id);
            await transaction.commit();
            return response;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async getPlans() {
        return await this.planRepository.getAllPlans(1, 100);
    }

    async sendNewSignalEmail(signalData: {
        symbol: string; direction: string; entry: number;
        target: number; stop: number; confidence: number; tier: string; rationale?: string;
    }) {
        try {
            const { User } = await import("../models/User");
            const { Subscription } = await import("../models/Subscription");
            const { Plan } = await import("../models/Plan");

            const eligibleTiers: string[] = [];
            if (signalData.tier === "STARTER") eligibleTiers.push("STARTER", "PRO", "ELITE");
            else if (signalData.tier === "PRO") eligibleTiers.push("PRO", "ELITE");
            else eligibleTiers.push("ELITE");

            const plans = await Plan.findAll({ where: { tier: eligibleTiers } as any });
            const planIds = plans.map((p) => p.id);
            const subs = await Subscription.findAll({ where: { planId: planIds, status: "ACTIVE" } as any });
            const userIds = (subs as any[]).map((s) => s.userId);
            const users = await User.findAll({ where: { id: userIds } as any, attributes: ["id", "email", "fullName"] });

            const html = newSignalEmailHtml(signalData);
            const subject = `🚨 New Signal: ${signalData.symbol} ${signalData.direction.toUpperCase()} — TradeIQ AI`;

            await Promise.allSettled(
                users.map((u) => sendEmail(u.email, subject, html))
            );
            logger.info(`Signal emails sent to ${users.length} subscribers`);
        } catch (e) {
            logger.error(`sendNewSignalEmail failed: ${e}`);
        }
    }
}

export default SubscriptionService;
