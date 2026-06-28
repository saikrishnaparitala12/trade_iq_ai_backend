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
    tableName: "NotificationPrefs",
})
export class NotificationPrefs extends Model<
    NotificationPrefs,
    NotificationPrefsCreationAttributes
> {

    @PrimaryKey
    @Column(DataType.UUID)
    userId!: string;

    @Default(true)
    @Column(DataType.BOOLEAN)
    newSignals!: boolean;

    @Default(true)
    @Column(DataType.BOOLEAN)
    stopLossHit!: boolean;

    @Default(true)
    @Column(DataType.BOOLEAN)
    dailySummary!: boolean;

    @Default(true)
    @Column(DataType.BOOLEAN)
    productUpdates!: boolean;

    @Default(false)
    @Column(DataType.BOOLEAN)
    emailMarketing!: boolean;
}

export interface CreateNotificationPrefsAttributes {
    userId: string;
    newSignals: boolean;
    stopLossHit: boolean;
    dailySummary: boolean;
    productUpdates: boolean;
    emailMarketing: boolean;
}

export interface NotificationPrefsAttributes
    extends CreateNotificationPrefsAttributes {
    updatedAt: Date;
}

export type NotificationPrefsCreationAttributes = Optional<
    NotificationPrefsAttributes,
    "updatedAt"
>;