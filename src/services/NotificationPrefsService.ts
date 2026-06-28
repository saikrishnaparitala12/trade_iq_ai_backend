import { NotificationPrefsRepository } from "../repositories/NotificationPrefsRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";

export class NotificationPrefsService {

    private readonly notificationPrefsRepository =
        new NotificationPrefsRepository();

    async createNotificationPrefs(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const notificationPrefs =
                await this.notificationPrefsRepository
                    .createNotificationPrefs(
                        payload,
                        transaction
                    );

            await transaction.commit();

            return notificationPrefs;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating notification prefs: ${error}`
            );

            throw error;
        }
    }

    async getNotificationPrefsByUserId(
        userId: string
    ) {

        return await this.notificationPrefsRepository
            .getNotificationPrefsByUserId(
                userId
            );
    }

    async getAllNotificationPrefs(
        page: number,
        pageSize: number
    ) {

        return await this.notificationPrefsRepository
            .getAllNotificationPrefs(
                page,
                pageSize
            );
    }

    async updateNotificationPrefs(
        userId: string,
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {
            // upsert — create if not exists
            let notificationPrefs =
                await this.notificationPrefsRepository
                    .getNotificationPrefsByUserId(userId)
                    .catch(() => null);

            if (!notificationPrefs) {
                notificationPrefs = await this.notificationPrefsRepository
                    .createNotificationPrefs({
                        userId,
                        newSignals: true,
                        stopLossHit: true,
                        dailySummary: false,
                        productUpdates: false,
                        emailMarketing: false,
                        ...payload,
                    }, transaction);
            } else {
                notificationPrefs = await this.notificationPrefsRepository
                    .updateNotificationPrefs(userId, payload);
            }

            await transaction.commit();
            return notificationPrefs;

        } catch (error) {

            await transaction.rollback();
            throw error;
        }
    }

    async deleteNotificationPrefs(
        userId: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.notificationPrefsRepository
                    .deleteNotificationPrefs(
                        userId
                    );

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }
}

export default NotificationPrefsService;