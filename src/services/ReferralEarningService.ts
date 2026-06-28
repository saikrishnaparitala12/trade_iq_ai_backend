import { ReferralEarningRepository } from "../repositories/ReferralEarningRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";

export class ReferralEarningService {

    private readonly referralEarningRepository =
        new ReferralEarningRepository();

    async createReferralEarning(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const referralEarning =
                await this.referralEarningRepository
                    .createReferralEarning(
                        payload,
                        transaction
                    );

            await transaction.commit();

            return referralEarning;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating referral earning: ${error}`
            );

            throw error;
        }
    }

    async getReferralEarningById(
        id: string
    ) {

        return await this.referralEarningRepository
            .getReferralEarningById(id);
    }

    async getAllReferralEarnings(
        page: number,
        pageSize: number
    ) {

        return await this.referralEarningRepository
            .getAllReferralEarnings(
                page,
                pageSize
            );
    }

    async updateReferralEarning(
        id: string,
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const referralEarning =
                await this.referralEarningRepository
                    .updateReferralEarning(
                        id,
                        payload
                    );

            await transaction.commit();

            return referralEarning;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async deleteReferralEarning(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.referralEarningRepository
                    .deleteReferralEarning(id);

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }
    async getMyReferralProfile(
        userId: string
    ) {

        return await this
            .referralEarningRepository
            .getMyReferralProfile(
                userId
            );
    }
    async getMyReferrals(
        userId: string
    ) {

        return await this
            .referralEarningRepository
            .getReferredUsers(
                userId
            );
    }
    async getMyReferralEarnings(
        userId: string
    ) {

        return await this
            .referralEarningRepository
            .getReferralEarnings(
                userId
            );
    }
}

export default ReferralEarningService;