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
    tableName: "WebhookLog",
    timestamps: true,
})
export class WebhookLog extends Model<WebhookLog, WebhookLogCreationAttributes> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    provider!: string; // "CASHFREE", "STRIPE", etc.

    @AllowNull(false)
    @Column(DataType.STRING)
    eventType!: string;

    @AllowNull(false)
    @Column(DataType.JSONB)
    payload!: object;

    @AllowNull(false)
    @Column(DataType.DATE)
    receivedAt!: Date;

    @AllowNull(false)
    @Default("PENDING")
    @Column(DataType.ENUM("PENDING", "PROCESSED", "IGNORED", "FAILED", "ARCHIVED"))
    status!: string;

    @AllowNull(true)
    @Column(DataType.TEXT)
    error?: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    orderId?: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    gatewayPaymentId?: string;
}

export interface CreateWebhookLogAttributes {
    provider: string;
    eventType: string;
    payload: object;
    receivedAt: Date;
    status?: string;
    error?: string;
    orderId?: string;
    gatewayPaymentId?: string;
}

export interface WebhookLogAttributes extends CreateWebhookLogAttributes {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export type WebhookLogCreationAttributes = Optional<
    WebhookLogAttributes,
    "id" | "createdAt" | "updatedAt" | "status"
>;