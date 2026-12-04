import type {SQLiteDatabase} from "expo-sqlite";
import type {Account, AccountType} from "@/types/accountTypes";

type Interest = Pick<Account, "interestRatePpm" | "interestRatePeriod" | "interestCreditFrequency">;
type NewAccount = Pick<Account, "accountName" | "accountType" | "openingDate" | "openingBalanceCentavos"> & Interest;

type AccountSnapshot = {
    accountId: number;
    startDate: string;
    remainingBalanceCentavos: number;
    openingBalanceCentavos: number;
    moneyInCentavos: number;
    moneyOutCentavos: number;
    totalTransactions: number;
    lastEntry: string | null;
};

const accountFields = `id, accountType, accountName, date(openingDate,'localtime') AS openingDate,
    openingBalanceCentavos, balanceCentavos, hasAllowance, openingAllowanceCentavos,
    interestRatePpm, interestRatePeriod, interestCreditFrequency, createdAt, updatedAt`;

function validateSettings(amount: number, settings: Interest) {
    if (!Number.isSafeInteger(amount)) throw new Error("Enter a valid account balance.");
    const rate = settings.interestRatePpm;
    if (rate !== null && (!Number.isSafeInteger(rate) || rate < 0)) throw new Error("Enter a valid interest rate.");
}

export class AccountController {
    static getAccountList(db: SQLiteDatabase) {
        return db.getAllAsync<Account>(`SELECT ${accountFields} FROM accounts ORDER BY accountName COLLATE NOCASE, id`);
    }

    static getCurrentAccount(db: SQLiteDatabase, id: number) {
        return db.getFirstAsync<Account>(`SELECT ${accountFields} FROM accounts WHERE id=?`, id);
    }

    static async getTotalBalances(db: SQLiteDatabase) {
        const row = await db.getFirstAsync<{totalCentavos: number}>("SELECT COALESCE(SUM(balanceCentavos),0) totalCentavos FROM accounts");
        return row ?? {totalCentavos: 0};
    }

    static async addAccount(db: SQLiteDatabase, account: NewAccount) {
        validateSettings(account.openingBalanceCentavos, account);
        const result = await db.runAsync(`INSERT INTO accounts
            (accountType, accountName, openingDate, openingBalanceCentavos, balanceCentavos, interestRatePpm, interestRatePeriod, interestCreditFrequency)
            SELECT $type, $name, strftime('%Y-%m-%dT%H:%M:%fZ', $day,'utc'), $amount, $amount, $rate, $period, $frequency
            WHERE date($day,'+0 days')=$day AND $day<=date('now','localtime')`,
            {$type: account.accountType, $name: account.accountName.trim(), $rate: account.interestRatePpm,
                $period: account.interestRatePeriod, $frequency: account.interestCreditFrequency,
                $day: account.openingDate, $amount: account.openingBalanceCentavos});
        if (!result.changes) throw new Error("Choose a valid opening date.");
        return result.lastInsertRowId;
    }

    static async updateAccount(db: SQLiteDatabase, id: number, name: string, type: AccountType, adjustment: number, interest: Interest) {
        validateSettings(adjustment, interest);
        const result = await db.runAsync(`UPDATE accounts SET accountName=?, accountType=?, openingBalanceCentavos=openingBalanceCentavos+?,
            balanceCentavos=balanceCentavos+?, interestRatePpm=?, interestRatePeriod=?, interestCreditFrequency=?,
            updatedAt=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND abs(balanceCentavos+?)<=9007199254740991
            AND abs(openingBalanceCentavos+?)<=9007199254740991`, name.trim(), type, adjustment, adjustment, interest.interestRatePpm,
            interest.interestRatePeriod, interest.interestCreditFrequency, id, adjustment, adjustment);
        if (!result.changes) throw new Error("Check the account and balance.");
    }

    static async deleteAccount(db: SQLiteDatabase, id: number) {
        const result = await db.runAsync(`DELETE FROM accounts WHERE id=? AND NOT EXISTS
            (SELECT 1 FROM transactions WHERE accountId=accounts.id) AND NOT EXISTS
            (SELECT 1 FROM debts WHERE openingAccountId=accounts.id)`, id);
        if (!result.changes) throw new Error("Remove the account’s History entries before deleting it.");
    }

    static getAccountSnapshot(db: SQLiteDatabase, id: number, month: string) {
        return db.getFirstAsync<AccountSnapshot>(`WITH activity AS (
            SELECT
                COALESCE(SUM(CASE WHEN date >= $start AND date < date($start,'+1 month') AND balanceDeltaCentavos>0 THEN balanceDeltaCentavos END),0) moneyInCentavos,
                COALESCE(SUM(CASE WHEN date >= $start AND date < date($start,'+1 month') AND balanceDeltaCentavos<0 THEN -balanceDeltaCentavos END),0) moneyOutCentavos,
                COALESCE(SUM(CASE WHEN date >= date($start,'+1 month') THEN balanceDeltaCentavos END),0) later,
                COUNT(CASE WHEN date >= $start AND date < date($start,'+1 month') THEN 1 END) totalTransactions,
                MAX(CASE WHEN date < date($start,'+1 month') THEN date END) lastEntry
            FROM transaction_list WHERE accountId=$id
        ) SELECT a.id accountId, $start startDate, moneyInCentavos, moneyOutCentavos, totalTransactions, lastEntry,
            a.balanceCentavos-later-moneyInCentavos+moneyOutCentavos openingBalanceCentavos,
            a.balanceCentavos-later remainingBalanceCentavos
        FROM accounts a CROSS JOIN activity WHERE a.id=$id`, {$start: month+"-01", $id: id});
    }
}
