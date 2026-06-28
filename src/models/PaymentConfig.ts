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
    tableName: "PaymentConfig",
    timestamps: true,
})
export class PaymentConfig extends Model<PaymentConfig, PaymentConfigCreationAttributes> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @AllowNull(false)
    @Default("DEFAULT")
    @Column(DataType.STRING)
    configKey!: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    upiId?: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    upiName?: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    cashfreeAppId?: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    cashfreeSecretKey?: string;

    @AllowNull(true)
    @Default("sandbox")
    @Column(DataType.STRING)
    cashfreeEnv?: string;

    @AllowNull(false)
    @Default("INR")
    @Column(DataType.STRING)
    currency!: string;

    @AllowNull(false)
    @Default(true)
    @Column(DataType.BOOLEAN)
    isActive!: boolean;

    @AllowNull(true)
    @Column(DataType.STRING)
    description?: string;
}

export interface CreatePaymentConfigAttributes {
    configKey?: string;
    upiId?: string;
    upiName?: string;
    cashfreeAppId?: string;
    cashfreeSecretKey?: string;
    cashfreeEnv?: string;
    currency?: string;
    isActive?: boolean;
    description?: string;
}

export interface PaymentConfigAttributes extends CreatePaymentConfigAttributes {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export type PaymentConfigCreationAttributes = Optional<
    PaymentConfigAttributes,
    "id" | "createdAt" | "updatedAt"
>;