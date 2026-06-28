import { UserRepository } from "../repositories/UserRepository";
import { getSequelizeInstance } from "../models";
import { hashPassword } from "../utils/hashPassword";
import { logger } from "../utils/logger";

export class UserService {

    private readonly userRepository =
        new UserRepository();

    async createUser(
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            payload.passwordHash =
                await hashPassword(
                    payload.password
                );

            delete payload.password;

            payload.referralCode =
                `REF${Date.now()}`;

            const user =
                await this.userRepository.createUser(
                    payload,
                    transaction
                );

            await transaction.commit();

            return user;

        } catch (error) {

            await transaction.rollback();

            logger.error(
                `Error creating user: ${error}`
            );

            throw error;
        }
    }

    async getUserById(
        id: string
    ) {

        return await this.userRepository
            .getUserById(id);
    }

    async getAllUsers(
        page: number,
        pageSize: number
    ) {

        return await this.userRepository
            .getAllUsers(
                page,
                pageSize
            );
    }

    async updateUser(
        id: string,
        payload: any
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const user =
                await this.userRepository
                    .updateUser(
                        id,
                        payload
                    );

            await transaction.commit();

            return user;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }

    async deleteUser(
        id: string
    ) {

        const sequelize =
            getSequelizeInstance();

        const transaction =
            await sequelize.transaction();

        try {

            const response =
                await this.userRepository
                    .deleteUser(id);

            await transaction.commit();

            return response;

        } catch (error) {

            await transaction.rollback();

            throw error;
        }
    }
    async getCurrentUser(
        userId: string
    ) {
        return await this.userRepository.getUserById(userId);
    }

    async updateProfile(
        userId: string,
        payload: any
    ) {
        return await this.updateUser(userId, payload);
    }
    async changePassword(
        userId: string,
        password: string
    ) {

        const passwordHash =
            await hashPassword(
                password
            );

        return await this
            .userRepository
            .changePassword(
                userId,
                passwordHash
            );
    }
    async deleteCurrentUser(
        userId: string
    ) {

        return await this
            .userRepository
            .deleteUser(
                userId
            );
    }
}

export default UserService;

