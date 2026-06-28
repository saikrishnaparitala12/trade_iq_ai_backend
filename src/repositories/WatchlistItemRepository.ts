import { WatchlistItem } from "../models/WatchlistItem";
import { CreateWatchlistItemAttributes } from "../models/WatchlistItem";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";

export class WatchlistItemRepository {

    async createWatchlistItem(
        payload: CreateWatchlistItemAttributes,
        transaction?: any
    ) {

        try {

            const existingItem =
                await WatchlistItem.findOne({
                    where: {
                        userId: payload.userId,
                        symbol: payload.symbol,
                    },
                });

            if (existingItem) {
                throw new HttpError(
                    "Symbol already exists in watchlist",
                    409
                );
            }

            return await WatchlistItem.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating watchlist item: ${error}`
            );

            throw error;
        }
    }

    async getWatchlistItemById(
        id: string
    ) {

        const watchlistItem =
            await WatchlistItem.findByPk(id);

        if (!watchlistItem) {
            throw new HttpError(
                "Watchlist Item not found",
                404
            );
        }

        return watchlistItem;
    }

    async getWatchlistByUserId(
        userId: string
    ) {

        return await WatchlistItem.findAll({
            where: {
                userId,
            },
            order: [["addedAt", "DESC"]],
        });
    }

    async getAllWatchlistItems(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await WatchlistItem.findAndCountAll({
                offset,
                limit: pageSize,
                order: [["addedAt", "DESC"]],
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

    async updateWatchlistItem(
        id: string,
        payload: Partial<CreateWatchlistItemAttributes>
    ) {

        const watchlistItem =
            await this.getWatchlistItemById(id);

        await watchlistItem.update(payload);

        return watchlistItem;
    }

    async deleteWatchlistItem(
        id: string
    ) {

        const watchlistItem =
            await this.getWatchlistItemById(id);

        await watchlistItem.destroy();

        return {
            message:
                "Watchlist Item deleted successfully",
        };
    }
}