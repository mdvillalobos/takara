import {Transaction} from "@/types/transactionTypes";

type TransactionSection = {
    date: string;
    data: Transaction[];
};

export const groupTransactions = (records: Transaction[]): TransactionSection[] => {
    const groups = new Map<string, Transaction[]>();

    for (const transaction of records) {
        const group = groups.get(transaction.date) ?? [];
        group.push(transaction);
        groups.set(transaction.date, group);
    }

    return [...groups.entries()]
        .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
        .map(([date, data]) => ({
            date: date,
            data,
        }));
};