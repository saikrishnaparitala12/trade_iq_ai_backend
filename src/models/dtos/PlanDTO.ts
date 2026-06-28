import {
    IsString,
    IsBoolean,
    IsInt,
    IsOptional,
    IsArray,
} from "class-validator";

export class CreatePlanDTO {
    @IsString()
    tier!: string;

    @IsString()
    name!: string;

    @IsInt()
    priceMonthly!: number;

    @IsInt()
    priceYearly!: number;

    @IsOptional()
    @IsString()
    stripePriceMonthly?: string;

    @IsOptional()
    @IsString()
    stripePriceYearly?: string;

    @IsOptional()
    @IsArray()
    features?: string[];

    @IsBoolean()
    isActive!: boolean;
}