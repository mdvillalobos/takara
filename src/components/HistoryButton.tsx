import {Image} from "expo-image";
import {router} from "expo-router";
import {Pressable, StyleSheet} from "react-native";
import {colors, radius} from "@/styles/theme";

export default function HistoryButton() {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="View history"
            style={styles.button}
            onPress={() => router.push({pathname: "/history", params: {filter: "all", accountId: ""}})}
        >
            <Image
                source={require("@/assets/images/icons/history.svg")}
                tintColor={colors.textSoft}
                style={styles.icon}
            />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        width: 44,
        height: 44,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surfaceRaised,
        boxShadow: `0 4px 0 ${colors.shadow}`,
    },
    icon: {width: 19, height: 19},
});
