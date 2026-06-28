import { User } from "../models/User";
import { RefreshToken } from "../models/RefreshToken";
import { HttpError } from "../utils/responseHandler";

export class AuthRepository {

    async getUserByEmail(
        email: string
    ) {

        const user =
            await User.findOne({
                where: { email }
            });

        return user;
    }

    async getUserById(
        userId: string
    ) {

        const user =
            await User.findByPk(
                userId
            );

        if (!user) {
            throw new HttpError(
                "User not found",
                404
            );
        }

        return user;
    }

    async createRefreshToken(
        payload: any,
        transaction?: any
    ) {

        return await RefreshToken.create(
            payload,
            { transaction }
        );
    }

    async findRefreshToken(
        tokenHash: string
    ) {

        return await RefreshToken.findOne({
            where: {
                tokenHash
            }
        });
    }

    async revokeRefreshToken(
        tokenHash: string
    ) {

        const token =
            await this.findRefreshToken(
                tokenHash
            );

        if (!token) {
            return null;
        }

        await token.update({
            revokedAt:
                new Date()
        });

        return token;
    }
    async getRefreshTokenByHash(
        tokenHash: string
    ) {

        return await RefreshToken.findOne({
            where: {
                tokenHash,
                revokedAt: null
            } as any
        });
    }
}