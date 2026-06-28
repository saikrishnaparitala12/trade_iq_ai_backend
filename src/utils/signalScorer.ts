// Signal Scoring Engine
// Trend(25) + Momentum(20) + Volume(20) + Structure(20) + Sentiment(15) = 100

export interface SignalScoreBreakdown {
    trend: number;       // max 25
    momentum: number;    // max 20
    volume: number;      // max 20
    structure: number;   // max 20
    sentiment: number;   // max 15
    total: number;       // max 100
    grade: "ELITE" | "STRONG" | "MEDIUM" | "WEAK";
    label: string;
}

export interface ScoreInput {
    confidence: number;         // 0-100 from admin
    direction: "LONG" | "SHORT";
    entry: number;
    target: number;
    stop: number;
    rationale?: string;
    category: string;
}

export function scoreSignal(input: ScoreInput): SignalScoreBreakdown {
    const rr = Math.abs(input.target - input.entry) / Math.abs(input.entry - input.stop);

    // Trend score (25): based on confidence + RR
    const trend = Math.min(25, Math.round((input.confidence / 100) * 15 + Math.min(rr * 3, 10)));

    // Momentum score (20): based on confidence
    const momentum = Math.min(20, Math.round((input.confidence / 100) * 20));

    // Volume score (20): heuristic — good RR signals usually have volume backing
    const volume = Math.min(20, Math.round(rr >= 2 ? 16 : rr >= 1.5 ? 12 : 8));

    // Structure score (20): based on RR quality
    const structure = Math.min(20, Math.round(Math.min(rr * 5, 20)));

    // Sentiment score (15): based on category and direction
    const sentimentBase = input.category === "CRYPTO" ? 12 : input.category === "STOCKS" ? 11 : 10;
    const sentiment = Math.min(15, sentimentBase);

    const total = trend + momentum + volume + structure + sentiment;

    let grade: SignalScoreBreakdown["grade"];
    let label: string;
    if (total >= 82) {
        grade = "ELITE";
        label = "Elite Signal";
    } else if (total >= 70) {
        grade = "STRONG";
        label = "Strong Signal";
    } else if (total >= 60) {
        grade = "MEDIUM";
        label = "Medium Signal";
    } else {
        grade = "WEAK";
        label = "Weak Signal";
    }

    return { trend, momentum, volume, structure, sentiment, total, grade, label };
}
