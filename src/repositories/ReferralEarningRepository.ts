import { ReferralEarning } from "../models/ReferralEarning";
import { CreateReferralEarningAttributes } from "../models/ReferralEarning";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";
import { User } from "../models/User";


export class ReferralEarningRepository {

    async createReferralEarning(
        payload: CreateReferralEarningAttributes,
        transaction?: any
    ) {

        try {

            return await ReferralEarning.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating referral earning: ${error}`
            );

            throw error;
        }
    }

    async getReferralEarningById(
        id: string
    ) {

        const referralEarning =
            await ReferralEarning.findByPk(id);

        if (!referralEarning) {
            throw new HttpError(
                "Referral Earning not found",
                404
            );
        }

        return referralEarning;
    }

    async getAllReferralEarnings(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await ReferralEarning.findAndCountAll({
                offset,
                limit: pageSize,
                order: [["createdAt", "DESC"]],
            });

        return {
            data: rows,
            total: count,
            currentPage: page,
            totalPages: Math.ceil(
                count / pageSize
            ),
        };
    }

    async updateReferralEarning(
        id: string,
        payload: Partial<CreateReferralEarningAttributes>
    ) {

        const referralEarning =
            await this.getReferralEarningById(id);

        await referralEarning.update(payload);

        return referralEarning;
    }

    async deleteReferralEarning(
        id: string
    ) {

        const referralEarning =
            await this.getReferralEarningById(id);

        await referralEarning.destroy();

        return {
            message:
                "Referral Earning deleted successfully",
        };
    }

    async getMyReferralProfile(
        userId: string
    ) {

        return await User.findByPk(
            userId,
            {
                attributes: [
                    "id",
                    "fullName",
                    "email",
                    "referralCode"
                ]
            }
        );
    }
    async getReferredUsers(
        userId: string
    ) {

        return await User.findAll({
            where: {
                referredById: userId
            },
            attributes: [
                "id",
                "fullName",
                "email",
                "createdAt"
            ],
            order: [
                ["createdAt", "DESC"]
            ]
        });
    }
    async getReferralEarnings(
        userId: string
    ) {

        return await ReferralEarning.findAll({
            where: {
                earnerId: userId
            },
            order: [
                ["createdAt", "DESC"]
            ]
        });
    }
}