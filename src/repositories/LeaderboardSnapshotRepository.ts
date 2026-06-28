import { LeaderboardSnapshot } from "../models/LeaderboardSnapshot";
import { CreateLeaderboardSnapshotAttributes } from "../models/LeaderboardSnapshot";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";
export class LeaderboardSnapshotRepository {

    async createLeaderboardSnapshot(
        payload: CreateLeaderboardSnapshotAttributes,
        transaction?: any
    ) {
        try {

            return await LeaderboardSnapshot.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating leaderboard snapshot: ${error}`
            );

            throw error;
        }
    }

    async getLeaderboardSnapshotById(
        id: string
    ) {

        const leaderboardSnapshot =
            await LeaderboardSnapshot.findByPk(id);

        if (!leaderboardSnapshot) {
            throw new HttpError(
                "Leaderboard Snapshot not found",
                404
            );
        }

        return leaderboardSnapshot;
    }

    async getAllLeaderboardSnapshots(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await LeaderboardSnapshot.findAndCountAll({
                offset,
                limit: pageSize,
                order: [["computedAt", "DESC"]],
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

    async updateLeaderboardSnapshot(
        id: string,
        payload: Partial<CreateLeaderboardSnapshotAttributes>
    ) {

        const leaderboardSnapshot =
            await this.getLeaderboardSnapshotById(id);

        await leaderboardSnapshot.update(payload);

        return leaderboardSnapshot;
    }

    async deleteLeaderboardSnapshot(
        id: string
    ) {

        const leaderboardSnapshot =
            await this.getLeaderboardSnapshotById(id);

        await leaderboardSnapshot.destroy();

        return {
            message:
                "Leaderboard Snapshot deleted successfully",
        };
    }
}