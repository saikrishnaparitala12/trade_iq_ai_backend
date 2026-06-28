import { Op } from "sequelize";
import { Trade } from "../models/Trade";
import { Signal } from "../models/Signal";

export class AnalyticsRepository {

    async getOverview(
        userId: string
    ) {

        const totalTrades =
            await Trade.count({
                where: { userId }
            });

        const winningTrades =
            await Trade.count({
                where: {
                    userId,
                    pnl: {
                        [Op.gt]: 0
                    }
                }
            });

        const losingTrades =
            await Trade.count({
                where: {
                    userId,
                    pnl: {
                        [Op.lt]: 0
                    }
                }
            });

        const activeSignals =
            await Signal.count({
                where: {
                    status: "ACTIVE"
                }
            });

        const trades =
            await Trade.findAll({
                where: { userId }
            });

        const totalPnl =
            trades.reduce(
                (sum, trade) =>
                    sum + Number(trade.pnl || 0),
                0
            );

        const averagePnl =
            totalTrades > 0
                ? totalPnl / totalTrades
                : 0;

        const winRate =
            totalTrades > 0
                ? (winningTrades / totalTrades) * 100
                : 0;

        return {
            totalTrades,
            winningTrades,
            losingTrades,
            wins: winningTrades,
            losses: losingTrades,
            winRate,
            totalPnl,
            equity: totalPnl,
            averagePnl,
            activeSignals,
        };
    }

    async getEquityCurve(
        userId: string
    ) {

        const trades =
            await Trade.findAll({
                where: {
                    userId,
                    closed: true
                },
                order: [
                    ["date", "ASC"]
                ]
            });

        let equity = 0;
        let day = 0;
        return trades.map((trade) => {
            equity += Number(trade.pnl || 0);
            day++;
            return { day, equity };
        });
    }

    async getMonthlyReturns(
        userId: string
    ) {

        const trades =
            await Trade.findAll({
                where: {
                    userId,
                    closed: true
                }
            });

        const monthlyMap:
            Record<string, number> = {};

        trades.forEach(
            (trade) => {

                const month =
                    new Date(
                        trade.date
                    )
                        .toISOString()
                        .slice(0, 7);

                monthlyMap[month] =
                    (monthlyMap[month] || 0)
                    + Number(
                        trade.pnl || 0
                    );
            }
        );

        return Object.entries(monthlyMap).map(([month, pnl]) => ({
            month,
            return: pnl,
            pnl,
        }));
    }

    async getWinLossStats(
        userId: string
    ) {

        const wins =
            await Trade.count({
                where: {
                    userId,
                    pnl: {
                        [Op.gt]: 0
                    }
                }
            });

        const losses =
            await Trade.count({
                where: {
                    userId,
                    pnl: {
                        [Op.lt]: 0
                    }
                }
            });

        const total =
            wins + losses;

        return {
            wins,
            losses,
            winRate:
                total > 0
                    ? (
                        wins / total
                    ) * 100
                    : 0,
        };
    }
}