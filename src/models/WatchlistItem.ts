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
    tableName: "WatchlistItem",
})
export class WatchlistItem extends Model<
    WatchlistItem,
    WatchlistItemCreationAttributes
> {

    @PrimaryKey
    @Default(() => uuidv4())
    @Column(DataType.UUID)
    id!: string;

    @Column(DataType.UUID)
    userId!: string;

    @Column(DataType.STRING)
    symbol!: string;

    @Column(DataType.DATE)
    addedAt!: Date;
}

export interface CreateWatchlistItemAttributes {
    userId: string;
    symbol: string;
    addedAt: Date;
}

export interface WatchlistItemAttributes
    extends CreateWatchlistItemAttributes {
    id: string;
}

export type WatchlistItemCreationAttributes = Optional<
    WatchlistItemAttributes,
    "id"
>;