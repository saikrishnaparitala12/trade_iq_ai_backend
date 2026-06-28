import { WatchlistItemRepository } from "../repositories/WatchlistItemRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";

export class WatchlistItemService {

    private readonly watchlistItemRepository =
        new WatchlistItemRepository();

    async createWatchlistItem(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const watchlistItem =
                await this.watchlistItemRepository
                    .createWatchlistItem(
                        payload,
                        transaction
                    );

            await transaction.commit();

            return watchlistItem;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating watchlist item: ${error}`
            );

            throw error;
        }
    }

    async getWatchlistItemById(
        id: string
    ) {

        return await this.watchlistItemRepository
            .getWatchlistItemById(id);
    }

    async getWatchlistByUserId(
        userId: string
    ) {

        return await this.watchlistItemRepository
            .getWatchlistByUserId(
                userId
            );
    }

    async getAllWatchlistItems(
        page: number,
        pageSize: number
    ) {

        return await this.watchlistItemRepository
            .getAllWatchlistItems(
                page,
                pageSize
            );
    }

    async updateWatchlistItem(
        id: string,
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const watchlistItem =
                await this.watchlistItemRepository
                    .updateWatchlistItem(
                        id,
                        payload
                    );

            await transaction.commit();

            return watchlistItem;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async deleteWatchlistItem(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.watchlistItemRepository
                    .deleteWatchlistItem(id);

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }
}

export default WatchlistItemService;