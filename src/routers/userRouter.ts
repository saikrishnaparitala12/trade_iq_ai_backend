import { Router } from "express";
import { handleRequest, HttpError } from "../utils/responseHandler";
import { UserService } from "../services/UserService";
import { authMiddleware } from "../middleware/authMiddleware";
import { NotificationPrefsService } from "../services/NotificationPrefsService";
import { SubscriptionService } from "../services/SubscriptionService";
import { NotificationPrefs } from "../models/NotificationPrefs";
import { Plan } from "../models/Plan";

const router = Router();
const userService = new UserService();
const notificationPrefsService = new NotificationPrefsService();
const subscriptionService = new SubscriptionService();

router.get(
    "/me",
    authMiddleware,
    handleRequest(async (req: any) => {
        const user = await userService.getCurrentUser(req.user.userId);

        const [subscriptionRaw, notificationPrefs] = await Promise.allSettled([
            subscriptionService.getSubscriptionByUserId(req.user.userId),
            NotificationPrefs.findByPk(req.user.userId),
        ]);

        let subscription = null;
        if (subscriptionRaw.status === "fulfilled" && subscriptionRaw.value) {
            const sub = subscriptionRaw.value;
            let plan = null;
            try { plan = sub.planId ? await Plan.findByPk(sub.planId) : null; } catch { plan = null; }
            subscription = { ...sub.toJSON(), plan: plan ? plan.toJSON() : null };
        }

        return {
            ...user.toJSON(),
            subscription,
            notificationPrefs: notificationPrefs.status === "fulfilled" ? notificationPrefs.value : null,
        };
    })
);

router.patch(
    "/me",
    authMiddleware,
    handleRequest(async (req: any) => {
        return await userService.updateProfile(req.user.userId, req.body);
    })
);

router.patch(
    "/me/password",
    authMiddleware,
    handleRequest(async (req: any) => {
        const { currentPassword, newPassword, password } = req.body;
        const newPass = newPassword ?? password;
        if (!newPass) throw new Error("newPassword is required");
        if (currentPassword) {
            const user = await userService.getCurrentUser(req.user.userId);
            const { comparePassword } = await import("../utils/auth");
            const valid = await comparePassword(currentPassword, user.passwordHash);
            if (!valid) throw new Error("Current password is incorrect");
        }
        return await userService.changePassword(req.user.userId, newPass);
    })
);

router.get(
    "/me/notifications",
    authMiddleware,
    handleRequest(async (req: any) => {
        try {
            return await notificationPrefsService.getNotificationPrefsByUserId(req.user.userId);
        } catch {
            return await notificationPrefsService.createNotificationPrefs({
                userId: req.user.userId,
                newSignals: true,
                stopLossHit: true,
                dailySummary: false,
                productUpdates: false,
                emailMarketing: false,
            });
        }
    })
);

router.patch(
    "/me/notifications",
    authMiddleware,
    handleRequest(async (req: any) => {
        const userId = req.user.userId;
        const existing = await NotificationPrefs.findByPk(userId);
        if (!existing) {
            return await notificationPrefsService.createNotificationPrefs({
                userId,
                newSignals: true,
                stopLossHit: true,
                dailySummary: false,
                productUpdates: false,
                emailMarketing: false,
                ...req.body,
            });
        }
        return await notificationPrefsService.updateNotificationPrefs(userId, req.body);
    })
);

router.delete(
    "/me",
    authMiddleware,
    handleRequest(async (req: any) => {
        return await userService.deleteCurrentUser(req.user.userId);
    })
);

router.post(
    "/",
    handleRequest(async (req) => {
        return await userService.createUser(req.body);
    })
);

router.get(
    "/",
    handleRequest(async (req) => {
        const page = Number(req.query.page) || 1;
        const pageSize = Number(req.query.pageSize) || 10;
        return await userService.getAllUsers(page, pageSize);
    })
);

router.get(
    "/:id",
    handleRequest(async (req) => {
        return await userService.getUserById(String(req.params.id));
    })
);

router.put(
    "/:id",
    handleRequest(async (req) => {
        return await userService.updateUser(String(req.params.id), req.body);
    })
);

router.delete(
    "/:id",
    handleRequest(async (req) => {
        return await userService.deleteUser(String(req.params.id));
    })
);

export default router;
