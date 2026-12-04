import type {SQLiteDatabase} from "expo-sqlite";
import type {CashAction, CategoryType, Transaction} from "@/types/transactionTypes";

type TransactionAmount = {
    accountId: number;
    date: string;
    amountCentavos: number;
};

type EditableTransaction = TransactionAmount & {
    entryKind: "expense" | "allowance";
    category: CategoryType;
    description: string;
    countsTowardAllowance?: boolean;
    billPeriod?: {id: number; billId: number; billingMonth: string};
};

type CashEntry = TransactionAmount & {entryKind: Exclude<CashAction, "transfer">};
type TransferEntry = TransactionAmount & {entryKind: "transfer"; destinationAccountId: number};
export type NewTransaction = EditableTransaction | CashEntry | TransferEntry;

const validAccountDate = `id=$account AND date($date,'+0 days')=$date
    AND $date BETWEEN date(openingDate,'localtime') AND date('now','localtime')`;
const occurredAt = "strftime('%Y-%m-%dT%H:%M:%fZ',$date,'utc')";

const availableBalance = `MIN(balanceCentavos, balanceCentavos - COALESCE((
    SELECT SUM(balanceDeltaCentavos) FROM transaction_list WHERE accountId=$account AND date>$date
),0))`;

function validateAmount(amount: number) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Enter a positive peso amount.");
    }

}

function entryValues(entry: EditableTransaction | CashEntry) {
    validateAmount(entry.amountCentavos);
    const labeled = entry.entryKind === "expense" || entry.entryKind === "allowance";
    return {
        $account: entry.accountId,
        $kind: entry.entryKind,
        $date: entry.date,
        $amount: entry.amountCentavos,
        $category: labeled ? (entry.entryKind === "allowance" ? "allowance" : entry.category) : null,
        $description: labeled ? entry.description.trim() : (entry.entryKind === "deposit" ? "Deposit" : "Withdrawal"),
        $counted: Number(entry.entryKind === "expense" && !!entry.countsTowardAllowance),
    };
}

export class TransactionController {
    static getTransactionList(db: SQLiteDatabase, month?: string, limit = -1) {
        const start = month ? month+"-01" : null;
        return db.getAllAsync<Transaction>(`SELECT * FROM transaction_list
            WHERE $start IS NULL OR (date >= $start AND date < date($start,'+1 month'))
            ORDER BY occurredAt DESC,id DESC LIMIT $limit`, {$start: start, $limit: limit});
    }

    static getById(db: SQLiteDatabase, id: number) {
        return db.getFirstAsync<Transaction>("SELECT * FROM transaction_list WHERE id=?", id);
    }

    static async addTransaction(db: SQLiteDatabase, entry: NewTransaction) {
        if (entry.entryKind === "transfer") {
            validateAmount(entry.amountCentavos);
            // One INSERT records both sides or rolls back both balances if either side fails.
            const result = await db.runAsync(
                `INSERT INTO transactions (accountId, transactionType, transactionAction, transferId, flow,
                    occurredAt, description, amountCentavos)
                 WITH pair AS MATERIALIZED (
                    SELECT source.id AS fromId, source.accountName AS fromName, dest.id AS toId,
                        dest.accountName AS toName, lower(hex(randomblob(16))) AS transferId
                    FROM (SELECT id, accountName FROM accounts WHERE ${validAccountDate}
                        AND ${availableBalance} >= $amount) source
                    JOIN accounts dest ON dest.id=$destination AND dest.id<>source.id
                        AND date(dest.openingDate,'localtime') <= $date
                 )
                 SELECT CASE flow WHEN 'out' THEN fromId ELSE toId END, 'account_movement', 'transfer', transferId,
                    flow, ${occurredAt}, CASE flow WHEN 'out' THEN 'Transfer to ' || toName ELSE 'Transfer from ' || fromName END, $amount
                 FROM pair CROSS JOIN (SELECT 'out' AS flow UNION ALL SELECT 'in')`,
                {$account: entry.accountId, $destination: entry.destinationAccountId, $amount: entry.amountCentavos, $date: entry.date},
            );
            if (!result.changes) throw new Error("Check both accounts, the transfer date, and the available balance.");
            return result.lastInsertRowId;
        }
        const period = entry.entryKind === "expense" ? entry.billPeriod : undefined;
        const result = await db.runAsync(
            `INSERT INTO transactions (accountId, transactionType, transactionAction, category, flow,
                occurredAt, description, amountCentavos, countsTowardAllowance, billPeriodId)
             SELECT id,
                CASE $kind WHEN 'expense' THEN 'expense' ELSE 'account_movement' END,
                CASE $kind WHEN 'expense' THEN NULL WHEN 'allowance' THEN 'deposit' ELSE $kind END,
                $category, CASE WHEN $kind IN ('expense','withdrawal') THEN 'out' ELSE 'in' END,
                ${occurredAt}, $description, $amount, $counted, $billPeriod
             FROM accounts WHERE ${validAccountDate}
                AND ($billPeriod IS NULL OR EXISTS (SELECT 1 FROM billPeriods WHERE id=$billPeriod AND billId=$bill AND billingMonth=$month))
                AND ($kind <> 'withdrawal' OR ${availableBalance} >= $amount)`,
            {...entryValues(entry), $billPeriod: period?.id ?? null, $bill: period?.billId ?? null, $month: period?.billingMonth ?? null},
        );
        if (!result.changes) {
            if (entry.entryKind === "withdrawal") throw new Error("Check the date and available balance for this withdrawal.");
            throw new Error("Choose an account open on the entry date.");
        }
        return result.lastInsertRowId;
    }

    static async updateTransaction(db: SQLiteDatabase, id: number, entry: EditableTransaction) {
        const result = await db.runAsync(`UPDATE transactions SET accountId=$account, category=$category, occurredAt=${occurredAt},
            description=$description,amountCentavos=$amount,countsTowardAllowance=$counted,updatedAt=strftime('%Y-%m-%dT%H:%M:%fZ','now')
            WHERE id IN (SELECT id FROM transaction_list WHERE id=$id AND entryKind=$kind)
              AND EXISTS(SELECT 1 FROM accounts WHERE ${validAccountDate})`, {...entryValues(entry), $id: id});
        if (!result.changes) throw new Error("Check the account, entry and date.");
    }

    static async deleteTransaction(db: SQLiteDatabase, id: number, kind: Transaction["entryKind"]) {
        const result = await db.runAsync(`DELETE FROM transactions WHERE id IN (
            SELECT t.id FROM transaction_list t JOIN accounts a ON a.id=t.accountId
            LEFT JOIN debt_summary d ON d.id=t.debtId WHERE t.id=? AND t.entryKind=? AND t.entryKind<>'transfer'
              AND (t.entryKind NOT IN ('deposit','interest') OR a.balanceCentavos>=t.amountCentavos)
              AND (t.entryKind<>'debtIncrease' OR d.principalCentavos-t.amountCentavos>=d.paidCentavos)
              AND (t.entryKind<>'debtOpening' OR (d.openingPaidAmountCentavos=0 AND NOT EXISTS (
                SELECT 1 FROM transactions other WHERE other.debtId=t.debtId AND other.id<>t.id)))
        )`, id, kind);
        if (!result.changes) {
            if (kind === "debtOpening") throw new Error("Remove the debt’s payments and increases first.");
            if (kind === "debtIncrease") throw new Error("Removing this increase would leave the debt below the amount paid.");
            throw new Error("This entry is unavailable or removing it would overdraw the account.");
        }
    }
}
