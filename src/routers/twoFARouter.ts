import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { authMiddleware } from "../middleware/authMiddleware";
import { TwoFAService } from "../services/TwoFAService";

const router = Router();
const twoFAService = new TwoFAService();

// Setup — returns QR code
router.post("/setup", authMiddleware, handleRequest(async (req: any) => {
    return await twoFAService.setup2FA(req.user.userId);
}));

// Verify OTP and enable 2FA
router.post("/enable", authMiddleware, handleRequest(async (req: any) => {
    return await twoFAService.verify2FA(req.user.userId, req.body.token);
}));

// Disable 2FA
router.post("/disable", authMiddleware, handleRequest(async (req: any) => {
    return await twoFAService.disable2FA(req.user.userId, req.body.token);
}));

export default router;
