import { Sequelize } from "sequelize-typescript";

import { User } from "./User";
import dotenv from "dotenv";
import { RefreshToken } from "./RefreshToken";
import { WatchlistItem } from "./WatchlistItem";
import { Trade } from "./Trade";
import { Subscription } from "./Subscription";
import { Signal } from "./Signal";
import { ReferralEarning } from "./ReferralEarning";
import { Plan } from "./Plan";
import { NotificationPrefs } from "./NotificationPrefs";
import { LeaderboardSnapshot } from "./LeaderboardSnapshot";
import { AuditLog } from "./AuditLog";
import { SignalPerformance } from "./SignalPerformance";
import { PaymentConfig } from "./PaymentConfig";
import { PaymentTransaction } from "./PaymentTransaction";
import { Notification } from "./Notification";
import { WebhookLog } from "./WebhookLog";

// const fetchSecret = require("../utility/secretManager"); // Future use

dotenv.config();

let sequelizeInstance: Sequelize | null = null;

async function initDB(): Promise<Sequelize> {
    try {
        // const secretValue = await fetchSecret(); // Future use
        const secretValue = process.env;

        const useSSL = secretValue.DB_SSL === "true";

        const sequelize = new Sequelize({
            database: secretValue.db_name,
            username: secretValue.db_user,
            password: secretValue.db_password,
            host: secretValue.db_host,
            port: Number(secretValue.db_port),
            dialect: "postgres",

            logging: false,
            benchmark: true,

            pool: {
                max: 10,
                min: 0,
                acquire: 30000,
                idle: 10000,
                evict: 60000,
            },

            dialectOptions: useSSL
                ? {
                    ssl: {
                        require: true,
                        rejectUnauthorized: false,
                    },
                }
                : {},
        });

        sequelize.addModels([
            User,
            AuditLog,
            LeaderboardSnapshot,
            NotificationPrefs,
            Plan,
            ReferralEarning,
            RefreshToken,
            Signal,
            SignalPerformance,
            Subscription,
            Trade,
            WatchlistItem,
            PaymentConfig,
            PaymentTransaction,
            Notification,
            WebhookLog,
        ]);

        if (process.env.NODE_ENV !== "test") {
            await sequelize.authenticate();
            console.log("✅ Database connected successfully.");
        }

        // Development only
        if (process.env.NODE_ENV === "development") {
            await sequelize.sync({ alter: true });
            console.log("✅ Database synced (development).");
        } else {
            // Production
            await sequelize.sync();
            console.log("✅ Database synced.");
        }

        sequelizeInstance = sequelize;

        return sequelize;
    } catch (error) {
        console.error("❌ Error initializing database:", error);
        throw error;
    }
}

function getSequelizeInstance(): Sequelize {
    if (!sequelizeInstance) {
        throw new Error("Sequelize has not been initialized yet.");
    }

    return sequelizeInstance;
}

export { initDB, getSequelizeInstance };