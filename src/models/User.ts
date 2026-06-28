import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
} from "sequelize-typescript";
import { Optional } from "sequelize";
import { v4 as uuidv4 } from "uuid";

@Table({
    tableName: "User",
})
export class User extends Model<User, UserCreationAttributes> {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING,
        unique: true,
    })
    email!: string;

    @AllowNull(false)
    @Column(DataType.TEXT)
    passwordHash!: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    fullName!: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    displayName?: string;

    @AllowNull(true)
    @Column(DataType.TEXT)
    avatarUrl?: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    timezone!: string;

    @AllowNull(false)
    @Column(
        DataType.ENUM(
            "USER",
            "ADMIN"
        )
    )
    role!: string;

    @AllowNull(false)
    @Default(true)
    @Column(DataType.BOOLEAN)
    isActive!: boolean;

    @AllowNull(false)
    @Default(false)
    @Column(DataType.BOOLEAN)
    emailVerified!: boolean;

    @AllowNull(false)
    @Default(false)
    @Column(DataType.BOOLEAN)
    twoFAEnabled!: boolean;

    @AllowNull(false)
    @Column({
        type: DataType.STRING,
        unique: true,
    })
    referralCode!: string;

    @AllowNull(true)
    @Column(DataType.UUID)
    referredById?: string;

    @AllowNull(true)
    @Column(DataType.DATE)
    lastLogin?: Date;

    @AllowNull(true)
    @Column(DataType.STRING)
    twoFASecret?: string;
}

export interface CreateUserAttributes {
    email: string;
    passwordHash: string;
    fullName: string;
    displayName?: string;
    avatarUrl?: string;
    timezone: string;
    role: string;
    isActive: boolean;
    emailVerified: boolean;
    twoFAEnabled: boolean;
    referralCode: string;
    referredById?: string;
    lastLogin?: Date;
}

export interface UserAttributes
    extends CreateUserAttributes {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export type UserCreationAttributes = Optional<
    UserAttributes,
    | "id"
    | "createdAt"
    | "updatedAt"
    | "displayName"
    | "avatarUrl"
    | "referredById"
    | "lastLogin"
>;