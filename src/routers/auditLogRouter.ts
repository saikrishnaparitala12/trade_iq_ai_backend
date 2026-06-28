import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { AuditLogService } from "../services/AuditLogService";
import { authMiddleware } from "../middleware/authMiddleware";
import { adminMiddleware } from "../middleware/adminMiddleware";

const router = Router();
const auditLogService = new AuditLogService();

router.post(
    "/",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {
        return await auditLogService.createAuditLog(req.body);
    })
);

router.get(
    "/",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {
        const page = Number(req.query.page) || 1;
        const pageSize = Number(req.query.pageSize) || 10;
        return await auditLogService.getAllAuditLogs(page, pageSize);
    })
);

router.get(
    "/:id",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {
        return await auditLogService.getAuditLogById(String(req.params.id));
    })
);

router.put(
    "/:id",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {
        return await auditLogService.updateAuditLog(String(req.params.id), req.body);
    })
);

router.delete(
    "/:id",
    authMiddleware,
    adminMiddleware,
    handleRequest(async (req) => {
        return await auditLogService.deleteAuditLog(String(req.params.id));
    })
);

export default router;
