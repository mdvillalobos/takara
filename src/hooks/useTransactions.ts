import {useCallback} from "react";
import {useSQLiteContext, type SQLiteDatabase} from "expo-sqlite";
import {TransactionController, type NewTransaction} from "@/lib/transactionController";
import {useDatabaseQuery} from "@/hooks/useDatabaseQuery";

const tables = ["transactions", "accounts"];

export const useTransactions = (month?: string, limit?: number, enabled = true) => {
    const db = useSQLiteContext();

    const read = useCallback((connection: SQLiteDatabase) => TransactionController.getTransactionList(connection, month, limit), [month, limit]);

    const {data, loading, error} = useDatabaseQuery(read, tables, enabled);

    const addTransaction = (entry: NewTransaction) => TransactionController.addTransaction(db, entry);

    return {transactions: data ?? [], loading, error, addTransaction};
};
