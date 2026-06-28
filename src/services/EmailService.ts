import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM ?? "TradeIQ AI <noreply@tradeiqai.com>";

export async function sendEmail(to: string, subject: string, html: string) {
    if (!process.env.RESEND_API_KEY) {
        console.log(`[EMAIL SKIPPED – no RESEND_API_KEY] To: ${to} | Subject: ${subject}`);
        return;
    }
    await resend.emails.send({ from: FROM, to, subject, html });
}

export function subscriptionConfirmationHtml(name: string, planName: string, amount: string) {
    return `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px">
      <h2 style="color:#6366f1">TradeIQ AI</h2>
      <h3>Payment Successful 🎉</h3>
      <p>Hi ${name},</p>
      <p>Your <strong>${planName}</strong> subscription is now active.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:8px;border:1px solid #e5e7eb">Plan</td><td style="padding:8px;border:1px solid #e5e7eb"><strong>${planName}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e5e7eb">Amount</td><td style="padding:8px;border:1px solid #e5e7eb"><strong>${amount}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e5e7eb">Status</td><td style="padding:8px;border:1px solid #e5e7eb;color:green"><strong>Active</strong></td></tr>
      </table>
      <p>You now have access to all ${planName} features. <a href="${process.env.CLIENT_URL}/dashboard">Go to Dashboard</a></p>
      <p style="color:#6b7280;font-size:12px">TradeIQ AI — AI-powered trading signals</p>
    </div>`;
}

export function otpEmailHtml(otp: string) {
    return `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px">
      <h2 style="color:#6366f1">TradeIQ AI</h2>
      <h3>Password Reset</h3>
      <p>Your one-time reset code is:</p>
      <div style="font-size:36px;font-weight:bold;letter-spacing:8px;text-align:center;padding:16px;background:#f3f4f6;border-radius:8px;margin:16px 0">${otp}</div>
      <p style="color:#6b7280;font-size:13px">This code expires in 10 minutes. If you didn't request this, ignore this email.</p>
    </div>`;
}

export function newSignalEmailHtml(signal: {
    symbol: string; direction: string; entry: number;
    target: number; stop: number; confidence: number; rationale?: string;
}) {
    return `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px">
      <h2 style="color:#6366f1">TradeIQ AI</h2>
      <h3>🚨 New ${signal.direction.toUpperCase()} Signal: ${signal.symbol}</h3>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:8px;border:1px solid #e5e7eb"><strong>Entry</strong></td><td style="padding:8px;border:1px solid #e5e7eb">₹${signal.entry.toLocaleString()}</td></tr>
        <tr><td style="padding:8px;border:1px solid #e5e7eb"><strong>Target</strong></td><td style="padding:8px;border:1px solid #e5e7eb;color:green">₹${signal.target.toLocaleString()}</td></tr>
        <tr><td style="padding:8px;border:1px solid #e5e7eb"><strong>Stop Loss</strong></td><td style="padding:8px;border:1px solid #e5e7eb;color:red">₹${signal.stop.toLocaleString()}</td></tr>
        <tr><td style="padding:8px;border:1px solid #e5e7eb"><strong>Confidence</strong></td><td style="padding:8px;border:1px solid #e5e7eb">${signal.confidence}%</td></tr>
      </table>
      ${signal.rationale ? `<p><strong>Analysis:</strong> ${signal.rationale}</p>` : ""}
      <p><a href="${process.env.CLIENT_URL}/signals" style="color:#6366f1">View all signals →</a></p>
    </div>`;
}

// ===================== SUBSCRIPTION LIFECYCLE EMAILS =====================

/**
 * Email sent when subscription is about to expire (7 days or 3 days notice)
 */
export function subscriptionExpiringHtml(name: string, planName: string, daysRemaining: number, endDate: string) {
    return `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px">
      <h2 style="color:#6366f1">TradeIQ AI</h2>
      <h3>⏰ Your Subscription Expires in ${daysRemaining} Day${daysRemaining > 1 ? 's' : ''}</h3>
      <p>Hi ${name},</p>
      <p>Your <strong>${planName}</strong> plan will expire on <strong>${endDate}</strong>.</p>
      <p>Renew now to avoid interruption and continue accessing premium features.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:8px;border:1px solid #e5e7eb">Plan</td><td style="padding:8px;border:1px solid #e5e7eb"><strong>${planName}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e5e7eb">Expires</td><td style="padding:8px;border:1px solid #e5e7eb;color:red"><strong>${endDate}</strong></td></tr>
      </table>
      <p><a href="${process.env.CLIENT_URL}/subscription" style="display:inline-block;background:#6366f1;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">Renew Now</a></p>
      <p style="color:#6b7280;font-size:12px;margin-top:24px">TradeIQ AI — AI-powered trading signals</p>
    </div>`;
}

/**
 * Email sent when subscription has expired
 */
export function subscriptionExpiredHtml(name: string, planName: string) {
    return `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px">
      <h2 style="color:#6366f1">TradeIQ AI</h2>
      <h3>❌ Subscription Expired</h3>
      <p>Hi ${name},</p>
      <p>Your <strong>${planName}</strong> subscription has expired.</p>
      <p>You've lost access to premium features. Renew now to regain access.</p>
      <p><a href="${process.env.CLIENT_URL}/subscription" style="display:inline-block;background:#6366f1;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">Renew Now</a></p>
      <p style="color:#6b7280;font-size:12px;margin-top:24px">TradeIQ AI — AI-powered trading signals</p>
    </div>`;
}

/**
 * Email sent on successful subscription renewal
 */
export function subscriptionRenewedHtml(name: string, planName: string, amount: string, endDate: string) {
    return `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px">
      <h2 style="color:#6366f1">TradeIQ AI</h2>
      <h3>🔄 Subscription Renewed Successfully</h3>
      <p>Hi ${name},</p>
      <p>Your <strong>${planName}</strong> subscription has been renewed. Thank you!</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:8px;border:1px solid #e5e7eb">Plan</td><td style="padding:8px;border:1px solid #e5e7eb"><strong>${planName}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e5e7eb">Amount</td><td style="padding:8px;border:1px solid #e5e7eb"><strong>${amount}</strong></td></tr>
        <tr><td style="padding:8px;border:1px solid #e5e7eb">Valid Until</td><td style="padding:8px;border:1px solid #e5e7eb"><strong>${endDate}</strong></td></tr>
      </table>
      <p><a href="${process.env.CLIENT_URL}/dashboard" style="color:#6366f1">Go to Dashboard →</a></p>
      <p style="color:#6b7280;font-size:12px;margin-top:24px">TradeIQ AI — AI-powered trading signals</p>
    </div>`;
}
