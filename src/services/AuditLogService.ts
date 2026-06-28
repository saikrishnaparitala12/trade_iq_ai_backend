import { AuditLogRepository } from "../repositories/AuditLogRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";

export class AuditLogService {

    private readonly auditLogRepository =
        new AuditLogRepository();

    async createAuditLog(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const auditLog =
                await this.auditLogRepository
                    .createAuditLog(
                        payload,
                        transaction
                    );

            await transaction.commit();

            return auditLog;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating audit log: ${error}`
            );

            throw error;
        }
    }

    async getAuditLogById(
        id: string
    ) {

        return await this.auditLogRepository
            .getAuditLogById(id);
    }

    async getAllAuditLogs(
        page: number,
        pageSize: number
    ) {

        return await this.auditLogRepository
            .getAllAuditLogs(
                page,
                pageSize
            );
    }

    async updateAuditLog(
        id: string,
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const auditLog =
                await this.auditLogRepository
                    .updateAuditLog(
                        id,
                        payload
                    );

            await transaction.commit();

            return auditLog;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async deleteAuditLog(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.auditLogRepository
                    .deleteAuditLog(id);

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }
}

export default AuditLogService;