import { Response, NextFunction } from "express";
import { PaymentService } from "../services/PaymentService";

const paymentService = new PaymentService();

/**
 * Middleware to check if the user has an active subscription.
 * If not active, denies access to premium features (signals, etc.)
 */
export async function subscriptionMiddleware(req: any, res: Response, next: NextFunction) {
    try {
        const { hasAccess, reason } = await paymentService.checkUserAccess(req.user.userId);

        if (!hasAccess) {
            res.status(403).json({
                success: false,
                message: "Subscription required to access this resource",
                error: reason,
                code: "SUBSCRIPTION_REQUIRED",
            });
            return;
        }

        next();
    } catch (err: any) {
        res.status(500).json({
            success: false,
            message: "Error checking subscription status",
            error: err.message,
        });
    }
}