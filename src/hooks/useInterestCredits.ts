import {useEffect} from "react";
import {AppState} from "react-native";
import {addDatabaseChangeListener, useSQLiteContext} from "expo-sqlite";
import {postDueInterest} from "@/lib/interestController";

export const useInterestCredits = () => {
    const db = useSQLiteContext();
    useEffect(() => {
        let active = true;
        let running = false;
        let pending = false;
        let timer: ReturnType<typeof setTimeout>;

        const refresh = async () => {
            pending = true;
            if (running) return;
            running = true;
            try {
                while (active && pending) {
                    pending = false;
                    await postDueInterest(db);
                }
            } catch (cause) {
                console.error("Could not post due account interest.", cause);
            } finally {
                running = false;
            }
        };

        const schedule = () => {
            clearTimeout(timer);
            void refresh();
            const midnight = new Date();
            midnight.setHours(24, 0, 0, 0);
            timer = setTimeout(schedule, Math.max(1, midnight.getTime() - Date.now()));
        };
        const app = AppState.addEventListener("change", state => {
            if (state === "active") schedule();
        });
        const changes = addDatabaseChangeListener(event => {
            if (event.tableName === "accounts") void refresh();
        });
        schedule();
        return () => {
            active = false;
            clearTimeout(timer);
            app.remove();
            changes.remove();
        };
    }, [db]);
};
