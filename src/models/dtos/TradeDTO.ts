import {
    IsString,
    IsBoolean,
    IsOptional,
    IsNumber,
} from "class-validator";

export class CreateTradeDTO {
    @IsString()
    userId!: string;

    @IsOptional()
    @IsString()
    signalId?: string;

    @IsString()
    symbol!: string;

    @IsString()
    direction!: string;

    @IsNumber()
    entry!: number;

    @IsOptional()
    @IsNumber()
    exit?: number;

    @IsNumber()
    size!: number;

    @IsOptional()
    @IsNumber()
    pnl?: number;

    @IsOptional()
    @IsNumber()
    pnlPct?: number;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsOptional()
    tags?: string[];

    @IsBoolean()
    closed!: boolean;
}