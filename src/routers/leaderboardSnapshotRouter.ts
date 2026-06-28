import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { LeaderboardSnapshotService } from "../services/LeaderboardSnapshotService";
import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";
const router = Router();

const leaderboardSnapshotService =
    new LeaderboardSnapshotService();

router.post(
    "/",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {

        return await leaderboardSnapshotService
            .createLeaderboardSnapshot(
                req.body
            );
    })
);

router.get(
    "/",
    handleRequest(async (req) => {

        const page =
            Number(req.query.page) || 1;

        const pageSize =
            Number(req.query.pageSize) || 10;

        return await leaderboardSnapshotService
            .getAllLeaderboardSnapshots(
                page,
                pageSize
            );
    })
);

router.get(
    "/:id",
    handleRequest(async (req) => {

        return await leaderboardSnapshotService
            .getLeaderboardSnapshotById(
                req.params.id as any
            );
    })
);

router.put(
    "/:id",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {

        return await leaderboardSnapshotService
            .updateLeaderboardSnapshot(
                req.params.id as any,
                req.body
            );
    })
);

router.delete(
    "/:id",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {

        return await leaderboardSnapshotService
            .deleteLeaderboardSnapshot(
                req.params.id as any
            );
    })
);

export default router;