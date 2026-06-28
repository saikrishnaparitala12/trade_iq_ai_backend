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
import { Signal } from "./Signal";

@Table({
    tableName: "SignalPerformance",
})
export class SignalPerformance extends Model<
    SignalPerformance,
    SignalPerformanceCreationAttributes
> {
    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @ForeignKey(() => Signal)
    @AllowNull(false)
    @Column(DataType.UUID)
    signalId!: string;

    @BelongsTo(() => Signal)
    signal?: Signal;

    @AllowNull(false)
    @Column(DataType.BOOLEAN)
    hitTarget!: boolean;

    @AllowNull(false)
    @Column(DataType.BOOLEAN)
    hitStop!: boolean;

    @AllowNull(true)
    @Column(DataType.DECIMAL)
    maxProfit?: number;

    @AllowNull(true)
    @Column(DataType.DECIMAL)
    maxDrawdown?: number;

    @AllowNull(true)
    @Column(DataType.DECIMAL)
    finalPnlPercent?: number;

    @AllowNull(true)
    @Column(DataType.DATE)
    closedAt?: Date;
}

export interface CreateSignalPerformanceAttributes {
    signalId: string;
    hitTarget: boolean;
    hitStop: boolean;
    maxProfit?: number;
    maxDrawdown?: number;
    finalPnlPercent?: number;
    closedAt?: Date;
}

export interface SignalPerformanceAttributes
    extends CreateSignalPerformanceAttributes {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export type SignalPerformanceCreationAttributes = Optional<
    SignalPerformanceAttributes,
    | "id"
    | "createdAt"
    | "updatedAt"
    | "maxProfit"
    | "maxDrawdown"
    | "finalPnlPercent"
    | "closedAt"
>;
