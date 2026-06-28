import { Router } from "express";
import { handleRequest } from "../utils/responseHandler";
import { RefreshTokenService } from "../services/RefreshTokenService";

const router = Router();

const refreshTokenService =
    new RefreshTokenService();

router.post(
    "/",
    handleRequest(async (req) => {
        return await refreshTokenService
            .createRefreshToken(req.body);
    })
);

router.get(
    "/:id",
    handleRequest(async (req) => {
        return await refreshTokenService
            .getRefreshTokenById(
                req.params.id as any
            );
    })
);

router.get(
    "/user/:userId",
    handleRequest(async (req) => {
        return await refreshTokenService
            .getRefreshTokensByUserId(
                req.params.userId as any
            );
    })
);

router.patch(
    "/revoke/:id",
    handleRequest(async (req) => {
        return await refreshTokenService
            .revokeRefreshToken(
                req.params.id as any
            );
    })
);

router.delete(
    "/:id",
    handleRequest(async (req) => {
        return await refreshTokenService
            .deleteRefreshToken(
                req.params.id as any
            );
    })
);

export default router;