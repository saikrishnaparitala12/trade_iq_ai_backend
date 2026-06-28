import { plainToInstance } from "class-transformer";
import {
  validate as classValidate,
} from "class-validator";

import {
  Request,
  Response,
  NextFunction,
} from "express";

import { HttpError }
  from "../utils/responseHandler";

export const validate =
  (dtoClass: any) =>
    async (
      req: Request,
      _res: Response,
      next: NextFunction
    ) => {

      const dto =
        plainToInstance(
          dtoClass,
          req.body
        );

      const errors =
        await classValidate(
          dto
        );

      if (
        errors.length > 0
      ) {

        const messages =
          errors.flatMap(
            (error) =>
              Object.values(
                error.constraints || {}
              )
          );

        return next(
          new HttpError(
            messages.join(", "),
            400
          )
        );
      }

      next();
    };