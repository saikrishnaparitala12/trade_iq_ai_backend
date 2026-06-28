import { Plan } from "../models/Plan";

export async function seedPlans() {
    const defaultPlans = [
        {
            tier: "STARTER",
            name: "Starter",
            planType: "GATEWAY",
            currency: "INR",
            priceMonthly: 0,
            priceQuarterly: 0,
            priceYearly: 0,
            features: ["10 signals / day", "Up to 4 journal entries", "Basic analytics", "Community"],
            isActive: true,
        },
        {
            tier: "PRO",
            name: "Pro",
            planType: process.env.PLAN_TYPE_PRO || "GATEWAY",
            currency: "INR",
            priceMonthly: Number(process.env.PLAN_PRICE_PRO_MONTHLY ?? 49900),
            priceQuarterly: Number(process.env.PLAN_PRICE_PRO_QUARTERLY ?? 134900),
            priceYearly: Number(process.env.PLAN_PRICE_PRO_YEARLY ?? 499000),
            features: ["Unlimited signals", "Real-time alerts", "Full analytics", "Unlimited journal", "Position sizer"],
            isActive: true,
        },
        {
            tier: "ELITE",
            name: "Elite",
            planType: process.env.PLAN_TYPE_ELITE || "GATEWAY",
            currency: "INR",
            priceMonthly: Number(process.env.PLAN_PRICE_ELITE_MONTHLY ?? 99900),
            priceQuarterly: Number(process.env.PLAN_PRICE_ELITE_QUARTERLY ?? 269900),
            priceYearly: Number(process.env.PLAN_PRICE_ELITE_YEARLY ?? 999000),
            features: ["Everything in Pro", "Priority support", "Custom strategies", "Dedicated manager", "API access"],
            isActive: true,
        },
    ];

    for (const plan of defaultPlans) {
        const existing = await Plan.findOne({ where: { tier: plan.tier } as any });
        if (!existing) {
            await Plan.create(plan as any);
            console.log(`Seeded plan: ${plan.name} (${plan.planType}) - ₹${(plan.priceMonthly ?? 0) / 100}/mo`);
        } else {
            // always sync prices from env
            await existing.update({
                priceMonthly: plan.priceMonthly,
                priceQuarterly: plan.priceQuarterly,
                priceYearly: plan.priceYearly,
                planType: plan.planType,
                currency: plan.currency,
                features: plan.features,
            } as any);
        }
    }
}
