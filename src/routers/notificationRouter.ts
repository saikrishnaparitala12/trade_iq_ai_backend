import { Router } from "express";
import { handleRequest, HttpError } from "../utils/responseHandler";
import { authMiddleware } from "../middleware/authMiddleware";
import { NotificationService } from "../services/NotificationService";

const router = Router();
const notificationService = new NotificationService();

// Get all notifications for the current user
router.get("/", authMiddleware, handleRequest(async (req: any) => {
    const limit = Number(req.query.limit) || 50;
    return await notificationService.getUserNotifications(req.user.userId, limit);
}));

// Get unread notification count
router.get("/unread-count", authMiddleware, handleRequest(async (req: any) => {
    const count = await notificationService.getUnreadCount(req.user.userId);
    return { count };
}));

// Mark a single notification as read
router.patch("/:id/read", authMiddleware, handleRequest(async (req: any) => {
    return await notificationService.markAsRead(req.params.id, req.user.userId);
}));

// Mark all notifications as read
router.post("/read-all", authMiddleware, handleRequest(async (req: any) => {
    return await notificationService.markAllAsRead(req.user.userId);
}));

// Delete a notification
router.delete("/:id", authMiddleware, handleRequest(async (req: any) => {
    return await notificationService.delete(req.params.id, req.user.userId);
}));

export default router;