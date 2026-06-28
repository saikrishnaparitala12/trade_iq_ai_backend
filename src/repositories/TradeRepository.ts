import { Op } from "sequelize";
import { Trade } from "../models/Trade";
import { CreateTradeAttributes } from "../models/Trade";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";

export class TradeRepository {

    async createTrade(
        payload: CreateTradeAttributes,
        transaction?: any
    ) {

        try {

            return await Trade.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating trade: ${error}`
            );

            throw error;
        }
    }

    async getTradeById(
        id: string
    ) {

        const trade =
            await Trade.findByPk(id);

        if (!trade) {
            throw new HttpError(
                "Trade not found",
                404
            );
        }

        return trade;
    }

    async getTradesByUserId(
        userId: string,
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await Trade.findAndCountAll({
                where: {
                    userId,
                },
                offset,
                limit: pageSize,
                order: [["date", "DESC"]],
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

    async getAllTrades(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await Trade.findAndCountAll({
                offset,
                limit: pageSize,
                order: [["date", "DESC"]],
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

    async searchTrades(
        search: string
    ) {

        return await Trade.findAll({
            where: {
                [Op.or]: [
                    {
                        symbol: {
                            [Op.iLike]:
                                `%${search}%`,
                        },
                    },
                    {
                        notes: {
                            [Op.iLike]:
                                `%${search}%`,
                        },
                    },
                ],
            },
            order: [["date", "DESC"]],
        });
    }

    async updateTrade(
        id: string,
        payload: Partial<CreateTradeAttributes>
    ) {

        const trade =
            await this.getTradeById(id);

        await trade.update(payload);

        return trade;
    }

    async closeTrade(
        id: string,
        exitPrice: number
    ) {

        const trade =
            await this.getTradeById(id);

        await trade.update({
            exit: exitPrice,
            closed: true,
        });

        return trade;
    }

    async deleteTrade(
        id: string
    ) {

        const trade =
            await this.getTradeById(id);

        await trade.destroy();

        return {
            message:
                "Trade deleted successfully",
        };
    }
    async getTrades(
        page: number,
        pageSize: number,
        filters: {
            symbol?: string;
            direction?: string;
            closed?: boolean;
        }
    ) {

        const offset =
            (page - 1) * pageSize;

        const where: any = {};

        if (filters.symbol) {
            where.symbol =
                filters.symbol;
        }

        if (filters.direction) {
            where.direction =
                filters.direction;
        }

        if (
            filters.closed !== undefined
        ) {
            where.closed =
                filters.closed;
        }

        const { rows, count } =
            await Trade.findAndCountAll({
                where,
                offset,
                limit: pageSize,
                order: [
                    ["date", "DESC"]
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