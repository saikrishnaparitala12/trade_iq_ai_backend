import { RefreshToken } from "../models/RefreshToken";
import { CreateRefreshTokenAttributes } from "../models/RefreshToken";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";
export class RefreshTokenRepository {

    async createRefreshToken(
        payload: CreateRefreshTokenAttributes,
        transaction?: any
    ) {

        try {

            return await RefreshToken.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating refresh token: ${error}`
            );

            throw error;
        }
    }

    async getRefreshTokenById(
        id: string
    ) {

        const refreshToken =
            await RefreshToken.findByPk(id);

        if (!refreshToken) {
            throw new HttpError(
                "Refresh Token not found",
                404
            );
        }

        return refreshToken;
    }

    async getRefreshTokenByHash(
        tokenHash: string
    ) {

        return await RefreshToken.findOne({
            where: {
                tokenHash,
            },
        });
    }

    async getRefreshTokensByUserId(
        userId: string
    ) {

        return await RefreshToken.findAll({
            where: {
                userId,
            },
            order: [["createdAt", "DESC"]],
        });
    }

    async revokeRefreshToken(
        id: string
    ) {

        const refreshToken =
            await this.getRefreshTokenById(id);

        await refreshToken.update({
            revokedAt: new Date(),
        });

        return refreshToken;
    }

    async deleteRefreshToken(
        id: string
    ) {

        const refreshToken =
            await this.getRefreshTokenById(id);

        await refreshToken.destroy();

        return {
            message:
                "Refresh Token deleted successfully",
        };
    }
}