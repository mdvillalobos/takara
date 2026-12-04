import {useCallback, useEffect, useState} from "react";
import {AppState} from "react-native";
import {useSQLiteContext, type SQLiteDatabase} from "expo-sqlite";
import {BillsController} from "@/lib/billsController";
import {useDatabaseQuery} from "@/hooks/useDatabaseQuery";
import {FormatUtil} from "@/utils/formatUtil";

export const billTables = ["bills", "billPeriods", "transactions"] as const;

export function useBillDate() {
    const [today, setToday] = useState(() => FormatUtil.localDate());
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const refresh = () => {
            clearTimeout(timer);
            setToday(FormatUtil.localDate());
            const midnight = new Date();
            midnight.setHours(24, 0, 0, 0);
            timer = setTimeout(refresh, Math.max(1, midnight.getTime() - Date.now()));
        };
        refresh();
        const subscription = AppState.addEventListener("change", state => {
            if (state === "active") refresh();
        });
        return () => {
            clearTimeout(timer);
            subscription.remove();
        };
    }, []);
    return today;
}

export function useBillSchedule() {
    const db = useSQLiteContext();
    const month = useBillDate().slice(0, 7);
    useEffect(() => {
        void BillsController.ensurePeriods(db, month).catch(error => console.error("Could not schedule bills", error));
    }, [db, month]);
}

export function useBills(month: string) {
    const read = useCallback(
        async (db: SQLiteDatabase) => {
            await BillsController.ensurePeriods(db, month);
            const plans = await BillsController.getPlans(db);
            const periods = await BillsController.getPeriods(db, month);
            const upcomingNextMonth = await BillsController.countUpcomingNextMonth(db, month);
            return {plans, periods, upcomingNextMonth};
        },
        [month],
    );
    return useDatabaseQuery(read, billTables);
}
