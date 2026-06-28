import {
    IsString,
    IsBoolean,
    IsInt,
} from "class-validator";

export class CreateReferralEarningDTO {
    @IsString()
    earnerId!: string;

    @IsString()
    sourceId!: string;

    @IsInt()
    amountCents!: number;

    @IsString()
    currency!: string;

    @IsString()
    status!: string;

    @IsBoolean()
    paidOut!: boolean;
}