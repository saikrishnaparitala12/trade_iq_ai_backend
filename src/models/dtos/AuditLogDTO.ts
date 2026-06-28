import {
    IsString,
    IsOptional,
} from "class-validator";

export class CreateAuditLogDTO {
    @IsOptional()
    @IsString()
    userId?: string;

    @IsString()
    action!: string;

    @IsString()
    resource!: string;

    @IsOptional()
    meta?: object;

    @IsOptional()
    @IsString()
    ip?: string;
}