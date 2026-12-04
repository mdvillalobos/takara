import type {Period} from "@/types/accountTypes";

// Nominal rate conversion on a 365-day year, with seven days per week.
const periodsPerYear: Record<Period, number> = {
    daily: 365, weekly: 365 / 7, monthly: 12, quarterly: 4, semi_annual: 2, annual: 1,
};

export const ratePerCredit = (rate: number, ratePeriod: Period, frequency: Period) =>
    rate / 100 * (periodsPerYear[ratePeriod] / periodsPerYear[frequency]);

export const estimateInterestCentavos = (balance: number, rate: number, ratePeriod: Period, creditFrequency: Period) => {
    const credit = Math.round(Math.max(0, balance) * ratePerCredit(rate, ratePeriod, creditFrequency));
    return Number.isSafeInteger(credit) && rate >= 0 ? credit : null;
};

export const interestDueDate = (start: string, frequency: Period, period: number) => {
    const date = new Date(start + "T00:00:00Z");
    if (frequency === "daily" || frequency === "weekly") {
        date.setUTCDate(date.getUTCDate() + period * (frequency === "weekly" ? 7 : 1));
    } else {
        // Anchor to the original day so January 31 continues to March 31 after February.
        const day = date.getUTCDate();
        const months = {monthly: 1, quarterly: 3, semi_annual: 6, annual: 12};
        date.setUTCMonth(date.getUTCMonth() + months[frequency] * period + 1, 0);
        date.setUTCDate(Math.min(day, date.getUTCDate()));
    }
    return date.toISOString().slice(0, 10);
};
