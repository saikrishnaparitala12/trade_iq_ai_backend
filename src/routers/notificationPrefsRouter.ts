import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { NotificationPrefsService } from "../services/NotificationPrefsService";

const router = Router();

const notificationPrefsService =
    new NotificationPrefsService();

router.post(
    "/",
    handleRequest(async (req) => {

        return await notificationPrefsService
            .createNotificationPrefs(
                req.body
            );
    })
);

router.get(
    "/",
    handleRequest(async (req) => {

        const page =
            Number(req.query.page) || 1;

        const pageSize =
            Number(req.query.pageSize) || 10;

        return await notificationPrefsService
            .getAllNotificationPrefs(
                page,
                pageSize
            );
    })
);

router.get(
    "/:userId",
    handleRequest(async (req) => {

        return await notificationPrefsService
            .getNotificationPrefsByUserId(
                req.params.userId as any
            );
    })
);

router.put(
    "/:userId",
    handleRequest(async (req) => {

        return await notificationPrefsService
            .updateNotificationPrefs(
                req.params.userId as any,
                req.body
            );
    })
);

router.delete(
    "/:userId",
    handleRequest(async (req) => {

        return await notificationPrefsService
            .deleteNotificationPrefs(
                req.params.userId as any
            );
    })
);

export default router;