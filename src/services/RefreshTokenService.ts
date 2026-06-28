import { RefreshTokenRepository } from "../repositories/RefreshTokenRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";

export class RefreshTokenService {

    private readonly refreshTokenRepository =
        new RefreshTokenRepository();

    async createRefreshToken(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const refreshToken =
                await this.refreshTokenRepository
                    .createRefreshToken(
                        payload,
                        transaction
                    );

            await transaction.commit();

            return refreshToken;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating refresh token: ${error}`
            );

            throw error;
        }
    }

    async getRefreshTokenById(
        id: string
    ) {

        return await this.refreshTokenRepository
            .getRefreshTokenById(id);
    }

    async getRefreshTokenByHash(
        tokenHash: string
    ) {

        return await this.refreshTokenRepository
            .getRefreshTokenByHash(
                tokenHash
            );
    }

    async getRefreshTokensByUserId(
        userId: string
    ) {

        return await this.refreshTokenRepository
            .getRefreshTokensByUserId(
                userId
            );
    }

    async revokeRefreshToken(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const token =
                await this.refreshTokenRepository
                    .revokeRefreshToken(id);

            await transaction.commit();

            return token;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async deleteRefreshToken(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.refreshTokenRepository
                    .deleteRefreshToken(id);

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }
}

export default RefreshTokenService;