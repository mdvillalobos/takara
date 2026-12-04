import type {SQLiteDatabase} from "expo-sqlite";

// Both the schedule triggers and month catch-up use the same calendar rules.
export const insertBillPeriods = (billId: "NEW.id" | "OLD.id" | "NULL", throughMonth: "$month" | "strftime('%Y-%m','now','localtime')") => `
    INSERT INTO billPeriods (billId, billingMonth, dueDate, amountDueCentavos, installmentNumber)
    SELECT id, month, month || '-' || printf('%02d', MIN(dueDay,
        COALESCE(CAST(strftime('%d', date(month || '-01','+1 month','-1 day')) AS INTEGER),31))), amount,
        CASE WHEN installments = 1 THEN number END
    FROM (
        WITH RECURSIVE schedule(id, month, lastMonth, number, dueDay, amount, installments) AS (
            SELECT id, startMonth, CASE WHEN isInstallment=1 THEN
                strftime('%Y-%m', startMonth || '-01', printf('+%d months',durationMonths-1))
                ELSE MAX(startMonth,${throughMonth}) END,
                1, dueDay, monthlyAmountCentavos, isInstallment
            FROM bills WHERE archivedAt IS NULL AND (${billId} IS NULL OR id=${billId})
            UNION ALL
            SELECT id, strftime('%Y-%m',month || '-01','+1 month'), lastMonth, number+1, dueDay, amount, installments
            FROM schedule WHERE month < lastMonth
        )
        SELECT * FROM schedule
    ) scheduled
    WHERE NOT EXISTS (SELECT 1 FROM billPeriods p WHERE p.billId=scheduled.id AND p.billingMonth=scheduled.month)
`;

// A previously recorded debt opening still belongs in History, with zero cash movement.
const balanceDelta = (row: "NEW" | "OLD" | "t") => `CASE
    WHEN ${row}.isDebtOpening = 1 AND EXISTS (
        SELECT 1 FROM debts d WHERE d.id = ${row}.debtId AND d.openingAlreadyRecorded = 1
    ) THEN 0
    WHEN ${row}.flow = 'in' THEN ${row}.amountCentavos
    ELSE -${row}.amountCentavos END`;

const createDebtsTable = `
CREATE TABLE IF NOT EXISTS debts (
    id INTEGER PRIMARY KEY,
    counterpartyName TEXT NOT NULL CHECK (length(trim(counterpartyName)) > 0),
    description TEXT,
    direction TEXT NOT NULL CHECK (direction IN ('owed_to_me', 'i_owe')),
    totalAmountCentavos INTEGER NOT NULL CHECK (typeof(totalAmountCentavos) = 'integer' AND totalAmountCentavos > 0),
    openingPaidAmountCentavos INTEGER NOT NULL DEFAULT 0 CHECK (typeof(openingPaidAmountCentavos) = 'integer' AND openingPaidAmountCentavos >= 0 AND openingPaidAmountCentavos <= totalAmountCentavos),
    dueDate TEXT,
    createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    openingAccountId INTEGER REFERENCES accounts(id),
    openingAlreadyRecorded INTEGER NOT NULL DEFAULT 0 CHECK(openingAlreadyRecorded IN (0,1))
);
`;

export const initDatabase = async (db: SQLiteDatabase): Promise<void> => {
    await db.execAsync('PRAGMA foreign_keys = ON;');

    await db.withTransactionAsync(async () => {
        // Upgrade older tables before defining the triggers and views that use these columns.
        const debtColumns = await db.getAllAsync<{name: string}>("PRAGMA table_info(debts)");
        if (debtColumns.length > 0 && !debtColumns.some(column => column.name === "openingAccountId")) {
            await db.execAsync("ALTER TABLE debts ADD COLUMN openingAccountId INTEGER REFERENCES accounts(id)");
        }
        if (debtColumns.length && !debtColumns.some(column => column.name === "openingAlreadyRecorded")) {
            await db.execAsync(`
                ALTER TABLE debts ADD COLUMN openingAlreadyRecorded INTEGER NOT NULL DEFAULT 0 CHECK(openingAlreadyRecorded IN (0,1));
                DROP TRIGGER IF EXISTS transaction_balance_insert;
                DROP TRIGGER IF EXISTS transaction_balance_update;
                DROP TRIGGER IF EXISTS transaction_balance_delete;
                DROP VIEW IF EXISTS transaction_list;
            `);
        }
        const debtTable = await db.getFirstAsync<{sql: string}>(
            "SELECT sql FROM sqlite_schema WHERE type='table' AND name='debts'"
        );
        if (debtTable?.sql.includes("'you_owe'")) {
            // Recreate the CHECK constraint and restore the original IDs before installing the opening trigger.
            await db.execAsync(`
                PRAGMA defer_foreign_keys = ON;
                CREATE TEMP TABLE legacyDebtDirections AS SELECT * FROM debts;
                DROP TABLE debts;
                ${createDebtsTable}
                INSERT INTO debts (id, counterpartyName, description, direction, totalAmountCentavos,
                    openingPaidAmountCentavos, dueDate, createdAt, updatedAt, openingAccountId, openingAlreadyRecorded)
                SELECT id, counterpartyName, description,
                    CASE direction WHEN 'you_owe' THEN 'i_owe' WHEN 'owed_to_you' THEN 'owed_to_me' ELSE direction END,
                    totalAmountCentavos, openingPaidAmountCentavos, dueDate, createdAt, updatedAt, openingAccountId, openingAlreadyRecorded
                FROM temp.legacyDebtDirections;
                DROP TABLE temp.legacyDebtDirections;
            `);
        }
        const billColumns = await db.getAllAsync<{name: string}>("PRAGMA table_info(bills)");
        if (billColumns.length && !billColumns.some(column => column.name === "openingPaidThroughMonth")) {
            await db.execAsync(`
                ALTER TABLE bills ADD COLUMN openingPaidThroughMonth TEXT;
                DROP TRIGGER IF EXISTS bill_payment_insert;
                DROP TRIGGER IF EXISTS bill_payment_update;
                DROP VIEW IF EXISTS bill_period_balances;
            `);
        }
        const transactionColumns = await db.getAllAsync<{name: string}>("PRAGMA table_info(transactions)");
        if (transactionColumns.length > 0 && !transactionColumns.some(column => column.name === "isDebtOpening")) {
            await db.execAsync("ALTER TABLE transactions ADD COLUMN isDebtOpening INTEGER NOT NULL DEFAULT 0 CHECK(isDebtOpening IN (0,1))");
        }

        if (transactionColumns.length > 0 && !transactionColumns.some(column => column.name === "billPeriodId")) {
            await db.execAsync("ALTER TABLE transactions ADD COLUMN billPeriodId INTEGER REFERENCES billPeriods(id) ON DELETE SET NULL");
        }

        await db.execAsync(`
            CREATE TABLE IF NOT EXISTS app_settings (
                id INTEGER PRIMARY KEY CHECK(id = 1),
                displayName TEXT NOT NULL CHECK(length(trim(displayName)) > 0),                
                createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
                updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
            );

            CREATE TABLE IF NOT EXISTS accounts (
                id INTEGER PRIMARY KEY,
                accountType TEXT NOT NULL CHECK(accountType IN ('online', 'digital', 'eWallet')),
                accountName TEXT NOT NULL CHECK(length(trim(accountName)) > 0),
                openingDate TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
                openingBalanceCentavos INTEGER NOT NULL DEFAULT 0 CHECK(typeof(openingBalanceCentavos) = 'integer'),
                balanceCentavos INTEGER NOT NULL DEFAULT 0 CHECK (typeof(balanceCentavos) = 'integer'),
                hasAllowance INTEGER NOT NULL DEFAULT 0 CHECK(hasAllowance IN (0, 1)), 
                openingAllowanceCentavos INTEGER NOT NULL DEFAULT 0 CHECK(typeof(openingAllowanceCentavos) = 'integer' AND openingAllowanceCentavos >= 0),
                interestRatePpm INTEGER CHECK(interestRatePpm IS NULL OR (typeof(interestRatePpm) = 'integer' AND interestRatePpm >= 0)),
                interestRatePeriod TEXT CHECK (interestRatePeriod IN ('daily', 'weekly', 'monthly', 'quarterly', 'semi_annual', 'annual')),
                interestCreditFrequency TEXT CHECK (interestCreditFrequency IN ('daily', 'weekly', 'monthly', 'quarterly', 'semi_annual', 'annual')),
                createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
                updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
                
                CHECK (( 
                    interestRatePpm IS NULL 
                    AND interestRatePeriod IS NULL 
                    AND interestCreditFrequency IS NULL
                )
                    OR
                (
                    interestRatePpm IS NOT NULL
                    AND interestRatePeriod IS NOT NULL
                    AND interestCreditFrequency IS NOT NULL
                ))
            );


            ${createDebtsTable}


            CREATE TABLE IF NOT EXISTS bills (
                id INTEGER PRIMARY KEY,
                description TEXT NOT NULL CHECK(length(trim(description)) > 0),
                monthlyAmountCentavos INTEGER NOT NULL CHECK(typeof(monthlyAmountCentavos)='integer' AND monthlyAmountCentavos BETWEEN 1 AND 9007199254740991),
                dueDay INTEGER NOT NULL CHECK(typeof(dueDay)='integer' AND dueDay BETWEEN 1 AND 31),
                isInstallment INTEGER NOT NULL DEFAULT 0 CHECK(isInstallment IN (0,1)),
                durationMonths INTEGER,
                startMonth TEXT NOT NULL CHECK(length(startMonth)=7 AND startMonth GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]' AND substr(startMonth,6,2) BETWEEN '01' AND '12'),
                openingPaidThroughMonth TEXT,
                archivedAt TEXT,
                createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
                updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
                CHECK((isInstallment=0 AND durationMonths IS NULL) OR
                    (isInstallment=1 AND durationMonths IS NOT NULL AND typeof(durationMonths)='integer' AND durationMonths>0))
            );

            CREATE TABLE IF NOT EXISTS billPeriods (
                id INTEGER PRIMARY KEY,
                billId INTEGER NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
                billingMonth TEXT NOT NULL CHECK(length(billingMonth)=7 AND billingMonth GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]' AND substr(billingMonth,6,2) BETWEEN '01' AND '12'),
                dueDate TEXT NOT NULL CHECK(length(dueDate)=10 AND date(dueDate,'+0 days') IS dueDate AND substr(dueDate,1,7)=billingMonth),
                amountDueCentavos INTEGER NOT NULL CHECK(typeof(amountDueCentavos)='integer' AND amountDueCentavos BETWEEN 1 AND 9007199254740991),
                installmentNumber INTEGER CHECK(installmentNumber IS NULL OR (typeof(installmentNumber)='integer' AND installmentNumber>0)),
                createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
                updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
                UNIQUE(billId,billingMonth), UNIQUE(billId,installmentNumber)
            );
            CREATE INDEX IF NOT EXISTS idx_billPeriods_month_due ON billPeriods(billingMonth,dueDate);
            CREATE INDEX IF NOT EXISTS idx_billPeriods_due ON billPeriods(dueDate);

            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY,
                accountId INTEGER NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
                debtId INTEGER REFERENCES debts(id) ON DELETE RESTRICT,
                billPeriodId INTEGER REFERENCES billPeriods(id) ON DELETE SET NULL,
                transactionType TEXT NOT NULL DEFAULT 'expense' CHECK (transactionType IN ('expense', 'account_movement','debt')),
                transactionAction TEXT CHECK (transactionAction IN ('transfer', 'withdrawal', 'deposit', 'interest_credit', 'increase', 'payment')),
                transferId TEXT CHECK (transferId IS NULL OR length(trim(transferId)) > 0),
                category TEXT CHECK (category IN ('food', 'bills', 'debt', 'allowance', 'shopping', 'transportation', 'interest', 'other')),
                flow TEXT NOT NULL CHECK (flow IN ('in', 'out')),
                description TEXT,
                countsTowardAllowance INTEGER NOT NULL DEFAULT 0 CHECK (countsTowardAllowance IN (0, 1)),
                amountCentavos INTEGER NOT NULL CHECK (typeof(amountCentavos) = 'integer' AND amountCentavos > 0),
                occurredAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), 
                createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
                updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
                isDebtOpening INTEGER NOT NULL DEFAULT 0 CHECK(isDebtOpening IN (0,1)),

                CHECK ((
                    transactionType = 'expense'
                    AND transactionAction IS NULL
                    AND flow = 'out'
                    AND category IS NOT NULL
                    AND debtId IS NULL
                    AND transferId IS NULL
                )
                    OR
                (
                    transactionType = 'account_movement'
                    AND transactionAction IS NOT NULL
                    AND debtId IS NULL
                    AND ((
                        transactionAction = 'transfer'
                        AND transferId IS NOT NULL
                        AND category IS NULL
                    )
                        OR
                    (
                        transactionAction = 'deposit'
                        AND transferId IS NULL
                        AND flow = 'in'
                    )
                        OR
                    (
                        transactionAction = 'withdrawal'
                        AND transferId IS NULL
                        AND flow = 'out'
                    )
                        OR
                    (
                        transactionAction = 'interest_credit'
                        AND transferId IS NULL
                        AND flow = 'in'
                        AND category IS NOT NULL
                        AND category = 'interest'
                    ))
                )
                    OR
                (
                    transactionType = 'debt'
                    AND transactionAction IS NOT NULL
                    AND transactionAction IN ('increase', 'payment')
                    AND debtId IS NOT NULL
                    AND transferId IS NULL
                    AND category IS NOT NULL
                    AND category = 'debt'
                ))
            );


            CREATE INDEX IF NOT EXISTS idx_transactions_account_occurred ON transactions(accountId, occurredAt);
    
            CREATE INDEX IF NOT EXISTS idx_transactions_bill_period ON transactions(billPeriodId);
            CREATE INDEX IF NOT EXISTS idx_transactions_debt ON transactions(debtId);
    
            CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_transfer_flow ON transactions(transferId, flow);

            CREATE TRIGGER IF NOT EXISTS account_balance_range BEFORE UPDATE OF balanceCentavos ON accounts
            WHEN NEW.balanceCentavos NOT BETWEEN -9007199254740991 AND 9007199254740991
            BEGIN SELECT RAISE(ABORT, 'Account balance exceeds supported precision'); END;
                                                                                      
            CREATE TRIGGER IF NOT EXISTS transaction_balance_insert AFTER INSERT ON transactions BEGIN
            
            UPDATE accounts SET balanceCentavos = balanceCentavos + ${balanceDelta("NEW")},
                updatedAt = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.accountId;
            END;
            
            CREATE TRIGGER IF NOT EXISTS transaction_balance_update AFTER UPDATE OF accountId, amountCentavos, flow ON transactions BEGIN
                UPDATE accounts SET balanceCentavos = balanceCentavos - ${balanceDelta("OLD")}
                    WHERE id = OLD.accountId;
                UPDATE accounts SET balanceCentavos = balanceCentavos + ${balanceDelta("NEW")}
                    WHERE id = NEW.accountId;
            END;
            
            CREATE TRIGGER IF NOT EXISTS transaction_balance_delete AFTER DELETE ON transactions BEGIN
                UPDATE accounts SET balanceCentavos = balanceCentavos - ${balanceDelta("OLD")}
                    WHERE id = OLD.accountId;
                DELETE FROM debts WHERE OLD.isDebtOpening = 1 AND id = OLD.debtId;
            END;
            
            CREATE TRIGGER IF NOT EXISTS prevent_debt_opening_reclassification BEFORE UPDATE OF openingAlreadyRecorded ON debts
            WHEN NEW.openingAlreadyRecorded <> OLD.openingAlreadyRecorded BEGIN
                SELECT RAISE(ABORT, 'Cannot change how an existing debt opening was recorded');
            END;

            CREATE TRIGGER IF NOT EXISTS debt_initial_movement AFTER INSERT ON debts WHEN NEW.openingAccountId IS NOT NULL BEGIN
                INSERT INTO transactions (accountId, debtId, transactionType, transactionAction, isDebtOpening, category, flow, description, amountCentavos, occurredAt)
                VALUES (NEW.openingAccountId, NEW.id, 'debt','increase',1,'debt',
                    CASE NEW.direction WHEN 'i_owe' THEN 'in' ELSE 'out' END, NEW.counterpartyName, NEW.totalAmountCentavos, NEW.createdAt);
            END;
            
            CREATE TRIGGER IF NOT EXISTS bill_payment_insert BEFORE INSERT ON transactions
            WHEN NEW.billPeriodId IS NOT NULL BEGIN
                SELECT CASE WHEN NEW.transactionType <> 'expense' OR NEW.category IS NOT 'bills' OR NEW.flow <> 'out'
                    THEN RAISE(ABORT,'Bill payments must be expenses in the Bills category.') END;
                SELECT CASE WHEN NEW.amountCentavos > (SELECT remainingCentavos FROM bill_period_balances WHERE id=NEW.billPeriodId)
                    THEN RAISE(ABORT,'Payment exceeds the remaining amount for this period.') END;
            END;
            CREATE TRIGGER IF NOT EXISTS bill_payment_update BEFORE UPDATE OF billPeriodId, amountCentavos, transactionType, category, flow ON transactions
            WHEN NEW.billPeriodId IS NOT NULL BEGIN
                SELECT CASE WHEN NEW.transactionType <> 'expense' OR NEW.category IS NOT 'bills' OR NEW.flow <> 'out'
                    THEN RAISE(ABORT,'Bill payments must be expenses in the Bills category.') END;
                SELECT CASE WHEN NEW.amountCentavos > (SELECT remainingCentavos FROM bill_period_balances WHERE id=NEW.billPeriodId)
                    + CASE WHEN OLD.billPeriodId = NEW.billPeriodId THEN OLD.amountCentavos ELSE 0 END
                    THEN RAISE(ABORT,'Payment exceeds the remaining amount for this period.') END;
            END;
            CREATE VIEW IF NOT EXISTS bill_period_balances AS
            SELECT paid.*, amountDueCentavos - paidCentavos AS remainingCentavos FROM (
                SELECT p.*, CASE WHEN p.billingMonth <= b.openingPaidThroughMonth THEN p.amountDueCentavos
                    ELSE COALESCE(SUM(t.amountCentavos),0) END AS paidCentavos
                FROM billPeriods p JOIN bills b ON b.id=p.billId
                LEFT JOIN transactions t ON t.billPeriodId=p.id GROUP BY p.id
            ) paid;

            CREATE TRIGGER IF NOT EXISTS schedule_new_bill AFTER INSERT ON bills BEGIN
                ${insertBillPeriods("NEW.id","strftime('%Y-%m','now','localtime')")};
            END;
            CREATE TRIGGER IF NOT EXISTS catch_up_before_bill_change BEFORE UPDATE ON bills
            WHEN OLD.archivedAt IS NULL BEGIN
                ${insertBillPeriods("OLD.id","strftime('%Y-%m','now','localtime')")};
            END;
            CREATE TRIGGER IF NOT EXISTS refresh_bill_schedule AFTER UPDATE OF dueDay,monthlyAmountCentavos,startMonth,isInstallment,durationMonths ON bills
            WHEN NEW.archivedAt IS NULL BEGIN
                DELETE FROM billPeriods WHERE billId=NEW.id AND billingMonth > strftime('%Y-%m','now','localtime')
                    AND NOT EXISTS(SELECT 1 FROM transactions WHERE billPeriodId=billPeriods.id)
                    AND (billingMonth < NEW.startMonth OR NEW.startMonth<>OLD.startMonth OR NEW.isInstallment<>OLD.isInstallment
                        OR (NEW.isInstallment=1 AND installmentNumber>NEW.durationMonths));
                UPDATE billPeriods SET amountDueCentavos=NEW.monthlyAmountCentavos,
                    dueDate=billingMonth || '-' || printf('%02d',MIN(NEW.dueDay,COALESCE(CAST(strftime('%d',date(billingMonth || '-01','+1 month','-1 day')) AS INTEGER),31))),
                    updatedAt=NEW.updatedAt
                WHERE billId=NEW.id AND billingMonth>strftime('%Y-%m','now','localtime')
                    AND NOT EXISTS (SELECT 1 FROM transactions WHERE billPeriodId=billPeriods.id);
                ${insertBillPeriods("NEW.id","strftime('%Y-%m','now','localtime')")};
            END;
            CREATE TRIGGER IF NOT EXISTS archive_bill_schedule AFTER UPDATE OF archivedAt ON bills
            WHEN NEW.archivedAt IS NOT NULL AND OLD.archivedAt IS NULL BEGIN
                DELETE FROM billPeriods WHERE billId=NEW.id AND dueDate>date('now','localtime')
                    AND NOT EXISTS(SELECT 1 FROM transactions WHERE billPeriodId=billPeriods.id);
            END;
            CREATE VIEW IF NOT EXISTS debt_summary AS
            SELECT d.*, d.totalAmountCentavos + COALESCE(SUM(CASE WHEN t.transactionAction='increase' AND t.isDebtOpening=0 THEN t.amountCentavos END),0) AS principalCentavos,
                d.openingPaidAmountCentavos + COALESCE(SUM(CASE WHEN t.transactionAction='payment' THEN t.amountCentavos END),0) AS paidCentavos
            FROM debts d LEFT JOIN transactions t ON t.debtId=d.id GROUP BY d.id;

            CREATE VIEW IF NOT EXISTS transaction_list AS
            SELECT t.*, a.accountName, a.accountType, date(t.occurredAt,'localtime') AS date,
                ${balanceDelta("t")} AS balanceDeltaCentavos,
                CASE WHEN t.transactionType='expense' THEN 'expense'
                     WHEN t.isDebtOpening=1 THEN 'debtOpening'
                     WHEN t.transactionAction='increase' THEN 'debtIncrease'
                     WHEN t.transactionAction='interest_credit' THEN 'interest'
                     WHEN t.transactionAction='deposit' AND t.category='allowance' THEN 'allowance'
                     ELSE t.transactionAction END AS entryKind
            FROM transactions t JOIN accounts a ON a.id=t.accountId;

            CREATE TABLE IF NOT EXISTS interest_schedules (
                id INTEGER PRIMARY KEY,
                accountId INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                ratePpm INTEGER NOT NULL,
                ratePeriod TEXT NOT NULL,
                frequency TEXT NOT NULL,
                startDate TEXT NOT NULL,
                endDate TEXT,
                creditedThrough TEXT NOT NULL,
                periodsPaid INTEGER NOT NULL DEFAULT 0,
                remainder REAL NOT NULL DEFAULT 0,
                creditCentavos INTEGER NOT NULL DEFAULT 0 CHECK (creditCentavos BETWEEN 0 AND 9007199254740991)
            ) STRICT;
            CREATE UNIQUE INDEX IF NOT EXISTS idx_active_interest_schedule ON interest_schedules(accountId) WHERE endDate IS NULL;

            CREATE TRIGGER IF NOT EXISTS start_account_interest AFTER INSERT ON accounts
            WHEN NEW.interestCreditFrequency IS NOT NULL
            BEGIN
                INSERT INTO interest_schedules (accountId, ratePpm, ratePeriod, frequency, startDate, creditedThrough)
                VALUES (NEW.id, NEW.interestRatePpm, NEW.interestRatePeriod, NEW.interestCreditFrequency,
                    MAX(date(NEW.openingDate, 'localtime'), date('now', 'localtime')), MAX(date(NEW.openingDate, 'localtime'), date('now', 'localtime')));
            END;

            CREATE TRIGGER IF NOT EXISTS change_account_interest AFTER UPDATE OF interestRatePpm, interestRatePeriod, interestCreditFrequency ON accounts
            WHEN OLD.interestRatePpm IS NOT NEW.interestRatePpm OR OLD.interestRatePeriod IS NOT NEW.interestRatePeriod
                OR OLD.interestCreditFrequency IS NOT NEW.interestCreditFrequency
            BEGIN
                UPDATE interest_schedules SET endDate = date('now', 'localtime') WHERE accountId = NEW.id AND endDate IS NULL;
                INSERT INTO interest_schedules (accountId, ratePpm, ratePeriod, frequency, startDate, creditedThrough)
                SELECT NEW.id, NEW.interestRatePpm, NEW.interestRatePeriod, NEW.interestCreditFrequency,
                    MAX(date(NEW.openingDate, 'localtime'), date('now', 'localtime')), MAX(date(NEW.openingDate, 'localtime'), date('now', 'localtime'))
                WHERE NEW.interestCreditFrequency IS NOT NULL;
            END;

            INSERT INTO interest_schedules (accountId, ratePpm, ratePeriod, frequency, startDate, creditedThrough)
            SELECT b.id, b.interestRatePpm, b.interestRatePeriod, b.interestCreditFrequency,
                MAX(date(b.openingDate, 'localtime'), date('now', 'localtime')), MAX(date(b.openingDate, 'localtime'), date('now', 'localtime'))
            FROM accounts b WHERE b.interestCreditFrequency IS NOT NULL AND NOT EXISTS (
                SELECT 1 FROM interest_schedules s WHERE s.accountId = b.id AND s.endDate IS NULL
            );

            CREATE TRIGGER IF NOT EXISTS post_account_interest AFTER UPDATE OF creditedThrough ON interest_schedules
            WHEN NEW.creditCentavos > 0
            BEGIN
                INSERT INTO transactions (accountId, transactionType, transactionAction, category, occurredAt, description, amountCentavos, flow)
                VALUES (NEW.accountId, 'account_movement', 'interest_credit', 'interest', strftime('%Y-%m-%dT%H:%M:%fZ', NEW.creditedThrough, 'utc'), 'Interest', NEW.creditCentavos, 'in');
            END;
        `);
    });
}
