export class CalculatorService {

    calculatePositionSize(
        accountBalance: number,
        riskPercent: number,
        entry: number,
        stop: number
    ) {

        const riskAmount =
            accountBalance *
            (riskPercent / 100);

        const riskPerUnit =
            Math.abs(
                entry - stop
            );

        const size =
            riskPerUnit > 0
                ? riskAmount /
                riskPerUnit
                : 0;

        return {
            accountBalance,
            riskPercent,
            riskAmount,
            entry,
            stop,
            size,
        };
    }
}