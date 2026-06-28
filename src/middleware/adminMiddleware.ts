import { Request, Response, NextFunction } from "express";
import { HttpError } from "../utils/responseHandler";

export const adminMiddleware = (
    req: Request,
    _res: Response,
    next: NextFunction
) => {

    if (!req.user) {

        return next(
            new HttpError(
                "Authentication required",
                401
            )
        );
    }

    if (
        req.user.role !== "ADMIN"
    ) {

        return next(
            new HttpError(
                "Admin access required",
                403
            )
        );
    }

    next();
};