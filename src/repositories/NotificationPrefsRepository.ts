import { NotificationPrefs } from "../models/NotificationPrefs";
import { CreateNotificationPrefsAttributes } from "../models/NotificationPrefs";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";
export class NotificationPrefsRepository {

    async createNotificationPrefs(
        payload: CreateNotificationPrefsAttributes,
        transaction?: any
    ) {

        try {

            const existingPrefs =
                await NotificationPrefs.findByPk(
                    payload.userId
                );

            if (existingPrefs) {
                throw new HttpError(
                    "Notification preferences already exist for this user",
                    409
                );
            }

            return await NotificationPrefs.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating notification preferences: ${error}`
            );

            throw error;
        }
    }

    async getNotificationPrefsByUserId(
        userId: string
    ) {

        const notificationPrefs =
            await NotificationPrefs.findByPk(
                userId
            );

        if (!notificationPrefs) {
            throw new HttpError(
                "Notification Preferences not found",
                404
            );
        }

        return notificationPrefs;
    }

    async getAllNotificationPrefs(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await NotificationPrefs.findAndCountAll({
                offset,
                limit: pageSize,
                order: [["updatedAt", "DESC"]],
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

    async updateNotificationPrefs(
        userId: string,
        payload: Partial<CreateNotificationPrefsAttributes>
    ) {

        const notificationPrefs =
            await this.getNotificationPrefsByUserId(
                userId
            );

        await notificationPrefs.update(payload);

        return notificationPrefs;
    }

    async deleteNotificationPrefs(
        userId: string
    ) {

        const notificationPrefs =
            await this.getNotificationPrefsByUserId(
                userId
            );

        await notificationPrefs.destroy();

        return {
            message:
                "Notification Preferences deleted successfully",
        };
    }
}