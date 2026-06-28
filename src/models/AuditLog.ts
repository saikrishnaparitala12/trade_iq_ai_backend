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
    tableName: "AuditLog",
})
export class AuditLog extends Model<AuditLog, AuditLogCreationAttributes> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @AllowNull(true)
    @Column(DataType.UUID)
    userId?: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    action!: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    resource!: string;

    @AllowNull(true)
    @Column(DataType.JSONB)
    meta?: object;

    @AllowNull(true)
    @Column(DataType.STRING)
    ip?: string;
}

export interface CreateAuditLogAttributes {
    userId?: string;
    action: string;
    resource: string;
    meta?: object;
    ip?: string;
}

export interface AuditLogAttributes
    extends CreateAuditLogAttributes {
    id: string;
    createdAt: Date;
}

export type AuditLogCreationAttributes = Optional<
    AuditLogAttributes,
    "id" | "createdAt"
>;