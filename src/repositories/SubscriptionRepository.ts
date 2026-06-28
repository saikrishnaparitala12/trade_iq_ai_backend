import { Subscription } from "../models/Subscription";
import { CreateSubscriptionAttributes } from "../models/Subscription";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";
export class SubscriptionRepository {

    async createSubscription(
        payload: CreateSubscriptionAttributes,
        transaction?: any
    ) {

        try {

            return await Subscription.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating subscription: ${error}`
            );

            throw error;
        }
    }

    async getSubscriptionById(
        id: string
    ) {

        const subscription =
            await Subscription.findByPk(id);

        if (!subscription) {
            throw new HttpError(
                "Subscription not found",
                404
            );
        }

        return subscription;
    }

    async getAllSubscriptions(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await Subscription.findAndCountAll({
                offset,
                limit: pageSize,
                order: [["createdAt", "DESC"]],
            });

        return {
            data: rows,
            total: count,
            currentPage: page,
            totalPages: Math.ceil(
                count / pageSize
            ),
        };
    }

    async updateSubscription(
        id: string,
        payload: Partial<CreateSubscriptionAttributes>
    ) {

        const subscription =
            await this.getSubscriptionById(id);

        await subscription.update(payload);

        return subscription;
    }

    async cancelSubscription(
        id: string
    ) {

        const subscription =
            await this.getSubscriptionById(id);

        await subscription.update({
            status: "CANCELED",
            canceledAt: new Date(),
        });

        return subscription;
    }

    async deleteSubscription(
        id: string
    ) {

        const subscription =
            await this.getSubscriptionById(id);

        await subscription.destroy();

        return {
            message:
                "Subscription deleted successfully",
        };
    }
    async getSubscriptionByUserId(userId: string) {
        return await Subscription.findOne({ where: { userId } });
    }

    async getSubscriptionByStripeId(stripeSubscriptionId: string) {
        return await Subscription.findOne({ where: { stripeSubscriptionId } as any });
    }
    async updateStripeSubscription(
        id: string,
        payload: {
            stripeCustomerId?: string;
            stripeSubscriptionId?: string;
        }
    ) {

        const subscription =
            await this.getSubscriptionById(
                id
            );

        await subscription.update(
            payload
        );

        return subscription;
    }
}