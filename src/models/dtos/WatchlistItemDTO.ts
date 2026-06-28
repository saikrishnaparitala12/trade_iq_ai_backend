import {
    IsString,
} from "class-validator";

export class CreateWatchlistItemDTO {
    @IsString()
    userId!: string;

    @IsString()
    symbol!: string;
}