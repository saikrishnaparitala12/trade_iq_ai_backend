import { Plan } from "../models/Plan";
import { CreatePlanAttributes } from "../models/Plan";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";
export class PlanRepository {

    async createPlan(
        payload: CreatePlanAttributes,
        transaction?: any
    ) {

        try {

            return await Plan.create(
                payload,
                { transaction }
            );

        } catch (error) {

            logger.error(
                `Error creating plan: ${error}`
            );

            throw error;
        }
    }

    async getPlanById(id: string) {

        const plan =
            await Plan.findByPk(id);

        if (!plan) {
            throw new HttpError(
                "Plan not found",
                404
            );
        }

        return plan;
    }

    async getAllPlans(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await Plan.findAndCountAll({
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

    async updatePlan(
        id: string,
        payload: Partial<Plan>
    ) {

        const plan =
            await this.getPlanById(id);

        await plan.update(payload);

        return plan;
    }

    async deletePlan(id: string) {

        const plan =
            await this.getPlanById(id);

        await plan.destroy();

        return {
            message:
                "Plan deleted successfully",
        };
    }
}