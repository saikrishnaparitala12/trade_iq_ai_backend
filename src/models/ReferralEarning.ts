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
    tableName: "ReferralEarning",
})
export class ReferralEarning extends Model<
    ReferralEarning,
    ReferralEarningCreationAttributes
> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @Column(DataType.UUID)
    earnerId!: string;

    @Column(DataType.UUID)
    sourceId!: string;

    @Column(DataType.INTEGER)
    amountCents!: number;

    @Column(DataType.STRING)
    currency!: string;

    @Column(
        DataType.ENUM(
            "TRIAL",
            "ACTIVE",
            "CHURNED"
        )
    )
    status!: string;

    @Column(DataType.DATE)
    periodStart!: Date;

    @Column(DataType.DATE)
    periodEnd!: Date;

    @Default(false)
    @Column(DataType.BOOLEAN)
    paidOut!: boolean;

    @Column(DataType.DATE)
    paidOutAt?: Date;
}

export interface CreateReferralEarningAttributes {
    earnerId: string;
    sourceId: string;
    amountCents: number;
    currency: string;
    status: string;
    periodStart: Date;
    periodEnd: Date;
    paidOut: boolean;
    paidOutAt?: Date;
}

export interface ReferralEarningAttributes
    extends CreateReferralEarningAttributes {
    id: string;
    createdAt: Date;
}

export type ReferralEarningCreationAttributes = Optional<
    ReferralEarningAttributes,
    "id" | "createdAt" | "paidOutAt"
>;