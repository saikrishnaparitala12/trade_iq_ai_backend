import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    BelongsTo,
    ForeignKey,
} from "sequelize-typescript";
import { Optional } from "sequelize";
import { v4 as uuidv4 } from "uuid";
import { Plan } from "./Plan";
import { User } from "./User";

@Table({ tableName: "Subscription" })
export class Subscription extends Model<Subscription, SubscriptionCreationAttributes> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @ForeignKey(() => User)
    @Column(DataType.UUID)
    userId!: string;

    @BelongsTo(() => User, { foreignKey: "userId", as: "user" })
    user?: User;

    @ForeignKey(() => Plan)
    @Column(DataType.UUID)
    planId!: string;

    @BelongsTo(() => Plan, { foreignKey: "planId", as: "plan" })
    plan?: Plan;

    @Column(
        DataType.ENUM(
            "TRIAL",
            "ACTIVE",
            "PAST_DUE",
            "CANCELED",
            "INCOMPLETE",
            "EXPIRED"
        )
    )
    status!: string;

    // Billing cycle: MONTHLY, QUARTERLY, YEARLY
    @AllowNull(false)
    @Default("MONTHLY")
    @Column(DataType.ENUM("MONTHLY", "QUARTERLY", "YEARLY"))
    billingCycle!: string;

    // Payment method used for this subscription
    @AllowNull(true)
    @Column(DataType.ENUM("UPI", "CASHFREE", "MANUAL", "STRIPE"))
    paymentMethod?: string;

    @Column(DataType.STRING)
    stripeCustomerId?: string;

    @Column(DataType.STRING)
    stripeSubscriptionId?: string;

    // Link to the PaymentTransaction that activated/renewed this subscription
    @AllowNull(true)
    @Column(DataType.UUID)
    lastTransactionId?: string;

    @Column(DataType.DATE)
    currentPeriodStart?: Date;

    @Column(DataType.DATE)
    currentPeriodEnd?: Date;

    @Column(DataType.BOOLEAN)
    cancelAtPeriodEnd!: boolean;

    @Column(DataType.DATE)
    trialEndsAt?: Date;

    @Column(DataType.DATE)
    canceledAt?: Date;

    // Auto-renewal flag - for UPI/manual payments user needs to manually renew
    @AllowNull(false)
    @Default(true)
    @Column(DataType.BOOLEAN)
    autoRenew!: boolean;

    // Number of times renewal has happened
    @AllowNull(false)
    @Default(0)
    @Column(DataType.INTEGER)
    renewCount!: number;

    // Next billing date (for renewals)
    @AllowNull(true)
    @Column(DataType.DATE)
    nextBillingDate?: Date;
}

export interface CreateSubscriptionAttributes {
    userId: string;
    planId: string;
    status: string;
    billingCycle?: string;
    paymentMethod?: string;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
    lastTransactionId?: string;
    currentPeriodStart?: Date;
    currentPeriodEnd?: Date;
    cancelAtPeriodEnd: boolean;
    trialEndsAt?: Date;
    canceledAt?: Date;
    autoRenew?: boolean;
    renewCount?: number;
    nextBillingDate?: Date;
}

export interface SubscriptionAttributes
    extends CreateSubscriptionAttributes {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export type SubscriptionCreationAttributes = Optional<
    SubscriptionAttributes,
    | "id"
    | "createdAt"
    | "updatedAt"
    | "billingCycle"
    | "paymentMethod"
    | "stripeCustomerId"
    | "stripeSubscriptionId"
    | "lastTransactionId"
    | "currentPeriodStart"
    | "currentPeriodEnd"
    | "trialEndsAt"
    | "canceledAt"
    | "autoRenew"
    | "renewCount"
    | "nextBillingDate"
>;
