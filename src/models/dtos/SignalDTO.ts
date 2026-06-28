import {
    IsString,
    IsOptional,
    IsInt,
    IsNumber,
} from "class-validator";

export class CreateSignalDTO {
    @IsString()
    symbol!: string;

    @IsString()
    name!: string;

    @IsString()
    category!: string;

    @IsString()
    direction!: string;

    @IsInt()
    confidence!: number;

    @IsNumber()
    entry!: number;

    @IsNumber()
    target!: number;

    @IsNumber()
    stop!: number;

    @IsString()
    timeframe!: string;

    @IsString()
    status!: string;

    @IsOptional()
    @IsNumber()
    pnl?: number;

    @IsOptional()
    @IsString()
    rationale?: string;

    @IsOptional()
    @IsString()
    chartUrl?: string;

    @IsOptional()
    @IsString()
    publishedById?: string;
}