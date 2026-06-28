import { Op } from "sequelize";
import { Signal } from "../models/Signal";
import { CreateSignalAttributes } from "../models/Signal";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";
export class SignalRepository {

    async createSignal(
        payload: CreateSignalAttributes,
        transaction?: any
    ) {

        try {

            return await Signal.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating signal: ${error}`
            );

            throw error;
        }
    }

    async getSignalById(
        id: string
    ) {

        const signal =
            await Signal.findByPk(id);

        if (!signal) {
            throw new HttpError(
                "Signal not found",
                404
            );
        }

        return signal;
    }

    async getAllSignals(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await Signal.findAndCountAll({
                offset,
                limit: pageSize,
                order: [["publishedAt", "DESC"]],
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

    async searchSignals(
        search: string
    ) {

        return await Signal.findAll({
            where: {
                [Op.or]: [
                    {
                        symbol: {
                            [Op.iLike]:
                                `%${search}%`,
                        },
                    },
                    {
                        name: {
                            [Op.iLike]:
                                `%${search}%`,
                        },
                    },
                ],
            },
        });
    }

    async updateSignal(
        id: string,
        payload: Partial<CreateSignalAttributes>
    ) {

        const signal =
            await this.getSignalById(id);

        await signal.update(payload);

        return signal;
    }

    async deleteSignal(
        id: string
    ) {

        const signal =
            await this.getSignalById(id);

        await signal.destroy();

        return {
            message:
                "Signal deleted successfully",
        };
    }

    async getSignals(
        page: number,
        pageSize: number,
        filters: {
            status?: string;
            category?: string;
            direction?: string;
        }
    ) {

        const offset =
            (page - 1) * pageSize;

        const where: any = {};

        if (filters.status) {
            where.status =
                filters.status;
        }

        if (filters.category) {
            where.category =
                filters.category;
        }

        if (filters.direction) {
            where.direction =
                filters.direction;
        }

        const { rows, count } =
            await Signal.findAndCountAll({
                where,
                offset,
                limit: pageSize,
                order: [
                    ["publishedAt", "DESC"]
                ]
            });

        return {
            data: rows,
            total: count,
            currentPage: page,
            totalPages: Math.ceil(
                count / pageSize
            )
        };
    }
}