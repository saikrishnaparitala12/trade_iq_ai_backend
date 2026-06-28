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
    tableName: "LeaderboardSnapshot",
})
export class LeaderboardSnapshot extends Model<
    LeaderboardSnapshot,
    LeaderboardSnapshotCreationAttributes
> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @AllowNull(false)
    @Column(DataType.UUID)
    userId!: string;

    @AllowNull(false)
    @Column(DataType.INTEGER)
    windowDays!: number;

    @AllowNull(false)
    @Column(DataType.INTEGER)
    rank!: number;

    @AllowNull(false)
    @Column(DataType.DECIMAL)
    pnl!: number;

    @AllowNull(false)
    @Column(DataType.DECIMAL)
    winRate!: number;

    @AllowNull(false)
    @Column(DataType.INTEGER)
    trades!: number;

    @AllowNull(false)
    @Column(DataType.DATE)
    computedAt!: Date;
}

export interface CreateLeaderboardSnapshotAttributes {
    userId: string;
    windowDays: number;
    rank: number;
    pnl: number;
    winRate: number;
    trades: number;
    computedAt: Date;
}

export interface LeaderboardSnapshotAttributes
    extends CreateLeaderboardSnapshotAttributes {
    id: string;
}

export type LeaderboardSnapshotCreationAttributes = Optional<
    LeaderboardSnapshotAttributes,
    "id"
>;