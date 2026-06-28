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
import { Plan } from "./Plan";

@Table({
    tableName: "PaymentTransaction",
    timestamps: true,
})
export class PaymentTransaction extends Model<PaymentTransaction, PaymentTransactionCreationAttributes> {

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

    @ForeignKey(() => Plan)
    @AllowNull(true)
    @Column(DataType.UUID)
    planId?: string;

    @BelongsTo(() => Plan, { foreignKey: "planId", as: "plan" })
    plan?: Plan;

    // Payment method: UPI, CASHFREE, MANUAL
    @AllowNull(false)
    @Column(DataType.ENUM("UPI", "CASHFREE", "MANUAL"))
    paymentMethod!: string;

    // Transaction type: MONTHLY, YEARLY, QUARTERLY
    @AllowNull(false)
    @Column(DataType.ENUM("MONTHLY", "YEARLY", "QUARTERLY"))
    billingCycle!: string;

    // Amount in smallest currency unit (paise for INR)
    @AllowNull(false)
    @Column(DataType.INTEGER)
    amount!: number;

    // Currency code
    @AllowNull(false)
    @Default("INR")
    @Column(DataType.STRING)
    currency!: string;

    // UPI UTR / Transaction Reference Number
    @AllowNull(true)
    @Column(DataType.STRING)
    utrNumber?: string;

    // Cashfree / Gateway order ID
    @AllowNull(true)
    @Column(DataType.STRING)
    gatewayOrderId?: string;

    // Cashfree / Gateway payment ID
    @AllowNull(true)
    @Column(DataType.STRING)
    gatewayPaymentId?: string;

    // Payment status
    @AllowNull(false)
    @Default("PENDING")
    @Column(DataType.ENUM("PENDING", "SUCCESS", "FAILED", "REFUNDED", "EXPIRED"))
    status!: string;

    // Timestamp when payment was confirmed
    @AllowNull(true)
    @Column(DataType.DATE)
    paidAt?: Date;

    // Timestamp when payment was verified by backend
    @AllowNull(true)
    @Column(DataType.DATE)
    verifiedAt?: Date;

    // The app/platform used for payment (Web, Mobile, API)
    @AllowNull(true)
    @Column(DataType.STRING)
    source?: string;

    // Any notes / admin remarks
    @AllowNull(true)
    @Column(DataType.TEXT)
    notes?: string;

    // Plan snapshot at time of purchase (tier, name)
    @AllowNull(true)
    @Column(DataType.JSONB)
    planSnapshot?: object;

    // Subscription start and end dates
    @AllowNull(true)
    @Column(DataType.DATE)
    subscriptionStart?: Date;

    @AllowNull(true)
    @Column(DataType.DATE)
    subscriptionEnd?: Date;

    // Full raw response from Cashfree order fetch API
    @AllowNull(true)
    @Column(DataType.JSONB)
    gatewayResponse?: object;

    // Full raw response from Cashfree webhook payload
    @AllowNull(true)
    @Column(DataType.JSONB)
    webhookResponse?: object;

    // Reason for payment failure
    @AllowNull(true)
    @Column(DataType.TEXT)
    failureReason?: string;

    // Gateway-reported payment status (e.g. "PAID", "FAILED", "PENDING")
    @AllowNull(true)
    @Column(DataType.STRING)
    gatewayStatus?: string;

    // Payment mode used: "upi", "netbanking", "card", "wallet", etc.
    @AllowNull(true)
    @Column(DataType.STRING)
    paymentMode?: string;

    // Bank reference / RRN provided by gateway
    @AllowNull(true)
    @Column(DataType.STRING)
    bankReference?: string;

    // How many times this user has been charged (renewal count)
    @AllowNull(false)
    @Default(1)
    @Column(DataType.INTEGER)
    renewCount?: number;
}

export interface CreatePaymentTransactionAttributes {
    userId: string;
    planId?: string;
    paymentMethod: string;
    billingCycle: string;
    amount: number;
    currency?: string;
    utrNumber?: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    status?: string;
    paidAt?: Date;
    verifiedAt?: Date;
    source?: string;
    notes?: string;
    planSnapshot?: object;
    subscriptionStart?: Date;
    subscriptionEnd?: Date;
    gatewayResponse?: object;
    webhookResponse?: object;
    failureReason?: string;
    gatewayStatus?: string;
    paymentMode?: string;
    bankReference?: string;
    renewCount?: number;
}

export interface PaymentTransactionAttributes extends CreatePaymentTransactionAttributes {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export type PaymentTransactionCreationAttributes = Optional<
    PaymentTransactionAttributes,
    "id" | "createdAt" | "updatedAt" | "currency" | "status"
>;