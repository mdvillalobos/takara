import type {SQLiteDatabase} from "expo-sqlite";
import {insertBillPeriods} from "@/databse/init";
import type {BillInput, BillPlan, BillsPeriod} from "@/types/billTypes";

const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

function billValues(input: BillInput) {
    const {monthlyAmountCentavos, dueDay, startMonth, durationMonths} = input;
    const name = input.description.trim();
    if (!name) throw new Error("Enter a bill name.");
    if (!Number.isSafeInteger(monthlyAmountCentavos) || monthlyAmountCentavos < 1)
        throw new Error("Enter a positive monthly amount.");
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) throw new Error("Choose a due day from 1 to 31.");
    if (!monthPattern.test(startMonth)) throw new Error("Choose a valid starting month.");
    const monthsAvailable = (9999 - Number(startMonth.slice(0, 4))) * 12 + 13 - Number(startMonth.slice(5));
    if (
        durationMonths !== null &&
        (!Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > monthsAvailable)
    ) {
        throw new Error("Enter a positive installment term that fits the calendar.");
    }
    return {
        $name: name,
        $amount: monthlyAmountCentavos,
        $day: dueDay,
        $start: startMonth,
        $installment: Number(durationMonths !== null),
        $term: durationMonths,
    };
}

export class BillsController {
    static ensurePeriods(db: SQLiteDatabase, month: string) {
        if (!monthPattern.test(month)) throw new Error("Choose a valid billing month.");
        return db.runAsync(insertBillPeriods("NULL", "$month"), {$month: month});
    }

    static async addBill(db: SQLiteDatabase, input: BillInput & {alreadyPaid?: boolean}) {
        const result = await db.runAsync(
            `INSERT INTO bills
            (description,monthlyAmountCentavos,dueDay,startMonth,isInstallment,durationMonths,openingPaidThroughMonth)
            VALUES ($name,$amount,$day,$start,$installment,$term,
                CASE WHEN $paid AND $start <= strftime('%Y-%m','now','localtime') THEN strftime('%Y-%m','now','localtime') END)`,
            {...billValues(input), $paid: Number(input.alreadyPaid ?? false)},
        );
        return result.lastInsertRowId;
    }

    static async updateBill(db: SQLiteDatabase, id: number, input: BillInput) {
        const result = await db.runAsync(
            `UPDATE bills SET description=$name, monthlyAmountCentavos=$amount,
            dueDay=$day,startMonth=$start,isInstallment=$installment,durationMonths=$term,
            updatedAt=strftime('%Y-%m-%dT%H:%M:%fZ','now')
            WHERE id=$id AND archivedAt IS NULL AND NOT EXISTS (
                SELECT 1 FROM bill_period_balances p WHERE p.billId=$id
                AND (p.billingMonth<=strftime('%Y-%m','now','localtime') OR p.paidCentavos>0)
                AND ($installment<>isInstallment OR $start<>startMonth OR ($installment=1 AND p.installmentNumber>$term))
            )`,
            {...billValues(input), $id: id},
        );
        if (!result.changes)
            throw new Error(
                "Existing periods keep their start month and bill type. The term must include every past or paid installment.",
            );
    }

    static async deleteBill(db: SQLiteDatabase, id: number) {
        const result = await db.runAsync("DELETE FROM bills WHERE id=?", id);
        if (!result.changes) throw new Error("This bill is unavailable.");
    }

    static getPlans(db: SQLiteDatabase) {
        return db.getAllAsync<BillPlan>(`SELECT b.*, COALESCE(SUM(p.paidCentavos),0) totalPaidCentavos,
            COUNT(CASE WHEN p.remainingCentavos=0 THEN 1 END) paidMonths
            FROM bills b LEFT JOIN bill_period_balances p ON p.billId=b.id
            GROUP BY b.id ORDER BY b.description COLLATE NOCASE,b.id`);
    }

    static getPeriods(db: SQLiteDatabase, month: string) {
        return db.getAllAsync<BillsPeriod>(
            `SELECT * FROM bill_period_balances
            WHERE billingMonth=$month OR ($month=strftime('%Y-%m','now','localtime') AND billingMonth<$month AND remainingCentavos>0)
            ORDER BY dueDate,billId`,
            {$month: month},
        );
    }

    static async countUpcomingNextMonth(db: SQLiteDatabase, month: string) {
        const row = await db.getFirstAsync<{count: number}>(
            `WITH nextMonth AS (SELECT strftime('%Y-%m', ? || '-01', '+1 month') AS month)
             SELECT COUNT(*) AS count FROM bills b CROSS JOIN nextMonth n
             LEFT JOIN bill_period_balances p ON p.billId = b.id AND p.billingMonth = n.month
             WHERE p.remainingCentavos > 0
                OR (p.id IS NULL AND b.isInstallment = 0 AND b.archivedAt IS NULL AND b.startMonth <= n.month)`,
            month,
        );
        return row?.count ?? 0;
    }

    static getPeriod(db: SQLiteDatabase, id: number) {
        return db.getFirstAsync<BillsPeriod & {description: string}>(
            `SELECT p.*,b.description FROM bill_period_balances p
            JOIN bills b ON b.id=p.billId WHERE p.id=?`,
            id,
        );
    }
}
