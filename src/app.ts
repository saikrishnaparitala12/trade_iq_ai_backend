import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import { initDB } from "./models";
import router from "./routers";
import { errorResponse } from "./utils/responseHandler";
import { setupSwagger } from "./swagger";
import { seedPlans } from "./utils/seedPlans";
import { validateEnv } from "./utils/validateEnv";
import { startDailySummaryCron } from "./utils/dailySummaryCron";
import { startSubscriptionCron } from "./utils/subscriptionCron";

const app = express();
const port = process.env.PORT ? parseInt(process.env.PORT) : 3000;
const host = process.env.HOST ?? "0.0.0.0";

if (process.env.IS_BEHIND_PROXY === "true") {
    app.set("trust proxy", 1);
}

// ── CORS ────────────────────────────────────────────────────────────────────
// Allow both the deployed frontend (from FRONTEND_URL env var) and local dev.
const allowedOrigins = [
    "http://localhost:5173",
    "https://trade-iq-ai-frontend.pages.dev",  // ← add this
    "https://22d4f8d6.trade-iq-ai-frontend.pages.dev",
    process.env.CLIENT_URL,
    process.env.FRONTEND_URL,
].filter((v): v is string => Boolean(v));

app.use(
    cors({
        origin(origin, callback) {
            // Allow server-to-server requests (Postman, health checks, cron, etc.)
            if (!origin) return callback(null, true);

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            console.log("[CORS] Blocked origin:", origin);
            console.log("[CORS] Allowed origins:", allowedOrigins);

            return callback(new Error(`Origin ${origin} not allowed by CORS`));
        },
        credentials: true,
    })
);
app.use(bodyParser.json());
setupSwagger(app);

app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
});

app.use("/api/v1/", router);

app.get("/", (_req, res) => {
    res.json({ message: "TradeIQ AI Backend is healthy." });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    errorResponse(res, err, err.message ?? "Something broke!", err?.statusCode ?? 500);
});

async function startApp() {
    try {
        // Validate environment variables on startup
        const missing = validateEnv();
        if (missing.length > 0) {
            console.error(`[ENV ERROR] Missing required environment variables: ${missing.join(", ")}`);
            console.error("Server will continue, but some features may not work correctly.");
        }

        await initDB();
        await seedPlans();
        startDailySummaryCron();
        startSubscriptionCron();
        app.listen(port, host, () => {
            console.log(`Server running on http://${host}:${port}`);
        });
    } catch (error) {
        console.error("Failed to start application:", error);
        process.exit(1);
    }
}

process.on("unhandledRejection", (reason) => {
    console.error("Unhandled Promise Rejection:", reason);
});

process.on("uncaughtException", (err) => {
    console.error("Uncaught Exception:", err);
    process.exit(1);
});

startApp();
export default app;
