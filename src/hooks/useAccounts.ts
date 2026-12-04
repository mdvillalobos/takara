import {useCallback} from "react";
import type {SQLiteDatabase} from "expo-sqlite";
import {AccountController} from "@/lib/accountController";
import {useDatabaseQuery} from "@/hooks/useDatabaseQuery";

const balanceTables = ["accounts", "transactions"];

export const useAccounts = (enabled = true) => {
    const {data, loading, error} = useDatabaseQuery(AccountController.getAccountList, balanceTables, enabled);
    return {accounts: data ?? [], loading, error};
};

export const useTotalBalance = () => useDatabaseQuery(AccountController.getTotalBalances, balanceTables);

export const useAccountSnapshot = (accountId: number | undefined) => {
    const today = new Date();
    const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
    const read = useCallback(async (db: SQLiteDatabase) => {
        if (accountId === undefined) return null;
        return AccountController.getAccountSnapshot(db, accountId, month);
    }, [accountId, month]);
    const {data, loading, error} = useDatabaseQuery(read, balanceTables, accountId !== undefined);
    const snapshot = data && data.accountId === accountId && data.startDate === month + "-01" ? data : null;
    return {snapshot, loading, error};
};
