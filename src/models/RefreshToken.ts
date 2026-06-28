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
    tableName: "RefreshToken",
})
export class RefreshToken extends Model<
    RefreshToken,
    RefreshTokenCreationAttributes
> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @Column(DataType.UUID)
    userId!: string;

    @Column(DataType.TEXT)
    tokenHash!: string;

    @Column(DataType.DATE)
    expiresAt!: Date;

    @Column(DataType.DATE)
    revokedAt?: Date;

    @Column(DataType.STRING)
    userAgent?: string;

    @Column(DataType.STRING)
    ip?: string;
}

export interface CreateRefreshTokenAttributes {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    revokedAt?: Date;
    userAgent?: string;
    ip?: string;
}

export interface RefreshTokenAttributes
    extends CreateRefreshTokenAttributes {
    id: string;
    createdAt: Date;
}

export type RefreshTokenCreationAttributes = Optional<
    RefreshTokenAttributes,
    | "id"
    | "createdAt"
    | "revokedAt"
    | "userAgent"
    | "ip"
>;