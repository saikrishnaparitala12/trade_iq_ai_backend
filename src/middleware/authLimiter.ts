import rateLimit from "express-rate-limit";

const isDev = process.env.NODE_ENV === "development";
const isBehindProxy = process.env.IS_BEHIND_PROXY === "true";

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isDev ? 1000 : 20,
    standardHeaders: true,
    legacyHeaders: false,
    // Skip rate limiting entirely in dev mode
    skip: () => isDev,
    // Disable X-Forwarded-For validation when behind proxy (ngrok/production)
    validate: isBehindProxy ? { xForwardedForHeader: false } : true,
    message: {
        success: false,
        message: "Too many authentication attempts. Please try again later.",
    },
});
