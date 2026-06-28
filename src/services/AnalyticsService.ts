import { AnalyticsRepository } from "../repositories/AnalyticsRepository";

export class AnalyticsService {

    private readonly analyticsRepository =
        new AnalyticsRepository();

    async getOverview(
        userId: string
    ) {

        return await this
            .analyticsRepository
            .getOverview(
                userId
            );
    }

    async getEquityCurve(
        userId: string
    ) {

        return await this
            .analyticsRepository
            .getEquityCurve(
                userId
            );
    }

    async getMonthlyReturns(
        userId: string
    ) {

        return await this
            .analyticsRepository
            .getMonthlyReturns(
                userId
            );
    }

    async getWinLossStats(
        userId: string
    ) {

        return await this
            .analyticsRepository
            .getWinLossStats(
                userId
            );
    }
}