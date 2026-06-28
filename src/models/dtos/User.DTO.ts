import {
    IsEmail,
    IsString,
    IsBoolean,
    IsOptional,
    IsNotEmpty,
} from "class-validator";

export class CreateUserDTO {
    @IsEmail()
    email!: string;

    @IsString()
    @IsNotEmpty()
    password!: string;

    @IsString()
    @IsNotEmpty()
    fullName!: string;

    @IsOptional()
    @IsString()
    displayName?: string;

    @IsOptional()
    @IsString()
    avatarUrl?: string;

    @IsString()
    timezone!: string;

    @IsString()
    role!: string;

    @IsOptional()
    @IsString()
    referredById?: string;
}