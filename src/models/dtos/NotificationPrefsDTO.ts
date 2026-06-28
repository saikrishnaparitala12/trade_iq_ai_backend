import {
    IsBoolean,
    IsString,
} from "class-validator";

export class CreateNotificationPrefsDTO {
    @IsString()
    userId!: string;

    @IsBoolean()
    newSignals!: boolean;

    @IsBoolean()
    stopLossHit!: boolean;

    @IsBoolean()
    dailySummary!: boolean;

    @IsBoolean()
    productUpdates!: boolean;

    @IsBoolean()
    emailMarketing!: boolean;
}