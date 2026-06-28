import { SignalRepository } from "../repositories/SignalRepository";
import { getSequelizeInstance } from "../models";
import { logger } from "../utils/logger";

export class SignalService {

    private readonly signalRepository =
        new SignalRepository();

    async createSignal(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const signal =
                await this.signalRepository
                    .createSignal(
                        payload,
                        transaction
                    );

            await transaction.commit();

            return signal;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating signal: ${error}`
            );

            throw error;
        }
    }

    async getSignalById(
        id: string
    ) {

        return await this.signalRepository
            .getSignalById(id);
    }

    async getAllSignals(
        page: number,
        pageSize: number
    ) {

        return await this.signalRepository
            .getAllSignals(
                page,
                pageSize
            );
    }

    async searchSignals(
        search: string
    ) {

        return await this.signalRepository
            .searchSignals(search);
    }

    async updateSignal(
        id: string,
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const signal =
                await this.signalRepository
                    .updateSignal(
                        id,
                        payload
                    );

            await transaction.commit();

            return signal;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async deleteSignal(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.signalRepository
                    .deleteSignal(id);

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async getSignals(
        page: number,
        pageSize: number,
        filters: {
            status?: string;
            category?: string;
            direction?: string;
        }
    ) {

        return await this
            .signalRepository
            .getSignals(
                page,
                pageSize,
                filters
            );
    }
}

export default SignalService;