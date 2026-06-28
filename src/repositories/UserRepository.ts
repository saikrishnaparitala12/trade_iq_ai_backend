import { Op } from "sequelize";
import { User } from "../models/User";
import { CreateUserAttributes } from "../models/User";
import { HttpError } from "../utils/responseHandler";
import { logger } from "../utils/logger";
export class UserRepository {

    async createUser(
        payload: CreateUserAttributes,
        transaction?: any
    ) {
        try {

            const existingUser = await User.findOne({
                where: {
                    email: payload.email,
                },
            });

            if (existingUser) {
                throw new HttpError(
                    "User with this email already exists",
                    409
                );
            }

            return await User.create(
                payload,
                { transaction }
            );

        } catch (error) {
            logger.error(
                `Error creating user: ${error}`
            );
            throw error;
        }
    }

    async getUserById(id: string) {
        const user = await User.findByPk(id);

        if (!user) {
            throw new HttpError(
                "User not found",
                404
            );
        }

        return user;
    }

    async getAllUsers(
        page: number,
        pageSize: number
    ) {

        const offset =
            (page - 1) * pageSize;

        const { rows, count } =
            await User.findAndCountAll({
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

    async updateUser(
        id: string,
        payload: Partial<User>
    ) {

        const user =
            await this.getUserById(id);

        await user.update(payload);

        return user;
    }

    async deleteUser(id: string) {

        const user =
            await this.getUserById(id);

        await user.destroy();

        return {
            message:
                "User deleted successfully",
        };
    }

    async changePassword(
        userId: string,
        passwordHash: string
    ) {

        const user =
            await this.getUserById(
                userId
            );

        await user.update({
            passwordHash
        });

        return user;
    }

}