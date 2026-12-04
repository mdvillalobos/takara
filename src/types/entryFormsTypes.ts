import type {Account, AccountType, Period} from "@/types/accountTypes";
import type {CashAction, Transaction} from "@/types/transactionTypes";
import type {Debt} from "@/types/debtTypes";
import type {FormKind} from "@/constance/entryData";
import type {Href} from "expo-router";

export type ExistingEntry = {
    account?: Account;
    transaction?: Transaction;
    debt?: Debt;
};

export type EntryFormProps = ExistingEntry & {
    kind: FormKind;
    accounts: Account[];
    from?: string;
    saving: boolean;
    onSavingChange: (saving: boolean) => void;
    onClose: (destination?: Href) => void;
};

export type EntryDraft = {
    amount: number; // Integer centavos; NaN while the input has no valid amount.
    amountText: string;
    name: string;
    date: string;
    accountType: AccountType;
    interestRateText: string;
    interestRatePeriod: Period | "";
    interestCreditFrequency: Period | "";
    direction: Debt["direction"];
    category: NonNullable<Transaction["category"]>;
    bankId: number;
    counted: boolean;
    openingAlreadyRecorded: boolean;
    cashAction: CashAction;
    destinationAccountId?: number;
    debtAction: "payment" | "increase";
};
