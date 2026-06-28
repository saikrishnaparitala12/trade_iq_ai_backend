import cron from "node-cron";
import { Op } from "sequelize";
import { Subscription } from "../models/Subscription";
import { User } from "../models/User";
import { Plan } from "../models/Plan";
import { PaymentTransaction } from "../models/PaymentTransaction";
import { NotificationService } from "../services/NotificationService";
import { sendEmail, subscriptionExpiringHtml, subscriptionExpiredHtml, subscriptionRenewedHtml } from "../services/EmailService";

const notificationService = new NotificationService();

/** Grace period in days after subscription expiry */
const GRACE_PERIOD_DAYS = 3;

/**
 * Start the daily subscription cron job.
 * Runs daily at 2:00 AM IST to:
 * 1. Mark expired subscriptions (past grace period) as EXPIRED
 * 2. Move past-due subscriptions (in grace period) to EXPIRED
 * 3. Send expiry reminder emails at 7, 3, and 1 day
 * 4. Send in-app notifications for upcoming/current expirations
 * 5. Clean up old pending transactions, read notifications, and webhook logs
 */
export function startSubscriptionCron() {
    // Run daily at 2:00 AM IST = 20:30 UTC previous day
    cron.schedule("30 20 * * *", async () => {
        console.log("[SUBSCRIPTION CRON] Running daily subscription checks...");
        try {
            await checkExpiredSubscriptions();
            await sendExpiryReminders();
            await cleanupOldData();
        } catch (err) {
            console.error("[SUBSCRIPTION CRON] Failed:", err);
        }
    }, {
        timezone: "UTC",
    });

    // Hourly check for expired subscriptions (more timely expiry)
    cron.schedule("0 * * * *", async () => {
        console.log("[SUBSCRIPTION CRON] Hourly expiry check...");
        try {
            await checkExpiredSubscriptions();
        } catch (err) {
            console.error("[SUBSCRIPTION CRON] Hourly check failed:", err);
        }
    }, {
        timezone: "UTC",
    });

    // Weekly cleanup (Sundays at 3 AM)
    cron.schedule("0 3 * * 0", async () => {
        console.log("[SUBSCRIPTION CRON] Weekly cleanup...");
        try {
            await cleanupOldData();
        } catch (err) {
            console.error("[SUBSCRIPTION CRON] Weekly cleanup failed:", err);
        }
    }, {
        timezone: "UTC",
    });

    console.log("[SUBSCRIPTION CRON] Scheduled daily (2AM IST), hourly, and weekly cleanup");
}

/**
 * Find expired subscriptions (past grace period) and mark as EXPIRED
 */
async function checkExpiredSubscriptions() {
    const now = new Date();

    // Subscriptions that are past their grace period (periodEnd + grace days)
    const expiredSubscriptions = await Subscription.findAll({
        where: {
            status: { [Op.in]: ["ACTIVE", "PAST_DUE"] },
            currentPeriodEnd: { [Op.ne]: null },
        } as any,
        include: [
            { model: User, as: "user", attributes: ["id", "email", "fullName"] },
            { model: Plan, as: "plan", attributes: ["id", "name", "tier"] },
        ],
    });

    let expiredCount = 0;
    for (const sub of expiredSubscriptions) {
        if (!sub.currentPeriodEnd) continue;

        // Calculate grace end
        const graceEnd = new Date(sub.currentPeriodEnd);
        graceEnd.setDate(graceEnd.getDate() + GRACE_PERIOD_DAYS);

        // Only expire if past grace period end
        if (now > graceEnd) {
            try {
                const user = (sub as any).user as User;
                const plan = (sub as any).plan as Plan;

                // Check if already expired (status was already changed by checkUserAccess)
                if (sub.status === "EXPIRED") continue;

                await sub.update({ status: "EXPIRED" } as any);
                expiredCount++;

                if (user && plan) {
                    await notificationService.create({
                        userId: user.id,
                        type: "SUBSCRIPTION_EXPIRED",
                        title: "Subscription Expired",
                        message: `Your ${plan.name} plan has expired after the grace period. Renew now to regain access.`,
                        subscriptionId: sub.id,
                        metadata: { planName: plan.name, planTier: plan.tier },
                    });

                    await sendEmail(
                        user.email,
                        "TradeIQ AI — Your Subscription Has Expired",
                        subscriptionExpiredHtml(user.fullName, plan.name)
                    );
                }
            } catch (err) {
                console.error(`[SUBSCRIPTION CRON] Failed to process expired sub ${sub.id}:`, err);
            }
        } else if (now > sub.currentPeriodEnd && sub.status === "ACTIVE") {
            // Past period end but within grace period — mark as PAST_DUE
            await sub.update({ status: "PAST_DUE" } as any);
        }
    }

    console.log(`[SUBSCRIPTION CRON] Expired ${expiredCount} subscriptions (${expiredSubscriptions.length} total checked)`);
}

/**
 * Send reminders to users whose subscription is expiring soon
 */
async function sendExpiryReminders() {
    const now = new Date();
    const formatDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

    const reminderDays = [7, 3, 1];

    for (const daysBefore of reminderDays) {
        const targetDate = new Date(now);
        targetDate.setDate(targetDate.getDate() + daysBefore);

        const dayStart = new Date(targetDate);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(targetDate);
        dayEnd.setHours(23, 59, 59, 999);

        const expiringSubs = await Subscription.findAll({
            where: {
                status: { [Op.in]: ["ACTIVE", "PAST_DUE"] },
                currentPeriodEnd: {
                    [Op.between]: [dayStart, dayEnd],
                },
            } as any,
            include: [
                { model: User, as: "user", attributes: ["id", "email", "fullName"] },
                { model: Plan, as: "plan", attributes: ["id", "name", "tier"] },
            ],
        });

        if (expiringSubs.length === 0) continue;

        console.log(`[SUBSCRIPTION CRON] Sending ${daysBefore}-day reminders to ${expiringSubs.length} users`);

        for (const sub of expiringSubs) {
            try {
                const user = (sub as any).user as User;
                const plan = (sub as any).plan as Plan;
                if (!user || !plan || !sub.currentPeriodEnd) continue;

                const endDateStr = formatDate(sub.currentPeriodEnd);
                const type = daysBefore === 7 ? "EXPIRES_SOON" as const
                    : daysBefore === 3 ? "RENEW_REMINDER" as const
                    : "EXPIRES_TODAY" as const;
                const title = daysBefore === 1
                    ? "Your Subscription Expires Tomorrow"
                    : `Your Subscription Expires in ${daysBefore} Days`;
                const message = daysBefore === 1
                    ? `Your ${plan.name} plan expires TOMORROW (${endDateStr}). Renew now to avoid losing access.`
                    : `Your ${plan.name} plan expires in ${daysBefore} days (${endDateStr}). Renew to continue accessing premium features.`;

                await notificationService.create({
                    userId: user.id,
                    type,
                    title,
                    message,
                    subscriptionId: sub.id,
                    metadata: { daysRemaining: daysBefore, endDate: endDateStr, planName: plan.name },
                });

                await sendEmail(
                    user.email,
                    `TradeIQ AI — Your ${plan.name} Plan Expires in ${daysBefore} Day${daysBefore > 1 ? 's' : ''}`,
                    subscriptionExpiringHtml(user.fullName, plan.name, daysBefore, endDateStr)
                );
            } catch (err) {
                console.error(`[SUBSCRIPTION CRON] Failed to send reminder for sub ${sub.id}:`, err);
            }
        }
    }
}

/**
 * Clean up old/stale data:
 * - Delete PENDING transactions older than 7 days (abandoned orders)
 * - Delete read notifications older than 30 days
 * - Archive webhook logs older than 90 days (soft delete by marking)
 */
async function cleanupOldData() {
    const now = new Date();

    // 1. Delete abandoned PENDING transactions (older than 7 days)
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const deletedPending = await PaymentTransaction.destroy({
        where: {
            status: "PENDING",
            createdAt: { [Op.lt]: sevenDaysAgo },
        } as any,
    });
    if (deletedPending > 0) {
        console.log(`[SUBSCRIPTION CRON] Deleted ${deletedPending} abandoned PENDING transactions`);
    }

    // 2. Delete old read notifications
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const { Notification } = await import("../models/Notification");
    const deletedNotifs = await Notification.destroy({
        where: {
            isRead: true,
            createdAt: { [Op.lt]: thirtyDaysAgo },
        } as any,
    });
    if (deletedNotifs > 0) {
        console.log(`[SUBSCRIPTION CRON] Deleted ${deletedNotifs} old read notifications`);
    }

    // 3. Archive old webhook logs (mark as archived)
    const ninetyDaysAgo = new Date(now);
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const { WebhookLog } = await import("../models/WebhookLog");
    const archivedWebhooks = await WebhookLog.update(
        { status: "ARCHIVED" } as any,
        {
            where: {
                createdAt: { [Op.lt]: ninetyDaysAgo },
                status: { [Op.ne]: "ARCHIVED" },
            } as any,
        }
    );
    if (archivedWebhooks[0] > 0) {
        console.log(`[SUBSCRIPTION CRON] Archived ${archivedWebhooks[0]} old webhook logs`);
    }

    console.log("[SUBSCRIPTION CRON] Cleanup complete");
}