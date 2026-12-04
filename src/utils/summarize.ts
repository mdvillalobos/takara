import type {Transaction, CategoryType} from "@/types/transactionTypes";
import {categoriesColor} from "@/constance/categoryList";

export const summarizeSpending = (transactions: Transaction[]) => {

    const accounts = new Map<number, {
        id: number; accountName: string; accountType: Transaction["accountType"]; expenseCount: number; amountCentavos: number;
    }>();
    const amounts = new Map<CategoryType, number>();
    let totalCentavos = 0;

    for (const row of transactions) {
        if (row.entryKind !== "expense") continue;
        totalCentavos += row.amountCentavos;
        const category = row.category ?? "other";
        amounts.set(category, (amounts.get(category) ?? 0) + row.amountCentavos);
        const account = accounts.get(row.accountId) ?? {
            id: row.accountId, accountName: row.accountName, accountType: row.accountType, expenseCount: 0, amountCentavos: 0,
        };
        account.expenseCount++;
        account.amountCentavos += row.amountCentavos;
        accounts.set(account.id, account);
    }

    const accountSpending = [...accounts.values()]
        .sort((a, b) => b.amountCentavos - a.amountCentavos)
        .map(account => ({...account, percentage: Math.round(100 * account.amountCentavos / totalCentavos)}));

    const expenseCategories = [...amounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([category, amountCentavos]) => ({
            category, ...categoriesColor[category],
            amountCentavos,
            percent: Math.round(100 * amountCentavos / totalCentavos),
        }));
    return {totalCentavos, accountSpending, expenseCategories};
};
