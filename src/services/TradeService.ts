import { TradeRepository } from "../repositories/TradeRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";

export class TradeService {

    private readonly tradeRepository =
        new TradeRepository();

    async createTrade(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const trade =
                await this.tradeRepository
                    .createTrade(
                        payload,
                        transaction
                    );

            await transaction.commit();

            return trade;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating trade: ${error}`
            );

            throw error;
        }
    }

    async getTradeById(
        id: string
    ) {

        return await this.tradeRepository
            .getTradeById(id);
    }

    async getTradesByUserId(
        userId: string,
        page: number,
        pageSize: number
    ) {

        return await this.tradeRepository
            .getTradesByUserId(
                userId,
                page,
                pageSize
            );
    }

    async getAllTrades(
        page: number,
        pageSize: number
    ) {

        return await this.tradeRepository
            .getAllTrades(
                page,
                pageSize
            );
    }

    async searchTrades(
        search: string
    ) {

        return await this.tradeRepository
            .searchTrades(search);
    }

    async updateTrade(
        id: string,
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const trade =
                await this.tradeRepository
                    .updateTrade(
                        id,
                        payload
                    );

            await transaction.commit();

            return trade;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async closeTrade(
        id: string,
        exitPrice: number
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const trade =
                await this.tradeRepository
                    .closeTrade(
                        id,
                        exitPrice
                    );

            await transaction.commit();

            return trade;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async deleteTrade(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.tradeRepository
                    .deleteTrade(id);

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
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

        return await this
            .tradeRepository
            .getTrades(
                page,
                pageSize,
                filters
            );
    }
}

export default TradeService;
