import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    ForeignKey,
    BelongsTo,
} from "sequelize-typescript";
import { Optional } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import { User } from "./User";

export type NotificationType =
    | "PAYMENT_SUCCESS"
    | "SUBSCRIPTION_ACTIVATED"
    | "SUBSCRIPTION_RENEWED"
    | "SUBSCRIPTION_EXPIRED"
    | "SUBSCRIPTION_CANCELED"
    | "SUBSCRIPTION_UPGRADED"
    | "EXPIRES_SOON"
    | "EXPIRES_TODAY"
    | "RENEW_REMINDER"
    | "PLAN_UPGRADED"
    | "PAYMENT_FAILED";

@Table({
    tableName: "Notification",
    timestamps: true,
})
export class Notification extends Model<Notification, NotificationCreationAttributes> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @ForeignKey(() => User)
    @AllowNull(false)
    @Column(DataType.UUID)
    userId!: string;

    @BelongsTo(() => User, { foreignKey: "userId", as: "user" })
    user?: User;

    @AllowNull(false)
    @Column(DataType.STRING)
    type!: NotificationType;

    @AllowNull(false)
    @Column(DataType.STRING)
    title!: string;

    @AllowNull(true)
    @Column(DataType.TEXT)
    message?: string;

    @AllowNull(false)
    @Default(false)
    @Column(DataType.BOOLEAN)
    isRead!: boolean;

    @AllowNull(true)
    @Column(DataType.DATE)
    readAt?: Date;

    @AllowNull(true)
    @Column(DataType.JSONB)
    metadata?: object;

    // Link to subscription for context
    @AllowNull(true)
    @Column(DataType.UUID)
    subscriptionId?: string;

    // Link to payment transaction for context
    @AllowNull(true)
    @Column(DataType.UUID)
    transactionId?: string;
}

export interface CreateNotificationAttributes {
    userId: string;
    type: NotificationType;
    title: string;
    message?: string;
    isRead?: boolean;
    readAt?: Date;
    metadata?: object;
    subscriptionId?: string;
    transactionId?: string;
}

export interface NotificationAttributes extends CreateNotificationAttributes {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export type NotificationCreationAttributes = Optional<
    NotificationAttributes,
    "id" | "createdAt" | "updatedAt" | "isRead"
>;