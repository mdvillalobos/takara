import {StyleSheet} from "react-native";
import {colors, fonts, fontSize} from "@/styles/theme";

export const globalStyles = StyleSheet.create({
    scrollContent: {
        paddingHorizontal: 20,
        gap: 26
    },
    tabletRow: {flexDirection: "row", alignItems: "flex-start", gap: 24},
    tabletColumn: {flex: 1, minWidth: 0},
    main: {
        // paddingVertical: 16,
        // paddingHorizontal: 19,
        flex: 1,
    },
    mainHeader: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    headerTitle: {
        flex: 1,
        fontFamily: fonts.display,
        fontSize: fontSize.display,
        color: colors.text,
    },
    mainContent: {
        gap: 24
    },
    container: {
        flex: 1,
        paddingHorizontal: 15,
        paddingVertical: 15,
        width: "100%",
        boxShadow: `0 5px 0 ${colors.shadow}`,
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    section: {
        gap: 12,
    },

    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
    },
    sectionTitle: {
        fontFamily: fonts.black,
        fontSize: fontSize.md,
        color: colors.textSecondary
    },
    sectionMeta: {
        color: colors.textSecondary,
        fontSize: fontSize.sm,
        fontFamily: fonts.bold
    }
});
