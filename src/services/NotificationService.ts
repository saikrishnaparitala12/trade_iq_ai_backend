import { Notification, NotificationType } from "../models/Notification";
import { Op } from "sequelize";

export class NotificationService {

    /**
     * Create an in-app notification for a user
     */
    async create(data: {
        userId: string;
        type: NotificationType;
        title: string;
        message?: string;
        subscriptionId?: string;
        transactionId?: string;
        metadata?: object;
    }) {
        return await Notification.create(data as any);
    }

    /**
     * Get all notifications for a user, newest first
     */
    async getUserNotifications(userId: string, limit: number = 50) {
        return await Notification.findAll({
            where: { userId } as any,
            order: [["createdAt", "DESC"]],
            limit,
        });
    }

    /**
     * Get unread notification count for a user
     */
    async getUnreadCount(userId: string): Promise<number> {
        return await Notification.count({
            where: { userId, isRead: false } as any,
        });
    }

    /**
     * Mark a single notification as read
     */
    async markAsRead(notificationId: string, userId: string) {
        const notification = await Notification.findOne({
            where: { id: notificationId, userId } as any,
        });
        if (!notification) throw new Error("Notification not found");
        await notification.update({
            isRead: true,
            readAt: new Date(),
        } as any);
        return notification;
    }

    /**
     * Mark all notifications as read for a user
     */
    async markAllAsRead(userId: string) {
        await Notification.update(
            { isRead: true, readAt: new Date() } as any,
            { where: { userId, isRead: false } as any }
        );
        return { success: true };
    }

    /**
     * Delete a notification
     */
    async delete(notificationId: string, userId: string) {
        const notification = await Notification.findOne({
            where: { id: notificationId, userId } as any,
        });
        if (!notification) throw new Error("Notification not found");
        await notification.destroy();
        return { success: true };
    }

    /**
     * Delete all read notifications older than 30 days
     */
    async cleanupOldNotifications() {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        await Notification.destroy({
            where: {
                isRead: true,
                createdAt: { [Op.lt]: thirtyDaysAgo },
            } as any,
        });
    }
}