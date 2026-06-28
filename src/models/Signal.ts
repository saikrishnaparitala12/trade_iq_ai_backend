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
    tableName: "Signal",
})
export class Signal extends Model<
    Signal,
    SignalCreationAttributes
> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @Column(DataType.STRING)
    symbol!: string;

    @Column(DataType.STRING)
    name!: string;

    @Column(
        DataType.ENUM(
            "CRYPTO",
            "STOCKS",
            "FOREX",
            "COMMODITIES"
        )
    )
    category!: string;

    @Column(
        DataType.ENUM(
            "LONG",
            "SHORT"
        )
    )
    direction!: string;

    @Column(DataType.INTEGER)
    confidence!: number;

    @Column(DataType.DECIMAL)
    entry!: number;

    @Column(DataType.DECIMAL)
    target!: number;

    @Column(DataType.DECIMAL)
    stop!: number;

    @Column(DataType.STRING)
    timeframe!: string;

    @Column(
        DataType.ENUM(
            "ACTIVE",
            "FILLED",
            "CLOSED",
            "STOPPED"
        )
    )
    status!: string;

    @Column(DataType.DECIMAL)
    pnl?: number;

    @Column(DataType.TEXT)
    rationale?: string;

    @Column(DataType.TEXT)
    chartUrl?: string;

    @AllowNull(false)
    @Default(() => new Date())
    @Column(DataType.DATE)
    publishedAt!: Date;

    @AllowNull(true)
    @Column(DataType.DATE)
    closedAt?: Date;

    @AllowNull(true)
    @Column(DataType.UUID)
    publishedById?: string;

    @AllowNull(false)
    @Default(false)
    @Column(DataType.BOOLEAN)
    showInHistory!: boolean;
}

export interface CreateSignalAttributes {
    symbol: string;
    name: string;
    category: string;
    direction: string;
    confidence: number;
    entry: number;
    target: number;
    stop: number;
    timeframe: string;
    status: string;
    pnl?: number;
    rationale?: string;
    chartUrl?: string;
    publishedAt: Date;
    closedAt?: Date;
    publishedById?: string;
    showInHistory?: boolean;
}

export interface SignalAttributes
    extends CreateSignalAttributes {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export type SignalCreationAttributes = Optional<
    SignalAttributes,
    | "id"
    | "createdAt"
    | "updatedAt"
    | "pnl"
    | "rationale"
    | "chartUrl"
    | "closedAt"
    | "publishedById"
    | "showInHistory"
>;