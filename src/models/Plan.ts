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
    tableName: "Plan",
})
export class Plan extends Model<Plan, PlanCreationAttributes> {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @AllowNull(false)
    @Column(
        DataType.ENUM(
            "STARTER",
            "PRO",
            "ELITE"
        )
    )
    tier!: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    name!: string;

    // Plan type: UPI (manual) or GATEWAY (Cashfree/Stripe)
    @AllowNull(false)
    @Default("GATEWAY")
    @Column(DataType.ENUM("UPI", "GATEWAY"))
    planType!: string;

    // Currency for this plan
    @AllowNull(false)
    @Default("INR")
    @Column(DataType.STRING)
    currency!: string;

    @AllowNull(true)
    @Column(DataType.INTEGER)
    priceMonthly?: number;

    @AllowNull(true)
    @Column(DataType.INTEGER)
    priceQuarterly?: number;

    @AllowNull(true)
    @Column(DataType.INTEGER)
    priceYearly?: number;

    @AllowNull(true)
    @Column(DataType.STRING)
    stripePriceMonthly?: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    stripePriceQuarterly?: string;

    @AllowNull(true)
    @Column(DataType.STRING)
    stripePriceYearly?: string;

    @AllowNull(true)
    @Column(DataType.ARRAY(DataType.STRING))
    features?: string[];

    @AllowNull(false)
    @Default(true)
    @Column(DataType.BOOLEAN)
    isActive!: boolean;
}

export interface CreatePlanAttributes {
    tier: string;
    name: string;
    planType?: string;
    currency?: string;
    priceMonthly?: number;
    priceQuarterly?: number;
    priceYearly?: number;
    stripePriceMonthly?: string;
    stripePriceQuarterly?: string;
    stripePriceYearly?: string;
    features?: string[];
    isActive: boolean;
}

export interface PlanAttributes
    extends CreatePlanAttributes {
    id: string;
    createdAt: Date;
}

export type PlanCreationAttributes = Optional<
    PlanAttributes,
    "id" | "createdAt" | "planType" | "currency"
>;
