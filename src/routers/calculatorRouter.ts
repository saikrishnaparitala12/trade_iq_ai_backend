import { Router } from "express";
import { handleRequest, HttpError } from "../utils/responseHandler";
import { authMiddleware } from "../middleware/authMiddleware";
import { subscriptionMiddleware } from "../middleware/subscriptionMiddleware";
import { CalculatorService } from "../services/CalculatorService";

const router = Router();

const calculatorService =
    new CalculatorService();

router.post(
    "/position-size",
    authMiddleware,
    subscriptionMiddleware,
    handleRequest(async (req) => {
        const { accountBalance, riskPercent, entry, stop } = req.body;

        if (
            accountBalance == null || riskPercent == null ||
            entry == null || stop == null
        ) {
            throw new HttpError("accountBalance, riskPercent, entry, and stop are required", 400);
        }

        const ab = Number(accountBalance);
        const rp = Number(riskPercent);
        const en = Number(entry);
        const st = Number(stop);

        if ([ab, rp, en, st].some(isNaN)) {
            throw new HttpError("All fields must be valid numbers", 400);
        }
        if (ab <= 0) throw new HttpError("accountBalance must be greater than 0", 400);
        if (rp <= 0 || rp > 100) throw new HttpError("riskPercent must be between 0 and 100", 400);
        if (en <= 0) throw new HttpError("entry must be greater than 0", 400);
        if (st <= 0) throw new HttpError("stop must be greater than 0", 400);
        if (en === st) throw new HttpError("entry and stop cannot be the same", 400);

        return calculatorService.calculatePositionSize(ab, rp, en, st);
    })
);

export default router;