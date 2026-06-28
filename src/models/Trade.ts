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
    tableName: "Trade",
})
export class Trade extends Model<
    Trade,
    TradeCreationAttributes
> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @Column(DataType.UUID)
    userId!: string;

    @Column(DataType.UUID)
    signalId?: string;

    @Column(DataType.DATE)
    date!: Date;

    @Column(DataType.STRING)
    symbol!: string;

    @Column(
        DataType.ENUM(
            "LONG",
            "SHORT"
        )
    )
    direction!: string;

    @Column(DataType.DECIMAL)
    entry!: number;

    @Column(DataType.DECIMAL)
    exit?: number;

    @Column(DataType.DECIMAL)
    size!: number;

    @Column(DataType.DECIMAL)
    pnl?: number;

    @Column(DataType.DECIMAL)
    pnlPct?: number;

    @Column(DataType.TEXT)
    notes?: string;

    @Column(DataType.ARRAY(DataType.STRING))
    tags?: string[];

    @Column(DataType.BOOLEAN)
    closed!: boolean;
}

export interface CreateTradeAttributes {
    userId: string;
    signalId?: string;
    date: Date;
    symbol: string;
    direction: string;
    entry: number;
    exit?: number;
    size: number;
    pnl?: number;
    pnlPct?: number;
    notes?: string;
    tags?: string[];
    closed: boolean;
}

export interface TradeAttributes
    extends CreateTradeAttributes {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export type TradeCreationAttributes = Optional<
    TradeAttributes,
    | "id"
    | "createdAt"
    | "updatedAt"
    | "signalId"
    | "exit"
    | "pnl"
    | "pnlPct"
    | "notes"
    | "tags"
>;