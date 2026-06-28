import cron from "node-cron";
import { User } from "../models/User";
import { NotificationPrefs } from "../models/NotificationPrefs";
import { Trade } from "../models/Trade";
import { AnalyticsRepository } from "../repositories/AnalyticsRepository";
import { sendEmail } from "../services/EmailService";

export function startDailySummaryCron() {
    // Every day at 8:00 PM IST = 14:30 UTC
    cron.schedule("30 14 * * *", async () => {
        console.log("[CRON] Running daily summary emails at 8PM IST");
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // find all users with dailySummary enabled who added a trade today
            const prefs = await NotificationPrefs.findAll({ where: { dailySummary: true } as any });
            const analyticsRepo = new AnalyticsRepository();

            for (const pref of prefs) {
                try {
                    const userId = pref.userId;

                    // check if user added any trade today
                    const todayTradeCount = await Trade.count({
                        where: {
                            userId,
                            createdAt: { $gte: today } as any,
                        } as any,
                    });

                    if (todayTradeCount === 0) continue; // no trades today, skip

                    const user = await User.findByPk(userId);
                    if (!user) continue;

                    const overview = await analyticsRepo.getOverview(userId);
                    const todayTrades = await Trade.findAll({
                        where: { userId, createdAt: { $gte: today } as any } as any,
                        order: [["createdAt", "DESC"]],
                    });

                    const tradeRows = todayTrades.map((t: any) =>
                        `<tr>
                          <td style="padding:8px;border:1px solid #e5e7eb">${t.symbol}</td>
                          <td style="padding:8px;border:1px solid #e5e7eb">${String(t.direction).toUpperCase()}</td>
                          <td style="padding:8px;border:1px solid #e5e7eb">${t.entry}</td>
                          <td style="padding:8px;border:1px solid #e5e7eb">${t.pnl != null ? `$${Number(t.pnl).toFixed(2)}` : "Open"}</td>
                        </tr>`
                    ).join("");

                    await sendEmail(
                        user.email,
                        `TradeIQ AI — Your Daily Trading Summary`,
                        `<div style="font-family:sans-serif;max-width:560px;margin:auto;padding:32px">
                          <h2 style="color:#6366f1">TradeIQ AI</h2>
                          <h3>Daily Trading Summary 📊</h3>
                          <p>Hi ${user.fullName}, here's your trading activity for today.</p>

                          <h4 style="margin-top:20px">Today's Trades (${todayTrades.length})</h4>
                          <table style="width:100%;border-collapse:collapse;margin:8px 0">
                            <thead>
                              <tr style="background:#f3f4f6">
                                <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Symbol</th>
                                <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Side</th>
                                <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">Entry</th>
                                <th style="padding:8px;border:1px solid #e5e7eb;text-align:left">P&L</th>
                              </tr>
                            </thead>
                            <tbody>${tradeRows}</tbody>
                          </table>

                          <h4 style="margin-top:20px">Overall Portfolio</h4>
                          <table style="width:100%;border-collapse:collapse;margin:8px 0">
                            <tr><td style="padding:8px;border:1px solid #e5e7eb">Total trades</td><td style="padding:8px;border:1px solid #e5e7eb"><strong>${overview.totalTrades}</strong></td></tr>
                            <tr><td style="padding:8px;border:1px solid #e5e7eb">Win rate</td><td style="padding:8px;border:1px solid #e5e7eb"><strong>${Number(overview.winRate).toFixed(1)}%</strong></td></tr>
                            <tr><td style="padding:8px;border:1px solid #e5e7eb">Net P&L</td><td style="padding:8px;border:1px solid #e5e7eb"><strong>$${Number(overview.totalPnl).toFixed(2)}</strong></td></tr>
                          </table>

                          <p style="margin-top:20px"><a href="${process.env.CLIENT_URL}/journal" style="color:#6366f1">View your full journal →</a></p>
                          <p style="color:#6b7280;font-size:12px;margin-top:24px">To stop these emails, go to Profile → Notifications and turn off Daily summary.</p>
                        </div>`
                    );

                    console.log(`[CRON] Daily summary sent to ${user.email}`);
                } catch (userErr) {
                    console.error(`[CRON] Failed for user ${pref.userId}:`, userErr);
                }
            }
        } catch (err) {
            console.error("[CRON] Daily summary cron failed:", err);
        }
    }, {
        timezone: "UTC",
    });

    console.log("[CRON] Daily summary cron scheduled for 8PM IST (14:30 UTC)");
}
