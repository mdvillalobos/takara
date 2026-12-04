import type {SQLiteDatabase} from "expo-sqlite";
import type {Period} from "@/types/accountTypes";
import {FormatUtil} from "@/utils/formatUtil";
import {interestDueDate, ratePerCredit} from "@/utils/interest";

type InterestSchedule = {
    id: number;
    accountId: number;
    ratePpm: number;
    ratePeriod: Period;
    frequency: Period;
    startDate: string;
    endDate: string | null;
    creditedThrough: string;
    periodsPaid: number;
};

export const postDueInterest = async (db: SQLiteDatabase, today = FormatUtil.localDate(new Date())) => {
    const schedules = await db.getAllAsync<InterestSchedule>(
        `SELECT * FROM interest_schedules WHERE creditedThrough < ?
         AND (endDate IS NULL OR creditedThrough < endDate) ORDER BY accountId, id`, today);
    for (const schedule of schedules) {
        let start = schedule.creditedThrough;
        let period = schedule.periodsPaid + 1;
        while (start < today) {
            const due = interestDueDate(schedule.startDate, schedule.frequency, period);
            const end = schedule.endDate && schedule.endDate < due ? schedule.endDate : due;
            if (end > today || start >= end) break;

            // Each closing balance earns for the days it was held. The due day's entries
            // belong to the next period, including the interest credited by this update.
            const result = await db.runAsync(
                `WITH changes(day, delta) AS (
                     SELECT $start, openingBalanceCentavos FROM accounts WHERE id = $bank
                     UNION ALL
                     SELECT MAX(t.date, $start), t.balanceDeltaCentavos
                     FROM transaction_list t JOIN accounts b ON b.id = t.accountId
                     WHERE b.id = $bank AND t.date >= date(b.openingDate,'localtime') AND t.date < $end
                 ), balances AS (
                     SELECT day, LEAD(day, 1, $end) OVER (ORDER BY day) AS nextDay,
                         SUM(SUM(delta)) OVER (ORDER BY day) AS balance FROM changes GROUP BY day
                 ), earned AS (
                     SELECT SUM(MAX(0, balance) * (julianday(nextDay) - julianday(day)))
                        * $rate / (julianday($due) - julianday($start)) AS amount FROM balances
                 )
                 UPDATE interest_schedules SET
                    (creditCentavos, remainder) = (
                        SELECT MAX(0, ROUND(amount + remainder)),
                            amount + remainder - MAX(0, ROUND(amount + remainder)) FROM earned
                    ), creditedThrough = $end, periodsPaid = $period
                 WHERE id = $id AND creditedThrough = $start AND endDate IS $closed
                   AND NOT EXISTS (SELECT 1 FROM interest_schedules previous
                       WHERE previous.accountId = $bank AND previous.id < $id AND previous.creditedThrough < previous.endDate)`,
                {$bank: schedule.accountId, $id: schedule.id, $start: start, $end: end,
                    $due: due, $closed: schedule.endDate, $period: period,
                    $rate: ratePerCredit(schedule.ratePpm / 10000, schedule.ratePeriod, schedule.frequency)});
            // The guarded update and the trigger that inserts the transaction are one SQLite statement.
            if (!result.changes) break;
            start = end;
            period++;
        }
    }
};
