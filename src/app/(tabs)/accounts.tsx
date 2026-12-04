import {Skeleton, SkeletonRows} from "@/components/Skeleton";
import HistoryButton from "@/components/HistoryButton";
import {colors, fonts, fontSize, radius} from "@/styles/theme";
import {View, Text, ScrollView, Pressable, StyleSheet} from "react-native";
import {Image} from "expo-image";
import {usePageLayout} from "@/hooks/usePageLayout";
import {router, useLocalSearchParams} from "expo-router";
import EmptyState from "@/components/EmptyState";
import {getBankGroup} from "@/constance/bankList";
import {takaraCharacters} from "@/constance/takaraCharacters";
import {useAccounts, useAccountSnapshot} from "@/hooks/useAccounts";

import {globalStyles} from "@/styles/global";
import {FormatUtil} from "@/utils/formatUtil";

import Amount from "@/components/Amount";

const monthFormat = new Intl.DateTimeFormat("en-PH", {month: "long", year: "numeric", timeZone: "UTC"});


const AccountsScreen = () => {
    const {isTablet, contentInsets} = usePageLayout();
    const {accounts, loading, error} = useAccounts();
    const {accountId} = useLocalSearchParams<{accountId?: string}>();
    const selectedAccount = accounts.find(account => account.id === Number(accountId)) ?? accounts[0];
    const {snapshot, loading: snapshotLoading, error: snapshotError} = useAccountSnapshot(selectedAccount?.id);
    const netChange = snapshot ? snapshot.moneyInCentavos - snapshot.moneyOutCentavos : 0;
    const netColor = netChange > 0 ? colors.onGreen : netChange < 0 ? colors.accentRed : colors.textSecondary;
    const accountCount = `${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}`;

    return (
        <ScrollView
            style={globalStyles.main}
            contentContainerStyle={[globalStyles.scrollContent, contentInsets]}
            showsVerticalScrollIndicator={false}
        >
            <View style={globalStyles.mainHeader}>
                <Text accessibilityRole="header" style={globalStyles.headerTitle}>Accounts</Text>
                <HistoryButton/>
            </View>

            {selectedAccount ? (
                <View style={globalStyles.mainContent}>
                    <View style={globalStyles.section}>
                        <View style={styles.row}>
                            <Text style={globalStyles.sectionTitle}>Your account</Text>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Choose account, ${accountCount}`}
                                onPress={() => router.push({pathname: "/entry", params: {kind: "switch", id: selectedAccount.id}})}
                                style={({pressed}) => [styles.switcher, pressed && styles.pressed]}
                            >
                                <Text style={styles.meta}>{accountCount}</Text>
                                <Image source={require("@/assets/images/icons/chevron-down.svg")} style={styles.chevron} tintColor={colors.textSecondary}/>
                            </Pressable>
                        </View>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Edit ${selectedAccount.accountName} account`}
                            accessibilityHint={snapshot ? `Available balance ₱${FormatUtil.formatAmount(snapshot.remainingBalanceCentavos / 100)}` : undefined}
                            onPress={() => router.push({pathname: "/entry", params: {kind: "account", id: selectedAccount.id}})}
                            style={({pressed}) => [styles.cardShadow, pressed && styles.pressedAction]}
                        >
                            <View style={styles.accountCard}>
                                <View pointerEvents="none" style={styles.outerArc}/>
                                <View pointerEvents="none" style={styles.innerArc}/>
                                <View style={styles.row}>
                                    <View style={styles.accountTitle}>
                                        <Text style={styles.accountName}>{selectedAccount.accountName}</Text>
                                        <Image source={require("@/assets/images/icons/pencil.svg")} style={styles.smallIcon}
                                            tintColor={colors.textSecondary} accessible={false}/>
                                    </View>
                                    <Text style={styles.accountType}>{getBankGroup(selectedAccount.accountType)?.name}</Text>
                                </View>
                                <View style={styles.row}>
                                    <View style={styles.column}>
                                        <Text style={styles.meta}>Available balance</Text>
                                        {snapshotLoading ? <Skeleton width={150} height={38} /> : <Amount centavos={snapshot?.remainingBalanceCentavos} style={styles.balanceAmount}/>}
                                    </View>
                                    <Image source={takaraCharacters[selectedAccount.accountType]} contentFit="contain" style={styles.mascot}/>
                                </View>
                            </View>
                        </Pressable>

                        <View style={styles.actions}>
                            <Pressable
                                accessibilityRole="button"
                                style={({pressed}) => [styles.action, pressed && styles.pressedAction]}
                                onPress={() => router.push({pathname: "/entry", params: {kind: "moveMoney", id: selectedAccount.id}})}
                            >
                                <Image source={require("@/assets/images/icons/move.svg")} style={styles.smallIcon} tintColor={colors.textSecondary}/>
                                <Text style={styles.actionLabel}>Move money</Text>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                style={({pressed}) => [styles.action, pressed && styles.pressedAction]}
                                onPress={() => router.push({pathname: "/history", params: {accountId: selectedAccount.id, filter: "all"}})}
                            >
                                <Image source={require("@/assets/images/icons/recent.svg")} style={styles.smallIcon} tintColor={colors.textSecondary}/>
                                <Text style={styles.actionLabel}>History</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            ) : loading ? (
                <View style={globalStyles.section}>
                    <Text style={globalStyles.sectionTitle}>Your account</Text>
                    <SkeletonRows count={1} label="Loading account details" />
                </View>
            ) : error ? <Text style={styles.meta}>Could not load accounts.</Text> : <EmptyState kind="accounts" page/>}
            {(loading || selectedAccount) && (
                <View style={globalStyles.section}>
                    <View style={styles.row}>
                        <Text style={globalStyles.sectionTitle}>Monthly activity</Text>
                        <Text style={styles.meta}>{snapshot ? monthFormat.format(new Date(snapshot.startDate)) : undefined}</Text>
                    </View>
                    {loading || snapshotLoading ? <SkeletonRows count={1} label="Loading monthly activity" /> : snapshot ? (
                        <View style={isTablet ? globalStyles.tabletRow : globalStyles.section}>
                            <View style={[styles.snapshotCard, isTablet && styles.tabletSnapshot]}>
                                <View style={styles.row}>
                                    <Text style={styles.netLabel}>Net change</Text>
                                    <Text style={styles.meta}>{snapshot.totalTransactions} {snapshot.totalTransactions === 1 ? "entry" : "entries"} this month</Text>
                                </View>
                                <View style={styles.row}>
                                    <Amount signed centavos={netChange} style={[styles.netAmount, {color: netColor}]}/>
                                    <Image
                                        source={require("@/assets/images/icons/arrow-right.svg")}
                                        style={[styles.netArrow, {transform: [{rotate: netChange > 0 ? "-45deg" : netChange < 0 ? "45deg" : "0deg"}]}]}
                                        tintColor={netColor}
                                    />
                                </View>
                                <View style={styles.flows}>
                                    <View style={styles.column}>
                                        <View style={styles.flowLabel}>
                                            <Image source={require("@/assets/images/icons/incoming.svg")} style={styles.smallIcon} tintColor={colors.onGreen}/>
                                            <Text style={styles.meta}>Money in</Text>
                                        </View>
                                        <Amount centavos={snapshot.moneyInCentavos} style={[styles.flowAmount, {color: colors.onGreen}]}/>
                                    </View>
                                    <View style={styles.column}>
                                        <View style={styles.flowLabel}>
                                            <Image source={require("@/assets/images/icons/outgoing.svg")} style={styles.smallIcon} tintColor={colors.accentRed}/>
                                            <Text style={styles.meta}>Money out</Text>
                                        </View>
                                        <Amount centavos={snapshot.moneyOutCentavos} style={[styles.flowAmount, {color: colors.accentRed}]}/>
                                    </View>
                                </View>
                            </View>
                            <View style={[styles.details, isTablet && styles.tabletDetails]}>
                                <View style={styles.column}>
                                    <Text style={styles.meta}>Opening balance</Text>
                                    <Amount centavos={snapshot.openingBalanceCentavos} style={styles.detailValue}/>
                                </View>
                                <View style={styles.column}>
                                    <Text style={styles.meta}>Last entry</Text>
                                    <Text style={styles.detailValue}>{snapshot.lastEntry ? FormatUtil.formatDate(snapshot.lastEntry) : "No entries yet"}</Text>
                                </View>
                            </View>
                        </View>
                    ) : <Text style={styles.meta}>{snapshotError ? "Could not load monthly activity." : "Monthly activity unavailable."}</Text>}
                </View>
            )}
        </ScrollView>
    );
};

export default AccountsScreen;

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
    },
    column: {
        flex: 1,
        minWidth: 0,
        gap: 6,
    },
    meta: {
        fontFamily: fonts.bold,
        fontSize: fontSize.xs,
        color: colors.textSecondary,
    },
    switcher: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        minHeight: 36,
        paddingHorizontal: 10,
        borderRadius: radius.sm,
        backgroundColor: colors.surfaceRaised,
        boxShadow: `0 2px 0 ${colors.shadowRaised}`,
    },
    chevron: {
        width: 12,
        height: 12,
    },
    disabled: {
        opacity: 0.55,
    },
    pressed: {
        opacity: 0.8,
    },
    cardShadow: {
        backgroundColor: colors.surfaceElevated,
        borderRadius: radius.xxl,
        boxShadow: `0 5px 0 ${colors.shadow}`,
    },
    accountCard: {
        minHeight: 172,
        gap: 24,
        padding: 18,
        paddingBottom: 22,
        overflow: "hidden",
        borderRadius: radius.xxl,
        backgroundColor: colors.surfaceElevated,
        backgroundImage: `linear-gradient(140deg, ${colors.accountGradientStart}, ${colors.surfaceElevated} 85%)`,
    },
    outerArc: {
        position: "absolute",
        width: 360,
        height: 360,
        right: -186,
        bottom: -205,
        borderRadius: radius.full,
        backgroundColor: colors.accountArcBlue,
    },
    innerArc: {
        position: "absolute",
        width: 216,
        height: 216,
        right: -114,
        bottom: -133,
        borderRadius: radius.full,
        backgroundColor: colors.accountArcGreen,
    },
    accountTitle: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    accountName: {
        flexShrink: 1,
        fontFamily: fonts.black,
        fontSize: fontSize.lg,
        color: colors.text,
    },
    accountType: {
        overflow: "hidden",
        paddingVertical: 5,
        paddingHorizontal: 8,
        borderRadius: radius.xs,
        backgroundColor: colors.accountBadge,
        color: colors.textSubtle,
        fontFamily: fonts.black,
        fontSize: fontSize.xs,
        textTransform: "uppercase",
    },
    mascot: {
        width: 60,
        height: 64,
        transform: [{rotate: "-7deg"}],
    },
    peso: {
        fontFamily: fonts.black,
    },
    balanceAmount: {
        fontFamily: fonts.display,
        fontSize: fontSize.display,
        color: colors.text,
    },
    actions: {
        flexDirection: "row",
        gap: 10,
        paddingBottom: 5,
    },
    action: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        minHeight: 44,
        padding: 10,
        borderRadius: radius.md,
        backgroundColor: colors.surfaceRaised,
        boxShadow: `0 5px 0 ${colors.shadow}`,
    },
    pressedAction: {
        transform: [{translateY: 3}],
        boxShadow: `0 2px 0 ${colors.shadow}`,
    },
    smallIcon: {
        width: 15,
        height: 15,
    },
    actionLabel: {
        fontFamily: fonts.extraBold,
        fontSize: fontSize.sm,
        color: colors.text,
    },
    snapshotCard: {
        gap: 10,
        paddingVertical: 18,
        paddingHorizontal: 16,
        borderRadius: radius.xl,
        backgroundColor: colors.surfaceElevated,
        boxShadow: `0 3px 0 ${colors.shadow}`,
    },
    netLabel: {
        fontFamily: fonts.extraBold,
        fontSize: fontSize.sm,
        color: colors.textSecondary,
    },
    netAmount: {
        flex: 1,
        fontFamily: fonts.display,
        fontSize: 32,
    },
    netArrow: {
        width: 22,
        height: 22,
    },
    flows: {
        flexDirection: "row",
        gap: 18,
        marginTop: 12,
    },
    flowLabel: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    flowAmount: {
        fontFamily: fonts.display,
        fontSize: 23,
    },
    tabletSnapshot: {flex: 1.4, minWidth: 0},
    tabletDetails: {flex: 1, minWidth: 0, flexDirection: "column", gap: 24, marginTop: 16},
    details: {
        flexDirection: "row",
        gap: 16,
        marginTop: 9,
        marginHorizontal: 2,
    },
    detailValue: {
        fontFamily: fonts.extraBold,
        fontSize: fontSize.md,
        color: colors.text,
    },
});
