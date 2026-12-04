import {addDatabaseChangeListener, SQLiteDatabase, useSQLiteContext} from "expo-sqlite";
import {createContext, useContext, useEffect, useState} from "react";


export const QueryFocusContext = createContext(true);

export const useDatabaseQuery = <T>(read: (db: SQLiteDatabase) => Promise<T>, tables: readonly string[], enabled = true) => {
    const db = useSQLiteContext();
    const focused = useContext(QueryFocusContext);

    const [ result, setResult ] = useState<{
        db: SQLiteDatabase;
        read: typeof read;
        data?: T;
        error: boolean
    }>()

    useEffect(() => {
        if (!enabled || !focused) return;
        let version = 0;

        const load = async () => {
            const current = ++version;

            try {
                const data = await read(db);

                if(current === version) {
                    setResult({ db, read, data, error: false });
                }
            } catch (cause) {
                if(current === version) {
                    console.error(cause);
                    setResult({ db, read, error: true });
                }
            }
        }

        const subscription = addDatabaseChangeListener(event => {
            if(tables.includes(event.tableName)) void load();
        });

        void load()

        return () => {
            version++;
            subscription.remove();
        };
    }, [db, read, tables, enabled, focused]);

    const current = result?.db === db && result.read === read
        ? result
        : undefined;

    return {
        data: current?.data,
        loading: !current,
        error: current?.error ?? false
    };
}