import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { ReferralEarningService } from "../services/ReferralEarningService";
import { authMiddleware } from "../middleware/authMiddleware";
const router = Router();

const referralEarningService =
    new ReferralEarningService();

router.get(
    "/me",
    authMiddleware,
    handleRequest(async (req: any) => {
        const profile = await referralEarningService.getMyReferralProfile(req.user.userId);
        const earnings = await referralEarningService.getMyReferralEarnings(req.user.userId);
        const lifetimeCents = (earnings as any[]).reduce((sum: number, e: any) => sum + (e.amountCents || 0), 0);
        const pendingCents = (earnings as any[]).filter((e: any) => !e.paidOut).reduce((sum: number, e: any) => sum + (e.amountCents || 0), 0);
        const baseUrl = process.env.CLIENT_URL || "https://tradeiqai.com";
        return {
            referralCode: (profile as any)?.referralCode ?? "",
            link: `${baseUrl}/signup?ref=${(profile as any)?.referralCode ?? ""}`,
            lifetimeCents,
            pendingCents,
        };
    })
);

router.get(
    "/me/referred",
    authMiddleware,
    handleRequest(async (req: any) => {
        const users = await referralEarningService.getMyReferrals(req.user.userId);
        const earnings = await referralEarningService.getMyReferralEarnings(req.user.userId);
        return (users as any[]).map((u: any) => {
            const userEarnings = (earnings as any[]).filter((e: any) => e.sourceId === u.id);
            const earnedCents = userEarnings.reduce((sum: number, e: any) => sum + (e.amountCents || 0), 0);
            const lastEarning = userEarnings[0];
            return {
                id: u.id,
                name: u.fullName,
                joined: u.createdAt,
                status: lastEarning?.status ?? "TRIAL",
                earnedCents,
            };
        });
    })
);

router.get(
    "/me/earnings",
    authMiddleware,
    handleRequest(async (req: any) => {

        return await referralEarningService
            .getMyReferralEarnings(
                req.user.userId
            );
    })
);
router.post(
    "/",
    handleRequest(async (req) => {

        return await referralEarningService
            .createReferralEarning(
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

        return await referralEarningService
            .getAllReferralEarnings(
                page,
                pageSize
            );
    })
);

router.get(
    "/:id",
    handleRequest(async (req) => {

        return await referralEarningService
            .getReferralEarningById(
                req.params.id as any
            );
    })
);

router.put(
    "/:id",
    handleRequest(async (req) => {

        return await referralEarningService
            .updateReferralEarning(
                req.params.id as any,
                req.body
            );
    })
);

router.delete(
    "/:id",
    handleRequest(async (req) => {

        return await referralEarningService
            .deleteReferralEarning(
                req.params.id as any
            );
    })
);



export default router;