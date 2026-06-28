import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { WatchlistItemService } from "../services/WatchlistItemService";
import { authMiddleware } from "../middleware/authMiddleware";
import { quoteForSymbol } from "../utils/market";
import { WatchlistItem } from "../models/WatchlistItem";

const router = Router();
const watchlistItemService = new WatchlistItemService();

/**
 * @swagger
 * /watchlist:
 *   get:
 *     summary: Get current user watchlist
 *     tags: [Watchlist]
 *     security:
 *       - bearerAuth: []
 */
router.get(
    "/",
    authMiddleware,
    handleRequest(async (req: any) => {
        const items = await watchlistItemService.getWatchlistByUserId(req.user.userId);
        return items.map((item: any) => {
            const quote = quoteForSymbol(item.symbol);
            return {
                id: item.id,
                symbol: item.symbol,
                addedAt: item.addedAt,
                price: quote.price,
                change: quote.change,
            };
        });
    })
);

router.post(
    "/",
    authMiddleware,
    handleRequest(async (req: any) => {
        return await watchlistItemService.createWatchlistItem({
            userId: req.user.userId,
            symbol: req.body.symbol,
            addedAt: new Date(),
        });
    })
);

router.delete(
    "/:symbol",
    authMiddleware,
    handleRequest(async (req: any) => {
        const item = await WatchlistItem.findOne({
            where: { userId: req.user.userId, symbol: req.params.symbol } as any,
        });
        if (item) await item.destroy();
        return { message: "Removed from watchlist" };
    })
);

export default router;
