import {
    IsString,
    IsBoolean,
    IsOptional,
} from "class-validator";

export class CreateSubscriptionDTO {
    @IsString()
    userId!: string;

    @IsString()
    planId!: string;

    @IsString()
    status!: string;

    @IsOptional()
    @IsString()
    stripeCustomerId?: string;

    @IsOptional()
    @IsString()
    stripeSubscriptionId?: string;

    @IsBoolean()
    cancelAtPeriodEnd!: boolean;
}