import {
    IsString,
    IsInt,
    IsNumber,
} from "class-validator";

export class CreateLeaderboardSnapshotDTO {
    @IsString()
    userId!: string;

    @IsInt()
    windowDays!: number;

    @IsInt()
    rank!: number;

    @IsNumber()
    pnl!: number;

    @IsNumber()
    winRate!: number;

    @IsInt()
    trades!: number;
}