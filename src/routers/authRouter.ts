import { Router } from "express";
import { handleRequest, HttpError } from "../utils/responseHandler";
import { AuthService } from "../services/AuthService";
import { authMiddleware } from "../middleware/authMiddleware";
import { authLimiter } from "../middleware/authLimiter";
import { TwoFAService } from "../services/TwoFAService";
import { User } from "../models/User";
import crypto from "crypto";
import { sendEmail } from "../services/EmailService";
import { hashPassword } from "../utils/hashPassword";

const router = Router();
const authService = new AuthService();
const twoFAService = new TwoFAService();

// in-memory OTP store (use Redis in production)
const otpStore = new Map<string, { otp: string; expiresAt: number }>();

router.post("/signup", authLimiter, handleRequest(async (req) => {
    const { email, password, fullName } = req.body;
    if (!email || !password || !fullName) throw new HttpError("email, password, and fullName are required", 400);
    return await authService.signup(req.body);
}));

router.post("/login", authLimiter, handleRequest(async (req) => {
    const { email, password, twoFAToken } = req.body;
    if (!email || !password) throw new HttpError("email and password are required", 400);

    const result = await authService.login(email, password);
    const user = await User.findByPk((result as any).user.id);

    if (user?.twoFAEnabled) {
        if (!twoFAToken) return { requiresTwoFA: true, message: "2FA token required" };
        const valid = twoFAService.verifyToken((user as any).twoFASecret, twoFAToken);
        if (!valid) throw new HttpError("Invalid 2FA code", 401);
    }

    return result;
}));

// ── Forgot password ────────────────────────────────────────────────────────

// Step 1: request OTP (or skip if 2FA enabled)
router.post("/forgot-password", authLimiter, handleRequest(async (req) => {
    const { email } = req.body;
    if (!email) throw new HttpError("email is required", 400);

    const user = await User.findOne({ where: { email } as any });
    if (!user) {
        // don't reveal if email exists
        return { message: "If that email exists, a code has been sent.", requires2FA: false };
    }

    if (user.twoFAEnabled) {
        return { message: "Use your Google Authenticator code to reset your password.", requires2FA: true };
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    otpStore.set(email.toLowerCase(), { otp, expiresAt: Date.now() + 10 * 60 * 1000 }); // 10 min

    const { otpEmailHtml } = await import("../services/EmailService");
    await sendEmail(email, "TradeIQ AI — Password Reset Code", otpEmailHtml(otp));

    return { message: "If that email exists, a code has been sent.", requires2FA: false };
}));

// Step 2: verify OTP or 2FA token, then reset password
router.post("/reset-password", authLimiter, handleRequest(async (req) => {
    const { email, otp, twoFAToken, newPassword } = req.body;
    if (!email || !newPassword) throw new HttpError("email and newPassword are required", 400);
    if (newPassword.length < 8) throw new HttpError("Password must be at least 8 characters", 400);

    const user = await User.findOne({ where: { email } as any });
    if (!user) throw new HttpError("Invalid request", 400);

    if (user.twoFAEnabled) {
        if (!twoFAToken) throw new HttpError("2FA token is required", 400);
        const valid = twoFAService.verifyToken((user as any).twoFASecret, twoFAToken);
        if (!valid) throw new HttpError("Invalid 2FA code", 400);
    } else {
        if (!otp) throw new HttpError("OTP is required", 400);
        const stored = otpStore.get(email.toLowerCase());
        if (!stored) throw new HttpError("No OTP found. Request a new one.", 400);
        if (Date.now() > stored.expiresAt) {
            otpStore.delete(email.toLowerCase());
            throw new HttpError("OTP expired. Request a new one.", 400);
        }
        if (stored.otp !== otp) throw new HttpError("Invalid OTP", 400);
        otpStore.delete(email.toLowerCase());
    }

    const passwordHash = await hashPassword(newPassword);
    await user.update({ passwordHash });

    return { message: "Password reset successfully. You can now sign in." };
}));

// ── Other auth routes ──────────────────────────────────────────────────────

router.post("/logout", authMiddleware, handleRequest(async (req) => {
    if (!req.body.refreshToken) throw new HttpError("refreshToken is required", 400);
    return await authService.logout(req.body.refreshToken);
}));

router.get("/me", authMiddleware, handleRequest(async (req: any) => {
    return await authService.me(req.user.userId);
}));

router.post("/refresh", handleRequest(async (req) => {
    if (!req.body.refreshToken) throw new HttpError("refreshToken is required", 400);
    return await authService.refresh(req.body.refreshToken);
}));

export default router;
