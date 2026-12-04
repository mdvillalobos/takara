import {takaraCharacters} from "@/constance/takaraCharacters";

export const entryTitles = {
    transaction: "Transaction details",
    quick: "Add entry",
    bill: "Add bill",
    billPayment: "Log bill payment",
    billManage: "Manage bills",
    billMonth: "Choose month",
    moveMoney: "Move money",
    deposit: "Deposit details",
    withdrawal: "Withdrawal details",
    interest: "Interest details",
    transfer: "Transfer details",
    switch: "Switch account",
    account: "Add account",
    expense: "Log expense",
    allowance: "Log allowance",
    debt: "Add debt",
    payment: "Update debt",
    paymentDetails: "Payment details",
    debtIncrease: "Debt increase",
    debtOpening: "Debt opening",
};

export type EntryKind = keyof typeof entryTitles;
const detailKinds = ["transaction", "paymentDetails", "debtIncrease", "debtOpening", "deposit", "withdrawal", "interest", "transfer"] as const;
export type DetailKind = typeof detailKinds[number];
export const isDetailKind = (kind: EntryKind): kind is DetailKind => detailKinds.some(detail => detail === kind);
export type BillEditorKind = "bill" | "billPayment" | "billManage" | "billMonth";
export type FormKind = Exclude<EntryKind, "quick" | "switch" | DetailKind | BillEditorKind>;

export const cashActions = [
    {value: "deposit", label: "Deposit"},
    {value: "withdrawal", label: "Withdraw"},
    {value: "transfer", label: "Transfer"},
] as const;

export const debtActions = [
    {value: "payment", label: "Payment"},
    {value: "increase", label: "Add amount"},
] as const;

export const entryShortcuts = [
    {kind: "expense", icon: takaraCharacters.bills},
    {kind: "allowance", icon: takaraCharacters.allowance},
    {kind: "account", icon: require("@/assets/images/characters/balance.webp")},
    {kind: "debt", icon: takaraCharacters.debt},
    {kind: "bill", icon: takaraCharacters.bills},
] as const;

export const entryFields = {
    moveMoney: {amount: "Amount", name: "", placeholder: ""},
    account: {amount: "Opening balance", name: "Account name", placeholder: "e.g. My savings account"},
    expense: {amount: "Expense amount", name: "Description", placeholder: "e.g. Lunch"},
    allowance: {amount: "Allowance received", name: "Source", placeholder: "e.g. Weekly allowance"},
    debt: {amount: "Outstanding amount", name: "Person or description", placeholder: "e.g. Phone installment"},
    payment: {amount: "Payment amount", name: "", placeholder: ""},
};

export const directionOptions = [
    {value: "owed_to_me", label: "Owed to me"},
    {value: "i_owe", label: "I owe"},
] as const;

export const expenseCategories = [
    {value: "food", label: "Food & drink"},
    {value: "transportation", label: "Transport"},
    {value: "bills", label: "Bills"},
    {value: "shopping", label: "Shopping"},
    {value: "other", label: "Other"},
] as const;


export const accountTables = ["accounts", "transactions"];
export const debtTables = ["debts", "transactions"];
