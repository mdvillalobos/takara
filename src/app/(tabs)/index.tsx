import {Skeleton, SkeletonRows} from "@/components/Skeleton";
import HistoryButton from "@/components/HistoryButton";
import {colors, fonts, fontSize, radius} from "@/styles/theme";
import {View, Text, ScrollView, StyleSheet} from "react-native";
import {globalStyles} from "@/styles/global";
import {useTransactions} from "@/hooks/useTransactions";
import {useDebt} from "@/hooks/useDebt";
import {useAppSettings} from "@/hooks/useAppSettings";
import {useTotalBalance} from "@/hooks/useAccounts";
import TransactionCard from "@/components/TransactionCard";
import EmptyState from "@/components/EmptyState";
import {Image} from "expo-image";
import {router} from "expo-router";
import {FormatUtil} from "@/utils/formatUtil";
import {usePageLayout} from "@/hooks/usePageLayout";
import {useLaunchLogo} from "@/hooks/useLaunchLogo";


const HomeScreen = () => {
    const {isTablet, contentInsets} = usePageLayout();
    const launchLogo = useLaunchLogo();
    const {appSettingsData, loading: profileLoading, error: profileError} = useAppSettings();
    const {transactions, loading, error} = useTransactions(undefined, 5);
    const {balances, loading: loadingDebts, error: debtError} = useDebt();
    const totalBalance = useTotalBalance();
    const initialBalanceCentavos = totalBalance.data && !totalBalance.error && !loadingDebts && !debtError
        ? totalBalance.data.totalCentavos + balances.owed_to_me
        : undefined;

    return (
        <ScrollView
            style={globalStyles.main}
            contentContainerStyle={[globalStyles.scrollContent, contentInsets]}
            showsVerticalScrollIndicator={false}
        >
            <View style={globalStyles.mainHeader}>
                <View style={styles.left}>
                    <View ref={launchLogo} collapsable={false} style={styles.logo} testID="home-logo">
                        <Image
                            source={require('../../../assets/images/icons/takara.svg')}
                            style={[styles.logo, launchLogo && styles.hiddenLogo]}
                            contentFit="contain"
                        />
                    </View>

                    <View style={styles.greetingWrap}>
                        <Text style={styles.greeting}>Welcome back</Text>
                        {profileLoading ? <Skeleton width={90} height={18} /> : (
                            <Text style={styles.username}>{appSettingsData?.displayName ?? (profileError ? "Profile unavailable" : "")}</Text>
                        )}
                    </View>
                </View>
                <HistoryButton/>
            </View>

            <View style={globalStyles.mainContent}>
                <View style={[styles.totalBalanceWrap, isTablet && styles.tabletBalance]}>
                    <View style={isTablet && styles.totalColumn}>
                        <View style={styles.balanceHeading}>
                            <Image
                                source={require('../../../assets/images/characters/balance.webp')}
                                style={styles.totalBalanceIcon}
                                contentFit="contain"
                            />
                            <Text style={styles.totalBalanceLabel}>Total balance</Text>
                        </View>

                        {totalBalance.loading ? <Skeleton width={160} height={42} /> : (
                            <Text style={styles.totalBalanceAmount} adjustsFontSizeToFit numberOfLines={1}>
                                <Text style={styles.currency}>₱</Text>
                                {totalBalance.data === undefined || totalBalance.error ? "—" : FormatUtil.formatAmount(totalBalance.data.totalCentavos / 100)}
                            </Text>
                        )}
                    </View>
                    <View style={isTablet && globalStyles.tabletColumn}>
                        <View style={styles.balanceRow}>
                            <View style={styles.balanceDetails}>
                                <Image
                                    source={require('../../../assets/images/characters/debt.webp')}
                                    style={styles.icon}
                                    contentFit="contain"
                                />
                                <Text style={styles.balanceLabel}>Owed to you</Text>
                            </View>
                            {loadingDebts ? <Skeleton width={80} height={21} /> : (
                                <Text style={[styles.balanceAmount, styles.receivableAmount]} adjustsFontSizeToFit numberOfLines={1}>
                                    <Text style={styles.currency}>₱</Text>
                                    {loadingDebts || debtError ? "—" : FormatUtil.formatAmount(balances.owed_to_me / 100)}
                                </Text>
                            )}
                        </View>

                        <View style={styles.balanceRow}>
                            <View style={styles.balanceDetails}>
                                <Image
                                    source={require('../../../assets/images/characters/balance.webp')}
                                    style={styles.icon}
                                    contentFit="contain"
                                />
                                <Text style={styles.balanceLabel}>Initial balance</Text>
                            </View>
                            {totalBalance.loading || loadingDebts ? <Skeleton width={80} height={21} /> : (
                                <Text style={styles.balanceAmount} adjustsFontSizeToFit numberOfLines={1}>
                                    <Text style={styles.currency}>₱</Text>
                                    {initialBalanceCentavos === undefined ? "—" : FormatUtil.formatAmount(initialBalanceCentavos / 100)}
                                </Text>
                            )}
                        </View>
                    </View>
                </View>

                <View style={globalStyles.section}>
                    <View style={globalStyles.sectionHeader}>
                        <Text style={globalStyles.sectionTitle}>RECENT TRANSACTIONS</Text>

                        <Text accessibilityRole="link" onPress={() => router.push({pathname: "/history", params: {filter: "all", accountId: ""}})} style={styles.seeAll}>See all</Text>
                    </View>
                    <View style={styles.transactionsWrap}>
                        {loading && <SkeletonRows label="Loading recent transactions" />}
                        {error && <Text style={styles.balanceLabel}>Could not load transactions.</Text>}

                        {!error && !loading && !transactions.length && <EmptyState kind="recent"/>}

                        {transactions.map((transaction) => (
                            <TransactionCard
                                key={transaction.id}
                                transactionData={transaction}
                            />
                        ))}
                    </View>
                </View>
            </View>
        </ScrollView>
    )
}

export default HomeScreen;

const styles = StyleSheet.create({
    hiddenLogo: {
        opacity: 0,
    },
    left: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    logo: {
        width: 30,
        height: 30,
    },
    greetingWrap: {
        flex: 1,
        flexDirection: "column",
        gap: 4,
    },
    greeting: {
        color: colors.textSecondary,
        fontSize: fontSize.md,
        fontFamily: fonts.medium
    },
    username: {
        fontFamily: fonts.display,
        fontSize: fontSize.displaySm,
        color: colors.text
    },
    tabletBalance: {flexDirection: "row", alignItems: "center", gap: 28, paddingTop: 24, paddingBottom: 24, paddingHorizontal: 24},
    totalColumn: {flex: 1.15, minWidth: 0},
    totalBalanceWrap: {
        paddingTop: 18,
        paddingBottom: 12,
        paddingHorizontal: 18,
        boxShadow: `0 5px 0 ${colors.shadow}`,
        backgroundColor: colors.gradientEnd,
        backgroundImage: `linear-gradient(180deg, ${colors.gradientStart}, ${colors.gradientEnd})`,
        borderRadius: radius.xxl,
    },
    balanceHeading: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
    },
    totalBalanceLabel: {
        color: colors.textSecondary,
        fontSize: fontSize.md,
        fontFamily: fonts.extraBold
    },
    totalBalanceAmount: {
        marginTop: 6,
        marginBottom: 18,
        textAlign: "center",
        fontSize: 42,
        fontFamily: fonts.display,
        color: colors.text
    },
    totalBalanceIcon: {
        width: 30,
        height: 32,
    },
    sectionHeader: {
        fontFamily: fonts.black,
        letterSpacing: 1.4,
        fontSize: fontSize.md,
        textTransform: "uppercase",
        color: colors.textMuted
    },
    balanceRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        minHeight: 44,
        paddingVertical: 6,
    },

    balanceDetails: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },

    icon: {
        width: 23,
        height: 25,
    },

    balanceLabel: {
        fontSize: fontSize.sm,
        fontFamily: fonts.extraBold,
        color: colors.textSecondary
    },
    balanceAmount:{
        flexShrink: 1,
        textAlign: "right",
        fontSize: 21,
        fontFamily: fonts.display,
        color: colors.text
    },
    currency: {
        fontFamily: fonts.black,
    },
    receivableAmount: {
        color: colors.onGreen,
    },
    transactionsWrap: {
        flex: 1,
        flexDirection: "column",
        gap: 13
    },
    transactionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        minHeight: 34,
    },
    seeAll: {
        color: colors.accentGreen,
        fontSize: fontSize.md,
        fontFamily: fonts.extraBold
    }
})
