import {useSQLiteContext} from "expo-sqlite";
import {DebtController, type NewDebt} from "@/lib/debtController";
import {useDatabaseQuery} from "@/hooks/useDatabaseQuery";

const tables = ["debts", "transactions"];

export const useDebt = (enabled = true) => {
    const db = useSQLiteContext();
    const {data, loading, error} = useDatabaseQuery(DebtController.getDebtList, tables, enabled);
    const debts = data ?? [];
    const balances = {i_owe: 0, owed_to_me: 0};
    const counts = {i_owe: 0, owed_to_me: 0};
    for (const debt of debts) {
        const remaining = Math.max(0, debt.principalCentavos - debt.paidCentavos);
        balances[debt.direction] += remaining;
        if (remaining > 0) counts[debt.direction]++;
    }
    const addDebt = (debt: NewDebt) => DebtController.createDebt(db, debt);
    return {debts, balances, counts, loading, error, addDebt};
};
