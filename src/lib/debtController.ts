import type {SQLiteDatabase} from "expo-sqlite";
import type {Debt} from "@/types/debtTypes";

export type NewDebt = Pick<Debt, "counterpartyName" | "direction" | "totalAmountCentavos" | "date"> & {
    accountId: number;
    openingAlreadyRecorded?: boolean;
};

const debtFields = "*, date(createdAt,'localtime') AS date";
export class DebtController {
    static getDebtList(db: SQLiteDatabase) {
        return db.getAllAsync<Debt>(`SELECT ${debtFields} FROM debt_summary ORDER BY createdAt DESC, id DESC`);
    }

    static getById(db: SQLiteDatabase, id: number) {
        return db.getFirstAsync<Debt>(`SELECT ${debtFields} FROM debt_summary WHERE id=?`, id);
    }

    static async createDebt(db: SQLiteDatabase, debt: NewDebt) {
        if (!Number.isSafeInteger(debt.totalAmountCentavos) || debt.totalAmountCentavos <= 0) throw new Error("Enter a positive debt amount.");
        const result = await db.runAsync(`INSERT INTO debts (counterpartyName, direction, totalAmountCentavos, openingAccountId, openingAlreadyRecorded, createdAt)
            SELECT $name,$direction,$amount,id,$alreadyRecorded,strftime('%Y-%m-%dT%H:%M:%fZ',$date,'utc') FROM accounts WHERE id=$account
            AND date($date,'+0 days')=$date AND $date BETWEEN date(openingDate,'localtime') AND date('now','localtime')`,
            {$alreadyRecorded: Number(debt.openingAlreadyRecorded ?? false), $name: debt.counterpartyName.trim(), $direction: debt.direction, $amount: debt.totalAmountCentavos, $account: debt.accountId, $date: debt.date});
        if (!result.changes) throw new Error("Choose an account open on the date of the debt.");
        return result.lastInsertRowId;
    }

    static async updateDebt(db: SQLiteDatabase, id: number, amount: number, date: string, accountId: number, action: "increase" | "payment") {
        if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Enter a positive debt amount.");
        const result = await db.runAsync(`INSERT INTO transactions (accountId,debtId,transactionType,transactionAction,category,flow,description,amountCentavos,occurredAt)
            SELECT a.id,d.id,'debt',$action,'debt',
                CASE WHEN (d.direction='i_owe')=($action='increase') THEN 'in' ELSE 'out' END,
                d.counterpartyName,$amount,strftime('%Y-%m-%dT%H:%M:%fZ',$date,'utc')
            FROM debt_summary d JOIN accounts a ON a.id=$account WHERE d.id=$id
              AND date($date,'+0 days')=$date AND $date BETWEEN MAX(date(d.createdAt,'localtime'),date(a.openingDate,'localtime')) AND date('now','localtime')
              AND CASE $action WHEN 'payment' THEN $amount<=d.principalCentavos-d.paidCentavos ELSE d.principalCentavos<=9007199254740991-$amount END`,
            {$id: id, $amount: amount, $account: accountId, $date: date, $action: action});
        if (!result.changes) throw new Error("Check the account, date and outstanding debt balance.");
        return result.lastInsertRowId;
    }
}
