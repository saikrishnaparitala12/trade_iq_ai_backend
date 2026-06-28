import { LeaderboardSnapshotRepository } from "../repositories/LeaderboardSnapshotRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";

export class LeaderboardSnapshotService {

    private readonly leaderboardSnapshotRepository =
        new LeaderboardSnapshotRepository();

    async createLeaderboardSnapshot(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const leaderboardSnapshot =
                await this.leaderboardSnapshotRepository
                    .createLeaderboardSnapshot(
                        payload,
                        transaction
                    );

            await transaction.commit();

            return leaderboardSnapshot;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating leaderboard snapshot: ${error}`
            );

            throw error;
        }
    }

    async getLeaderboardSnapshotById(
        id: string
    ) {

        return await this.leaderboardSnapshotRepository
            .getLeaderboardSnapshotById(id);
    }

    async getAllLeaderboardSnapshots(
        page: number,
        pageSize: number
    ) {

        return await this.leaderboardSnapshotRepository
            .getAllLeaderboardSnapshots(
                page,
                pageSize
            );
    }

    async updateLeaderboardSnapshot(
        id: string,
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const leaderboardSnapshot =
                await this.leaderboardSnapshotRepository
                    .updateLeaderboardSnapshot(
                        id,
                        payload
                    );

            await transaction.commit();

            return leaderboardSnapshot;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async deleteLeaderboardSnapshot(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.leaderboardSnapshotRepository
                    .deleteLeaderboardSnapshot(id);

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }
}

export default LeaderboardSnapshotService;