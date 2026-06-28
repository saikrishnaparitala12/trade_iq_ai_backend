import speakeasy from "speakeasy";
import QRCode from "qrcode";
import { User } from "../models/User";
import { HttpError } from "../utils/responseHandler";

export class TwoFAService {

    async setup2FA(userId: string) {
        const user = await User.findByPk(userId);
        if (!user) throw new HttpError("User not found", 404);

        const secret = speakeasy.generateSecret({
            name: `TradeIQ AI (${user.email})`,
            issuer: "TradeIQ AI",
        });

        // save secret temporarily (not enabled yet)
        await user.update({ twoFASecret: secret.base32 } as any);

        const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url!);

        return {
            secret: secret.base32,
            qrCode: qrCodeUrl,
            otpauthUrl: secret.otpauth_url,
        };
    }

    async verify2FA(userId: string, token: string) {
        const user = await User.findByPk(userId);
        if (!user) throw new HttpError("User not found", 404);
        if (!(user as any).twoFASecret) throw new HttpError("2FA not set up", 400);

        const valid = speakeasy.totp.verify({
            secret: (user as any).twoFASecret,
            encoding: "base32",
            token,
            window: 1,
        });

        if (!valid) throw new HttpError("Invalid 2FA code", 400);

        await user.update({ twoFAEnabled: true } as any);
        return { message: "2FA enabled successfully" };
    }

    async disable2FA(userId: string, token: string) {
        const user = await User.findByPk(userId);
        if (!user) throw new HttpError("User not found", 404);

        const valid = speakeasy.totp.verify({
            secret: (user as any).twoFASecret ?? "",
            encoding: "base32",
            token,
            window: 1,
        });

        if (!valid) throw new HttpError("Invalid 2FA code", 400);

        await user.update({ twoFAEnabled: false, twoFASecret: null } as any);
        return { message: "2FA disabled" };
    }

    verifyToken(secret: string, token: string): boolean {
        return speakeasy.totp.verify({
            secret,
            encoding: "base32",
            token,
            window: 1,
        });
    }
}
