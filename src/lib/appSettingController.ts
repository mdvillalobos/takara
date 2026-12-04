import {SQLiteDatabase} from "expo-sqlite";
import {AppSetting} from "@/types/appSettingTypes";

export class AppSettingController {
    static async getAppSetting(db: SQLiteDatabase) {
        return db.getFirstAsync<AppSetting>("SELECT * FROM app_settings WHERE id = 1")
    }

    static async saveDisplayName(db: SQLiteDatabase, displayName: string) {
        const name = displayName.trim()

        if (!name) throw new Error('Please enter a name.');

        return db.runAsync(
            `INSERT INTO app_settings (id, displayName)
            VALUES (1, ?)
            ON CONFLICT(id) DO UPDATE SET
                displayName = excluded.displayName,
                updatedAt = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
            name
        )
    }
}