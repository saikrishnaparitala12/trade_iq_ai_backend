import { AuditLog } from "../models/AuditLog";
import { CreateAuditLogAttributes } from "../models/AuditLog";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";
export class AuditLogRepository {

    async createAuditLog(
        payload: CreateAuditLogAttributes,
        transaction?: any
    ) {

        try {

            return await AuditLog.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating audit log: ${error}`
            );

            throw error;
        }
    }

    async getAuditLogById(
        id: string
    ) {

        const auditLog =
            await AuditLog.findByPk(id);

        if (!auditLog) {
            throw new HttpError(
                "Audit Log not found",
                404
            );
        }

        return auditLog;
    }

    async getAllAuditLogs(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await AuditLog.findAndCountAll({
                offset,
                limit: pageSize,
                order: [["createdAt", "DESC"]],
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

    async updateAuditLog(
        id: string,
        payload: Partial<AuditLog>
    ) {

        const auditLog =
            await this.getAuditLogById(id);

        await auditLog.update(payload);

        return auditLog;
    }

    async deleteAuditLog(
        id: string
    ) {

        const auditLog =
            await this.getAuditLogById(id);

        await auditLog.destroy();

        return {
            message:
                "Audit Log deleted successfully",
        };
    }
}