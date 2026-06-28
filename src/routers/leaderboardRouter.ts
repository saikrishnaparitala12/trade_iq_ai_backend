import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { authMiddleware } from "../middleware/authMiddleware";
import { Trade } from "../models/Trade";
import { User } from "../models/User";
import { Subscription } from "../models/Subscription";
import { Plan } from "../models/Plan";
import { Op } from "sequelize";

const router = Router();

router.get(
    "/",
    authMiddleware,
    handleRequest(async (req: any) => {
        const windowDays = Number(req.query.window) || 90;
        const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);

        // Get all closed trades within the window
        const trades = await Trade.findAll({
            where: {
                closed: true,
                date: { [Op.gte]: since },
            } as any,
            attributes: ["userId", "pnl", "pnlPct"],
        });

        if (!trades.length) return [];

        // Group by userId
        const userMap: Record<string, { totalPnl: number; wins: number; total: number }> = {};
        for (const t of trades as any[]) {
            if (!t.userId) continue;
            if (!userMap[t.userId]) userMap[t.userId] = { totalPnl: 0, wins: 0, total: 0 };
            userMap[t.userId].totalPnl += Number(t.pnl ?? 0);
            userMap[t.userId].total += 1;
            if (Number(t.pnl ?? 0) > 0) userMap[t.userId].wins += 1;
        }

        // Sort by totalPnl descending, take top 50
        const sorted = Object.entries(userMap)
            .sort(([, a], [, b]) => b.totalPnl - a.totalPnl)
            .slice(0, 50);

        const userIds = sorted.map(([id]) => id);
        const users = await User.findAll({
            where: { id: userIds } as any,
            attributes: ["id", "fullName", "displayName", "avatarUrl"],
        });

        // Get subscriptions with plan for each user
        const subs = await Subscription.findAll({
            where: { userId: userIds, status: "ACTIVE" } as any,
            include: [{ model: Plan, as: "plan", attributes: ["name", "tier"] }] as any,
        });
        const subMap: Record<string, any> = Object.fromEntries((subs as any[]).map((s) => [s.userId, s]));
        const userInfoMap: Record<string, any> = Object.fromEntries(users.map((u) => [u.id, u]));

        return sorted.map(([userId, stats], idx) => {
            const u = userInfoMap[userId];
            const sub = subMap[userId];
            const planName = sub?.plan?.name ?? "Free";
            return {
                rank: idx + 1,
                userId,
                name: u?.fullName ?? "Trader",
                handle: `@${(u?.displayName ?? u?.fullName ?? "trader").toLowerCase().replace(/\s+/g, ".")}`,
                avatarUrl: u?.avatarUrl ?? null,
                pnl: stats.totalPnl,
                winRate: stats.total > 0 ? Math.round((stats.wins / stats.total) * 100) : 0,
                trades: stats.total,
                plan: planName,
                isYou: userId === req.user?.userId,
            };
        });
    })
);

export default router;
