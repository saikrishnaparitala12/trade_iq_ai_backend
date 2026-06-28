
import { AuthRepository } from "../repositories/AuthRepository";
import { UserRepository } from "../repositories/UserRepository";
import { getSequelizeInstance } from "../models";
import { HttpError } from "../utils/responseHandler";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { hashPassword } from "../utils/hashPassword";

import {
    comparePassword,
    generateAccessToken,
    generateRefreshToken,
} from "../utils/auth";
export class AuthService {

    private readonly authRepository =
        new AuthRepository();

    private readonly userRepository =
        new UserRepository();

    async signup(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const existingUser =
                await this.authRepository
                    .getUserByEmail(
                        payload.email
                    );

            if (existingUser) {

                throw new HttpError(
                    "Email already exists",
                    409
                );
            }

            payload.passwordHash =
                await hashPassword(
                    payload.password
                );

            delete payload.password;

            // Accept role from payload if it's a valid role, otherwise default to USER
            const allowedRoles = ["USER", "ADMIN"];
            payload.role = allowedRoles.includes(payload.role) ? payload.role : "USER";
            payload.isActive = true;
            payload.emailVerified = false;
            payload.twoFAEnabled = false;
            payload.timezone = payload.timezone || "UTC";

            // resolve referral code if provided
            if (payload.referralCode) {
                const { User } = await import("../models/User");
                const ref = await User.findOne({ where: { referralCode: payload.referralCode } as any });
                payload.referredById = ref?.id ?? undefined;
            }

            // always generate a fresh unique referral code for the new user
            payload.referralCode = crypto.randomUUID();

            const user =
                await this.userRepository
                    .createUser(
                        payload,
                        transaction
                    );

            await transaction.commit();

            const tokenPayload = {
                userId: user.id,
                email: user.email,
                role: user.role,
            };

            const accessToken = generateAccessToken(tokenPayload);
            const refreshToken = generateRefreshToken(tokenPayload);

            const tokenHash = crypto
                .createHash("sha256")
                .update(refreshToken)
                .digest("hex");

            await this.authRepository.createRefreshToken({
                userId: user.id,
                tokenHash,
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            });

            return { user, accessToken, refreshToken };

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async login(
        email: string,
        password: string
    ) {

        const user =
            await this.authRepository
                .getUserByEmail(
                    email
                );

        if (!user) {

            throw new HttpError(
                "Invalid credentials",
                401
            );
        }

        const isValid =
            await comparePassword(
                password,
                user.passwordHash
            );

        if (!isValid) {

            throw new HttpError(
                "Invalid credentials",
                401
            );
        }

        const payload = {
            userId: user.id,
            email: user.email,
            role: user.role
        };

        const accessToken =
            generateAccessToken(
                payload
            );

        const refreshToken =
            generateRefreshToken(
                payload
            );

        const tokenHash =
            crypto
                .createHash("sha256")
                .update(refreshToken)
                .digest("hex");

        await this.authRepository
            .createRefreshToken({
                userId: user.id,
                tokenHash,
                expiresAt:
                    new Date(
                        Date.now() +
                        30 * 24 * 60 * 60 * 1000
                    )
            });

        return {
            user,
            accessToken,
            refreshToken
        };
    }

    async me(
        userId: string
    ) {

        return await this.authRepository
            .getUserById(
                userId
            );
    }

    async logout(
        refreshToken: string
    ) {

        const tokenHash =
            crypto
                .createHash("sha256")
                .update(refreshToken)
                .digest("hex");

        await this.authRepository
            .revokeRefreshToken(
                tokenHash
            );

        return {
            message:
                "Logout successful"
        };
    }
    async refresh(
        refreshToken: string
    ) {

        try {

            const decoded: any =
                jwt.verify(
                    refreshToken,
                    process.env.JWT_REFRESH_SECRET!
                );

            const tokenHash =
                crypto
                    .createHash("sha256")
                    .update(refreshToken)
                    .digest("hex");

            const storedToken =
                await this.authRepository
                    .getRefreshTokenByHash(
                        tokenHash
                    );

            if (!storedToken) {

                throw new HttpError(
                    "Invalid refresh token",
                    401
                );
            }

            const accessToken =
                generateAccessToken({
                    userId: decoded.userId,
                    email: decoded.email,
                    role: decoded.role,
                });

            return {
                accessToken,
            };

        } catch {

            throw new HttpError(
                "Invalid refresh token",
                401
            );
        }
    }
}