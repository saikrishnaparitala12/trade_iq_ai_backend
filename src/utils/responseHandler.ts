// utils/responseHandler.ts
import { Request, Response, NextFunction } from "express";
import { logger } from "./logger";
export function successResponse(
    res: Response,
    data: any,
    statusCode: number = 200
): void {
    const { message, ...rest } = data || {};

    res.status(statusCode).json({
        success: true,
        ...(message && { message }),
        data,
        statusCode,
    });
}

export function errorResponse(
    res: Response,
    error: any,
    message: string,
    statusCode: number = 400
): void {
    // console.error("errorResponse.....", error?.stack); [${new Date().toISOString()}]
    logger.error("Error Response in errorResponse", {
        message,
        statusCode,
        error: error,
    });
    res.status(statusCode).json({
        success: false,
        message,
        statusCode,
    });
}

export class HttpError extends Error {
    statusCode: number;

    constructor(message: string, statusCode: number = 500) {
        super(message);
        this.statusCode = statusCode;
    }
}

export const handleRequest =
    (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) =>
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const result = await fn(req, res, next);
                successResponse(res, result);
            } catch (error: any) {
                errorResponse(
                    res,
                    error,
                    error.message || "Internal Server Error",
                    error.statusCode || 500
                );
            }
        };
