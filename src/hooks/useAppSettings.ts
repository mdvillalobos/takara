import {useSQLiteContext} from "expo-sqlite";
import {useDatabaseQuery} from "@/hooks/useDatabaseQuery";
import {AppSettingController} from "@/lib/appSettingController";

const tables = ['app_settings'] as const;

export const useAppSettings = () => {
    const db = useSQLiteContext();

    const { data, loading, error } = useDatabaseQuery(AppSettingController.getAppSetting, tables);

    const saveDisplayName = (displayName: string) => {
        return AppSettingController.saveDisplayName(db, displayName);
    }

    return {
        appSettingsData: data ?? null,
        loading,
        error,
        saveDisplayName
    }
}