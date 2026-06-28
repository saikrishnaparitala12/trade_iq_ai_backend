import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { PlanService } from "../services/PlanService";
import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";

const router = Router();
const planService = new PlanService();

router.post(
    "/",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {

        return await planService.createPlan(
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

        return await planService.getAllPlans(
            page,
            pageSize
        );
    })
);

router.get(
    "/:id",
    handleRequest(async (req) => {

        return await planService.getPlanById(
            req.params.id as any
        );
    })
);

router.put(
    "/:id",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {

        return await planService.updatePlan(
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

        return await planService.deletePlan(
            req.params.id as any
        );
    })
);

export default router;