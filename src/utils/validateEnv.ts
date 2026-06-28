import { logger } from "./logger";

const REQUIRED_VARS = [
    "JWT_SECRET",
    "JWT_REFRESH_SECRET",
    "db_name",
    "db_user",
    "db_password",
    "db_host",
    "db_port",
];

const PAYMENT_VARS = [
    "CASHFREE_APP_ID",
    "CASHFREE_SECRET_KEY",
];

const EMAIL_VARS = [
    "RESEND_API_KEY",
];

const CLIENT_VARS = [
    "CLIENT_URL",
];

export function validateEnv(): string[] {
    const missing: string[] = [];
    const warnings: string[] = [];

    for (const key of REQUIRED_VARS) {
        if (!process.env[key] || process.env[key]?.trim() === "") {
            missing.push(key);
        }
    }

    // Check if payment vars are placeholder values
    for (const key of PAYMENT_VARS) {
        const val = process.env[key];
        if (!val || val?.trim() === "" || val?.startsWith("your_")) {
            warnings.push(`${key} is not configured (set to placeholder value). Payment gateway will not work.`);
        }
    }

    if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY?.trim() === "") {
        warnings.push("RESEND_API_KEY is missing. Email notifications will not work.");
    }

    if (!process.env.CLIENT_URL || process.env.CLIENT_URL?.trim() === "") {
        warnings.push("CLIENT_URL is missing. Referral links and redirects may not work correctly.");
    }

    // Log all warnings
    for (const w of warnings) {
        logger.warn(`[ENV WARNING] ${w}`);
    }

    return missing;
}