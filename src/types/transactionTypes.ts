import type {AccountType} from "./accountTypes";

export type TransactionType =   | 'expense' | 'account_movement' | 'debt';
export type TransactionAction = 'transfer' | 'withdrawal' | 'deposit' | 'interest_credit' | 'increase' | 'payment';
export type CategoryType = 'food' | 'bills' | 'debt' | 'allowance' | 'shopping' | 'transportation' | 'other' | 'interest'

export type Transaction = {
    id: number;
    accountId: number;
    debtId: number | null;
    billPeriodId: number | null;
    transactionType: TransactionType;
    transactionAction: TransactionAction | null;
    transferId: string | null;
    category: CategoryType | null;
    flow: 'in' | 'out';
    description: string | null;
    entryKind: "expense" | "allowance" | "debtOpening" | "debtIncrease" | "payment" | "interest" | CashAction;
    accountName: string;
    accountType: AccountType;
    date: string;
    countsTowardAllowance: number;
    amountCentavos: number;
    balanceDeltaCentavos: number;
    occurredAt: string;
    createdAt: string;
    updatedAt: string;
};

export type CashAction = "deposit" | "withdrawal" | "transfer";
