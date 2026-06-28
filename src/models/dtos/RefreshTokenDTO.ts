import {
    IsString,
    IsOptional,
} from "class-validator";

export class CreateRefreshTokenDTO {
    @IsString()
    userId!: string;

    @IsString()
    tokenHash!: string;

    @IsOptional()
    @IsString()
    userAgent?: string;

    @IsOptional()
    @IsString()
    ip?: string;
}