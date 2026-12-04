import type {ConfigContext} from "expo/config";
import {colors} from "./src/styles/theme.ts";

export default ({config}: ConfigContext) => ({
    ...config,
    backgroundColor: colors.background,
    android: {
        ...config.android,
        adaptiveIcon: {...config.android?.adaptiveIcon, backgroundColor: colors.background},
    },
    plugins: [
        ...(config.plugins ?? []),
        ["expo-splash-screen", {backgroundColor: colors.background}],
    ],
});
