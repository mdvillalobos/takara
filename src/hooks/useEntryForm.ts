import {useCallback, useRef, useState} from "react";
import {useSQLiteContext, type SQLiteDatabase} from "expo-sqlite";
import {accountTables, debtTables, entryFields, isDetailKind, type DetailKind, type FormKind} from "@/constance/entryData";
import {useDatabaseQuery} from "@/hooks/useDatabaseQuery";
import {AccountController} from "@/lib/accountController";
import {DebtController} from "@/lib/debtController";
import {TransactionController, type NewTransaction} from "@/lib/transactionController";
import {FormatUtil} from "@/utils/formatUtil";
import {EntryDraft, EntryFormProps, ExistingEntry} from "@/types/entryFormsTypes";
import {getBankGroup} from "@/constance/bankList";
import {estimateInterestCentavos} from "@/utils/interest";

const transactionDetailTables = [...debtTables, "accounts"];

export const useEntryRecord = (kind: FormKind | DetailKind, id: number) => {
    const read = useCallback(async (db: SQLiteDatabase): Promise<ExistingEntry | null> => {
        if (kind === "account" || kind === "moveMoney") {
            const account = await AccountController.getCurrentAccount(db, id);
            return account && {account};
        }
        if (kind === "payment") {
            const debt = await DebtController.getById(db, id);
            return debt && {debt};
        }
        const transaction = await TransactionController.getById(db, id);
        if (!transaction || (kind !== "transaction" && transaction.entryKind !== (kind === "paymentDetails" ? "payment" : kind))) return null;
        if (isDetailKind(kind) && transaction.debtId !== null) {
            const linkedDebt = await DebtController.getById(db, transaction.debtId);
            return {transaction, debt: linkedDebt ?? undefined};
        }
        return {transaction};
    }, [kind, id]);

    return useDatabaseQuery(read, kind === "payment" || isDetailKind(kind) ? transactionDetailTables : accountTables);
};

const pesoInputPattern = /^-?\d*(?:\.\d{0,2})?$/;

export const useDeleteEntry = ({onSavingChange, onClose}: Pick<EntryFormProps, "onSavingChange" | "onClose">) => {
    const db = useSQLiteContext();
    const busy = useRef(false);
    const [error, setError] = useState("");
    const remove = async ({account, transaction}: ExistingEntry) => {
        if (busy.current || (!account && !transaction)) return;
        busy.current = true;
        onSavingChange(true);
        setError("");
        try {
            if (account) {
                await AccountController.deleteAccount(db, account.id);
                onClose({pathname: "/accounts", params: {accountId: ""}});
            } else if (transaction) {
                await TransactionController.deleteTransaction(db, transaction.id, transaction.entryKind);
                onClose();
            }
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not delete this item. Please try again.");
            busy.current = false;
            onSavingChange(false);
        }
    };
    return {remove, error};
};

export const useEntryForm = ({kind, accounts, account, transaction, debt, from, onSavingChange, onClose}: EntryFormProps) => {
    const db = useSQLiteContext();
    const busy = useRef(false);
    // Apply an edit relative to the balance first shown, even if a transaction arrives while typing.

    const [initialBalance] = useState(account?.balanceCentavos ?? 0);
    const [draft, setDraft] = useState<EntryDraft>(() => {
        const amount = kind === "account" ? account?.balanceCentavos : transaction?.amountCentavos;
        return {
            amount: amount ?? Number.NaN,
            amountText: amount === undefined ? "" : FormatUtil.formatAmountInput(FormatUtil.formatCentavosInput(amount)),
            name: account?.accountName ?? transaction?.description ?? "",
            date: transaction?.date ?? FormatUtil.localDate(new Date()),
            accountType: account?.accountType ?? "online",
            interestRateText: account?.interestRatePpm == null ? "" : String(account.interestRatePpm / 10000),
            interestRatePeriod: account?.interestRatePeriod ?? "",
            interestCreditFrequency: account?.interestCreditFrequency ?? "",
            direction: "owed_to_me",
            category: transaction?.category ?? "food",
            bankId: account?.id ?? transaction?.accountId ?? accounts[0]?.id,
            cashAction: "deposit",
            openingAlreadyRecorded: false,
            counted: Boolean(transaction?.countsTowardAllowance),
            debtAction: debt && (!accounts.length || debt.paidCentavos >= debt.principalCentavos) ? "increase" : "payment",
        };
    });

    const destinations = kind === "moveMoney" && draft.cashAction === "transfer"
        ? accounts.filter(bank => bank.id !== draft.bankId) : [];
    const destination = destinations.find(bank => bank.id === draft.destinationAccountId) ?? destinations[0];

    const [message, setMessage] = useState("");
    const creditFrequency = draft.interestCreditFrequency || draft.interestRatePeriod;
    const rateText = draft.interestRateText.trim();
    const rate = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(rateText) ? Number(rateText) : NaN;
    const estimatedInterest = kind === "account" && draft.interestRatePeriod && creditFrequency
        ? estimateInterestCentavos(draft.amount, rate, draft.interestRatePeriod, creditFrequency) : null;
    const remaining = debt ? debt.principalCentavos - debt.paidCentavos : 0;
    const increasing = kind === "payment" && draft.debtAction === "increase";
    const updateDebtAction = (debtAction: EntryDraft["debtAction"]) => {
        setDraft(current => ({...current, debtAction}));
        setMessage("");
    };
    const accountNameOptions: {value: string; label: string}[] = (getBankGroup(draft.accountType)?.list ?? []).map(bank => ({value: bank.name, label: bank.name}));
    if (account?.accountType === draft.accountType && !accountNameOptions.some(option => option.value === account.accountName)) {
        accountNameOptions.push({value: account.accountName, label: account.accountName});
    }

    const updateAccountType = (accountType: EntryDraft["accountType"]) => {
        setDraft(current => current.accountType === accountType ? current : {...current, accountType, name: ""});
    };

    const updateField = <K extends Exclude<keyof EntryDraft, "amount" | "amountText">>(field: K, value: EntryDraft[K]) => {
        setDraft(current => ({...current, [field]: value}));
    };

    const updateAmount = (value: string) => {
        const raw = value.replaceAll(",", "");
        if (!pesoInputPattern.test(raw) || (kind !== "account" && raw.startsWith("-"))) return draft.amountText;
        const amountText = FormatUtil.formatAmountInput(raw);
        const amount = FormatUtil.parseCentavos(raw);
        setDraft(current => ({...current, amount, amountText}));
        return amountText;
    };

    const save = async () => {
        if (busy.current) return;
        const today = FormatUtil.localDate(new Date());
        const useToday = kind === "moveMoney" || (kind === "allowance" && !transaction);
        const date = useToday ? today : draft.date;
        const amount = draft.amount;
        const name = draft.name.trim();
        if (!Number.isSafeInteger(amount) || (kind !== "account" && amount <= 0)) {
            return setMessage("Enter a valid peso amount with up to two decimal places.");
        }
        if (kind === "account" && !accountNameOptions.some(option => option.value === draft.name)) {
            return setMessage("Choose an account name for the selected account type.");
        }
        if (entryFields[kind].name && !name) return setMessage("Enter " + entryFields[kind].name.toLowerCase() + ".");
        if (kind !== "account") {
            const bank = accounts.find(item => item.id === draft.bankId);
            if (!bank || !date || date > today || date < bank.openingDate) {
                if (useToday) return setMessage("Choose an account open today.");
                if (kind === "allowance") return setMessage("Choose an account that was open on the allowance date.");
                return setMessage("Choose a date between the account opening date and today.");
            }
        }
        if (debt && !increasing && amount > remaining) return setMessage("Payment exceeds the outstanding balance.");
        if (debt && (!draft.date || draft.date < debt.date || draft.date > today)) {
            return setMessage("Choose a date between the start of the debt and today.");
        }

        busy.current = true;
        onSavingChange(true);
        setMessage("");
        try {
            if (kind === "moveMoney") {
                const movement = {accountId: draft.bankId, amountCentavos: amount, date};
                if (draft.cashAction === "transfer") {
                    if (!destination) throw new Error("Choose a different destination account.");
                    if (date < destination.openingDate) throw new Error("Choose a destination account open today.");
                    await TransactionController.addTransaction(db, {...movement, entryKind: "transfer", destinationAccountId: destination.id});
                } else {
                    await TransactionController.addTransaction(db, {...movement, entryKind: draft.cashAction});
                }
                onClose({pathname: "/accounts", params: {accountId: draft.bankId}});
                return;
            }
            if (debt && kind === "payment") {
                await DebtController.updateDebt(db, debt.id, amount, draft.date, draft.bankId, draft.debtAction);
                onClose({pathname: "/insights", params: {filter: "debts", debtId: debt.id}});
                return;
            }
            if (kind === "account") {
                const interest = {
                    interestRatePeriod: draft.interestRatePeriod || null,
                    interestRatePpm: draft.interestRatePeriod ? Math.round(rate * 10000) : null,
                    interestCreditFrequency: draft.interestRatePeriod ? creditFrequency || null : null,
                };
                if (draft.interestRatePeriod && !Number.isFinite(rate)) {
                    throw new Error("Enter a non-negative interest rate for the selected period.");
                }
                let accountId: number;
                if (account) {
                    await AccountController.updateAccount(db, account.id, name, draft.accountType, amount - initialBalance, interest);
                    accountId = account.id;
                } else {
                    accountId = await AccountController.addAccount(db, {
                        accountName: name, accountType: draft.accountType, openingDate: today, openingBalanceCentavos: amount,
                        ...interest,
                    });
                }
                onClose({pathname: "/accounts", params: {accountId}});
                return;
            }

            if (kind === "debt") {
                const debtId = await DebtController.createDebt(db, {
                    openingAlreadyRecorded: draft.openingAlreadyRecorded,
                    counterpartyName: name, direction: draft.direction, date: draft.date, totalAmountCentavos: amount, accountId: draft.bankId,
                });
                onClose({pathname: "/insights", params: {filter: "debts", debtId}});
                return;
            }

            if (kind === "payment") throw new Error("Choose a debt to update.");
            const categories = {expense: draft.category, allowance: "allowance"} as const;
            const data: NewTransaction = {
                accountId: draft.bankId,
                entryKind: kind,
                date,
                amountCentavos: amount,
                description: name,
                category: categories[kind],
                countsTowardAllowance: kind === "expense" && draft.counted,
            };
            if (transaction) await TransactionController.updateTransaction(db, transaction.id, data);
            else await TransactionController.addTransaction(db, data);

            const source = from?.replace(/^\//, "");
            if (transaction || source === "history") return onClose();
            if (kind === "expense" && source !== "insights") return onClose("/history");
            const filters = {expense: "expenses", payment: "debts", allowance: "allowance"};
            onClose({pathname: "/insights", params: {filter: filters[kind]}});
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "Could not save this entry. Please try again.");
            busy.current = false;
            onSavingChange(false);
        }
    };

    return {draft, destinations, destination, updateField, updateAmount, accountNameOptions, updateAccountType, updateDebtAction, increasing, message, remaining, creditFrequency, estimatedInterest, save};
};
