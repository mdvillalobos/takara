import {Skeleton} from "@/components/Skeleton";
import {Image} from "expo-image";
import {router, usePathname} from "expo-router";
import {Pressable, StyleSheet, Text, View} from "react-native";
import {takaraCharacters} from "@/constance/takaraCharacters";
import {colors, fonts, radius} from "@/styles/theme";
import {useAccounts} from "@/hooks/useAccounts";
import {labels, states} from "@/constance/emptyStateData";

type Props = {kind: keyof typeof states; page?: boolean; onAction?: () => void};

const EmptyState = ({kind, page = false, onAction}: Props) => {
    const state = states[kind];
    const from = usePathname();
    const needsAccount = ["quick", "expense", "allowance", "debt"].includes(state.action);
    const {accounts, loading, error} = useAccounts(needsAccount);
    const awaitingAccounts = needsAccount && (loading || error);
    const addAccountFirst = needsAccount && !awaitingAccounts && accounts.length === 0;
    const action = addAccountFirst ? "account" : state.action;
    const open = () => {
        if (action === "debts") router.push({pathname: "/insights", params: {filter: "debts"}});
        else router.push({pathname: "/entry", params: {kind: action, from}});
    };

    return (
        <View style={page ? styles.page : styles.card}>
            <Image
                accessible={false}
                source={takaraCharacters[state.art]}
                style={page ? styles.largeArt : styles.art}
                contentFit="contain"
            />

            <View style={page ? styles.centeredCopy : styles.copy}>
                <Text
                    accessibilityRole="header"
                    style={[styles.title, page && styles.pageTitle]}
                >
                    {state.title}
                </Text>

                <Text style={[styles.description, page && styles.pageDescription]}>
                    {addAccountFirst ? "Add an account first, then start recording your money." : state.description}
                </Text>

                {needsAccount && loading && <Skeleton width={98} height={20} />}
                {!awaitingAccounts && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={labels[action]} onPress={onAction ?? open}
                        style={({pressed}) => [styles.action, page && styles.pageAction, pressed && styles.pressed]}
                    >
                        <Image
                            accessible={false}
                            source={action === "debts" ? require("@/assets/images/icons/arrow-right.svg") : require("@/assets/images/icons/add.svg")}
                            style={styles.actionIcon}
                            tintColor={page ? colors.onPrimary : colors.onGreen}
                        />

                        <Text style={[styles.actionText, page && styles.pageActionText]}>{labels[action]}</Text>
                    </Pressable>
                )}
            </View>
        </View>
    );
};

export default EmptyState

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 14,
        paddingVertical: 20,
        paddingHorizontal: 16,
        borderRadius: radius.xl,
        backgroundColor: colors.surfaceElevated,
        boxShadow: `0 3px 0 ${colors.shadow}`
    },
    page: {
        alignItems: "center",
        paddingVertical: 38,
        paddingHorizontal: 20,
        gap: 18
    },
    art: {
        width: 42,
        height: 48
    },
    largeArt: {
        width: 72,
        height: 76
    },
    copy: {
        flex: 1
    },
    centeredCopy: {
        maxWidth: 250,
        alignItems: "center"
    },
    title: {
        color: colors.text,
        fontFamily: fonts.black,
        fontSize: 14,
        lineHeight: 19
    },
    pageTitle: {
        fontSize: 18,
        lineHeight: 24,
        textAlign: "center"
    },
    description: {
        color: colors.textSecondary,
        fontFamily: fonts.medium,
        fontSize: 11,
        lineHeight: 18,
        marginTop: 6
    },
    pageDescription: {
        fontSize: 12,
        textAlign: "center"
    },
    action: {
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minHeight: 44,
        marginTop: 8
    },
    pageAction: {
        alignSelf: "center",
        marginTop: 20,
        paddingHorizontal: 18,
        borderRadius: radius.md,
        backgroundColor: colors.accentGreen,
        boxShadow: `0 3px 0 ${colors.primaryDark}`
    },
    actionIcon: {
        width: 14,
        height: 14
    },
    actionText: {
        color: colors.onGreen,
        fontFamily: fonts.extraBold,
        fontSize: 11
    },
    pageActionText: {
        color: colors.onPrimary
    },
    pressed: {
        opacity: 0.82
    },
});
