import { PlanRepository } from "../repositories/PlanRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";

export class PlanService {

    private readonly planRepository =
        new PlanRepository();

    async createPlan(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const plan =
                await this.planRepository
                    .createPlan(
                        payload,
                        transaction
                    );

            await transaction.commit();

            return plan;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating plan: ${error}`
            );

            throw error;
        }
    }

    async getPlanById(
        id: string
    ) {

        return await this.planRepository
            .getPlanById(id);
    }

    async getAllPlans(
        page: number,
        pageSize: number
    ) {

        return await this.planRepository
            .getAllPlans(
                page,
                pageSize
            );
    }

    async updatePlan(
        id: string,
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const plan =
                await this.planRepository
                    .updatePlan(
                        id,
                        payload
                    );

            await transaction.commit();

            return plan;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async deletePlan(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.planRepository
                    .deletePlan(id);

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }
}

export default PlanService;