import Amount from "@/components/Amount";
import {Skeleton, SkeletonRows} from "@/components/Skeleton";
import HistoryButton from "@/components/HistoryButton";
import {colors, fonts, fontSize, radius} from "@/styles/theme";
import {ScrollView, Text, View, StyleSheet} from "react-native";
import {globalStyles} from "@/styles/global";
import {usePageLayout} from "@/hooks/usePageLayout";
import {useMemo, useState} from "react";
import {router, useLocalSearchParams} from "expo-router";
import EmptyState from "@/components/EmptyState";
import Filters from "@/components/Filter";
import {insightFilterData} from "@/constance/filterList";
import {Image} from "expo-image";
import {FormatUtil} from "@/utils/formatUtil";
import ProgressCard from "@/components/ProgressCard";
import TransactionCard from "@/components/TransactionCard";
import {takaraCharacters} from "@/constance/takaraCharacters";
import {useAccounts} from "@/hooks/useAccounts";
import {useDebt} from "@/hooks/useDebt";
import {useTransactions} from "@/hooks/useTransactions";
import {summarizeSpending} from "@/utils/summarize";


const InsightsScreen = () => {
    const {isTablet, contentInsets} = usePageLayout();

    const {filter: activeFilter = "expenses", debtId} = useLocalSearchParams<{filter?: string; debtId?: string}>();
    const expandedDebt = Number(debtId);

    const today = new Date();
    const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
    const insightMonth = today.toLocaleDateString("en-PH", {month: "long", year: "numeric"});
    const {transactions, loading, error} = useTransactions(month, undefined, activeFilter !== "debts");
    const {debts, balances, counts, loading: loadingDebts, error: debtError} = useDebt(activeFilter === "debts");
    const [debtColumnWidth, setDebtColumnWidth] = useState(0);
    const largestBalance = Math.max(balances.i_owe, balances.owed_to_me);
    const balanceCharacters = 1 + FormatUtil.formatAmount(largestBalance / 100).length;
    // Reserve room for the peso sign, grouped digits, and centavos at the same size in both columns.
    const debtFontSize = debtColumnWidth
        ? Math.min(fontSize.displayMd, Math.floor(debtColumnWidth / (balanceCharacters * 0.65)))
        : fontSize.displayMd;
    const {totalCentavos, accountSpending, expenseCategories} = useMemo(() => summarizeSpending(transactions), [transactions]);
    const allowanceTransactions = transactions.filter(row => row.entryKind === "allowance");
    const {accounts, loading: accountsLoading, error: accountsError} = useAccounts(activeFilter === "allowance");
    const openingAllowance = accounts.reduce((sum, account) => sum + (account.hasAllowance && account.openingDate.startsWith(month) ? account.openingAllowanceCentavos : 0), 0);
    const received = allowanceTransactions.reduce((sum, row) => sum + row.amountCentavos, 0);
    const spent = transactions.reduce((sum, row) =>
        row.entryKind === "expense" && row.countsTowardAllowance
            ? sum + row.amountCentavos : sum, 0);
    const availableAllowance = openingAllowance + received;
    const usedPercent = availableAllowance ? Math.round(100 * spent / availableAllowance) : 0;

    return (
        <ScrollView
            style={globalStyles.main}
            contentContainerStyle={[globalStyles.scrollContent, contentInsets]}
            showsVerticalScrollIndicator={false}
        >
            <View style={globalStyles.mainHeader}>
                <Text
                    accessibilityRole="header"
                    style={globalStyles.headerTitle}
                >
                    Insights
                </Text>
                <HistoryButton/>
            </View>

            <View style={globalStyles.mainContent}>
                <View style={isTablet && styles.tabletFilters}>
                    <Filters
                        filters={insightFilterData}
                        currentActive={activeFilter}
                        onChange={filter => router.setParams({filter})}
                    />
                </View>


                {activeFilter === 'expenses' && (
                    <View style={styles.expenseSummary}>
                        <View style={globalStyles.section}>
                            <View style={globalStyles.sectionHeader}>
                                <Text style={globalStyles.sectionTitle}>Spend this month</Text>
                                <Text style={globalStyles.sectionMeta}>{insightMonth}</Text>
                            </View>

                            <View style={styles.initalReportWrap}>
                                {loading ? <Skeleton width={140} height={38} /> : (
                                    <Text style={styles.initialValue}>
                                        <Text style={{fontFamily: fonts.black}}>₱</Text>
                                        {error ? "—" : FormatUtil.formatAmount(totalCentavos / 100)}
                                    </Text>
                                )}

                                <Image
                                    source={require('@/assets/images/characters/bills.webp')}
                                    style={styles.initialValueIcon}
                                />
                            </View>
                        </View>

                        <View style={isTablet ? globalStyles.tabletRow : styles.expensePanels}>
                            <View style={isTablet && globalStyles.tabletColumn}>
                                <View style={[globalStyles.container, styles.spendingCard]}>
                                    <View style={styles.spendingDescription}>
                                        <Text style={styles.title}>Spending by account</Text>
                                        <Text style={styles.description}>Where this month&apos;s expenses came from</Text>
                                    </View>

                                    <View style={styles.accountSpendingWrap}>
                                        {loading && <SkeletonRows count={1} />}
                                        {!error && !loading && !accountSpending.length && <Text style={styles.description}>See which accounts you spend from after your first expense.</Text>}
                                        {accountSpending.map((item) => (
                                            <View
                                                key={item.id}
                                                style={styles.accountSpending}
                                            >
                                                <Image
                                                    source={takaraCharacters[item.accountType]}
                                                    style={styles.accountSpendingIcon}
                                                />

                                                <View style={styles.accountSpendingDetails}>
                                                    <Text style={styles.name}>{item.accountName}</Text>
                                                    <Text style={styles.count}>{item.expenseCount} expenses</Text>
                                                </View>

                                                <View style={styles.accountSpendingValue}>
                                                    <Text style={styles.accountSpendingAmount}>
                                                        <Text style={{fontFamily: fonts.black}}>₱</Text>
                                                        {FormatUtil.formatAmount(item.amountCentavos / 100)}
                                                    </Text>

                                                    <Text style={styles.accountSpendingPercentage}>{item.percentage}% of spending</Text>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            </View>
                            <View style={[globalStyles.section, isTablet && globalStyles.tabletColumn]}>
                                <View style={globalStyles.sectionHeader}>
                                    <Text style={globalStyles.sectionTitle}>Spending breakdown</Text>
                                    {loading ? <Skeleton width={66} height={12} /> : (
                                        <Text style={globalStyles.sectionMeta}>{error ? "—" : expenseCategories.length} categories</Text>
                                    )}
                                </View>

                                {loading ? <SkeletonRows /> : error ? <Text style={styles.description}>Could not load spending.</Text> : expenseCategories.length === 0
                                    ? <EmptyState kind="breakdown"/>
                                    : <View style={[globalStyles.container, styles.breakdownCard]}>
                                        {expenseCategories.map((item) => (
                                            <View
                                                key={item.category}
                                                style={styles.expenseCategory}
                                            >
                                                <Image
                                                    source={takaraCharacters[item.category]}
                                                    style={styles.expenseIcon}
                                                    contentFit="contain"
                                                />

                                                <View style={styles.expenseCategoryDetails}>
                                                    <View style={styles.expenseCategoryData}>
                                                        <Text style={styles.expenseName}>{item.name}</Text>
                                                        <Text style={styles.expenseAmount}>
                                                            <Text style={{fontFamily: fonts.black}}>₱</Text>
                                                            {FormatUtil.formatAmount(item.amountCentavos / 100)}
                                                        </Text>
                                                    </View>

                                                    <View style={styles.expenseCategoryData}>
                                                        <View style={styles.progressBar}>
                                                            <View style={[styles.progress, {width: `${item.percent}%`, backgroundColor: item.color}]} />
                                                        </View>

                                                        <Text style={styles.expensePercentage}>{item.percent}%</Text>
                                                    </View>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                }
                            </View>
                        </View>
                    </View>
                )}

                {/*debt section*/}
                {activeFilter === 'debts' && (
                    <View style={isTablet ? globalStyles.tabletRow : globalStyles.mainContent}>
                        <View style={[globalStyles.section, isTablet && globalStyles.tabletColumn]}>
                            <View style={globalStyles.sectionHeader}>
                                <Text style={globalStyles.sectionTitle}>Outstanding balances</Text>
                                <Text style={globalStyles.sectionMeta}>All time</Text>
                            </View>

                            <View style={[globalStyles.container, styles.reportWrap]}>
                                <View style={styles.reportCard} onLayout={event => setDebtColumnWidth(event.nativeEvent.layout.width)}>
                                    <View style={styles.reportDirection}>
                                        <Image
                                            source={require('../../../assets/images/icons/outgoing.svg')}
                                            tintColor={colors.accentRed}
                                            style={styles.reportIcon}
                                        />
                                        <Text style={styles.reportLabel}>You owe</Text>
                                    </View>

                                    {loadingDebts ? <Skeleton width={72} height={20} /> : (
                                        <Amount
                                            centavos={debtError ? undefined : balances.i_owe}
                                            style={[styles.reportAmount, {color: colors.accentRed, fontSize: debtFontSize}]}
                                        />
                                    )}

                                    {loadingDebts ? <Skeleton width={66} height={12} /> : (
                                        <Text style={styles.reportDetails}>{debtError ? "—" : counts.i_owe} active {counts.i_owe === 1 ? 'record' : 'records'}</Text>
                                    )}
                                </View>

                                <View style={styles.reportCard}>
                                    <View style={styles.reportDirection}>
                                        <Image
                                            source={require('../../../assets/images/icons/incoming.svg')}
                                            tintColor={colors.onGreen}
                                            style={styles.reportIcon}
                                        />
                                        <Text style={styles.reportLabel}>Owed to you</Text>
                                    </View>

                                    {loadingDebts ? <Skeleton width={72} height={20} /> : (
                                        <Amount
                                            centavos={debtError ? undefined : balances.owed_to_me}
                                            style={[styles.reportAmount, {color: colors.onGreen, fontSize: debtFontSize}]}
                                        />
                                    )}

                                    {loadingDebts ? <Skeleton width={66} height={12} /> : (
                                        <Text style={styles.reportDetails}>{debtError ? "—" : counts.owed_to_me} active {counts.owed_to_me === 1 ? 'record' : 'records'}</Text>
                                    )}
                                </View>
                            </View>
                        </View>

                        <View style={[globalStyles.section, isTablet && globalStyles.tabletColumn]}>
                            <View style={globalStyles.sectionHeader}>
                                <Text style={globalStyles.sectionTitle}>Debt records</Text>
                                {loadingDebts ? <Skeleton width={66} height={12} /> : (
                                    <Text style={globalStyles.sectionMeta}>{debtError ? "—" : debts.length} debts</Text>
                                )}
                            </View>

                            {loadingDebts ? <SkeletonRows /> : debtError ? <Text style={styles.description}>Could not load debts.</Text> : !debts.length && <EmptyState kind="debts"/>}
                            {debts.map(debt => {
                                const payable = debt.direction === "i_owe";
                                const percent = Math.min(100, Math.round(100 * debt.paidCentavos / debt.principalCentavos));
                                return (
                                    <ProgressCard
                                        key={debt.id}
                                        icon={<Image source={takaraCharacters.debt} style={styles.debtIcon} contentFit="contain"/>}
                                        name={debt.counterpartyName}
                                        description={payable ? "You owe" : "Owed to you"}
                                        amountCentavos={Math.max(0, debt.principalCentavos - debt.paidCentavos)}
                                        paidValue={`₱${FormatUtil.formatAmount(debt.paidCentavos / 100)}`}
                                        paidDescription={`of ₱${FormatUtil.formatAmount(debt.principalCentavos / 100)} paid`}
                                        progressDetail={`${percent}% repaid`}
                                        percent={percent}
                                        tone={payable ? "red" : "green"}
                                        expanded={expandedDebt === debt.id}
                                        onToggle={() => router.setParams({debtId: expandedDebt === debt.id ? "" : String(debt.id)})}
                                        buttonLabel="Update debt"
                                        onPress={() => router.push({pathname: "/entry", params: {kind: "payment", id: debt.id}})}
                                    />
                                );
                            })}
                        </View>
                    </View>
                )}

                {/*allowance*/}
                {activeFilter === 'allowance' && (
                    <View style={isTablet ? globalStyles.tabletRow : globalStyles.mainContent}>
                        <View style={[globalStyles.section, isTablet && globalStyles.tabletColumn]}>
                            <View style={globalStyles.sectionHeader}>
                                <Text style={globalStyles.sectionTitle}>Allowance left</Text>
                                <Text style={globalStyles.sectionMeta}>{insightMonth}</Text>
                            </View>

                            {accountsError && <Text style={styles.description}>Could not load account allowance balances.</Text>}
                            <View style={{ gap: 16 }}>
                                <View style={styles.initalReportWrap}>
                                    {loading || accountsLoading ? <Skeleton width={140} height={38} /> : (
                                        <Text style={styles.initialValue}>
                                            <Text style={{fontFamily: fonts.black}}>₱</Text>
                                            {error || accountsError ? "—" : FormatUtil.formatAmount((availableAllowance - spent) / 100)}
                                        </Text>
                                    )}

                                    <Image
                                        source={require('@/assets/images/characters/allowance.webp')}
                                        style={styles.initialValueIcon}
                                    />
                                </View>


                                <View style={[globalStyles.container, styles.allowanceRecordWrap]}>
                                   <View style={styles.reportFlow}>
                                       <View style={styles.reportCard}>
                                           <View style={styles.reportDirection}>
                                               <Image
                                                   source={require('../../../assets/images/icons/incoming.svg')}
                                                   tintColor={colors.onGreen}
                                                   style={styles.reportIcon}
                                               />
                                               <Text style={styles.reportLabel}>Received</Text>
                                           </View>

                                           {loading ? <Skeleton width={72} height={20} /> : (
                                               <Text style={[styles.reportAmount, {color: colors.onGreen}]}>
                                                   <Text style={{fontFamily: fonts.black}}>₱</Text>
                                                   {error ? "—" : FormatUtil.formatAmount(received / 100)}
                                               </Text>
                                           )}
                                       </View>

                                       <View style={styles.reportCard}>
                                           <View style={styles.reportDirection}>
                                               <Image
                                                   source={require('../../../assets/images/icons/outgoing.svg')}
                                                   tintColor={colors.accentRed}
                                                   style={styles.reportIcon}
                                               />
                                               <Text style={styles.reportLabel}>Spent</Text>
                                           </View>

                                           {loading ? <Skeleton width={72} height={20} /> : (
                                               <Text style={[styles.reportAmount, {color: colors.accentRed}]}>
                                                   <Text style={{fontFamily: fonts.black}}>₱</Text>
                                                   {error ? "—" : FormatUtil.formatAmount(spent / 100)}
                                               </Text>
                                           )}
                                       </View>
                                   </View>


                                    {loading || accountsLoading ? <Skeleton height={18} label="Loading allowance usage" /> : (
                                        <View style={styles.recordCardFooter}>
                                            <View style={styles.progressBarWrap}>
                                                <Text style={styles.progressLabel}>Allowance used</Text>
                                                <Text style={styles.progressValue}>{error || accountsError ? "—" : usedPercent + "%"}</Text>
                                            </View>
                                            <View style={styles.progressBar}>
                                                <View style={[styles.progress, {width: `${error || accountsError ? 0 : Math.min(usedPercent, 100)}%`, backgroundColor: colors.onGreen}]} />
                                            </View>
                                        </View>
                                    )}
                                </View>
                            </View>
                        </View>

                        <View style={[globalStyles.section, isTablet && globalStyles.tabletColumn]}>
                            <View style={globalStyles.sectionHeader}>
                                <Text style={globalStyles.sectionTitle}>Recent deposits</Text>
                            </View>

                            <View style={styles.historyWrap}>
                                {loading ? <SkeletonRows /> : error ? <Text style={styles.description}>Could not load deposits.</Text> : !allowanceTransactions.length && <EmptyState kind="deposits"/>}
                                {allowanceTransactions?.map(item => (
                                    <TransactionCard
                                        key={item.id}
                                        transactionData={item}
                                    />
                                ))}
                            </View>
                        </View>
                    </View>
                )}
            </View>
        </ScrollView>
    )
}

export default InsightsScreen;

const styles = StyleSheet.create({
    expenseSummary: {gap: 16},
    expensePanels: {gap: 24},
    tabletFilters: {width: "100%", maxWidth: 410},
    debtIcon: {width: 28, height: 30},
    initalReportWrap: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    initialValue: {
        fontSize: fontSize.displayXl,
        color: colors.text,
        fontFamily: fonts.display
    },
    initialValueIcon: {
        height: 40,
        width: 40,
    },
    spendingCard: {
        flexDirection: 'column',
        gap: 22,
        borderRadius: radius.xxl,
        backgroundColor: colors.surfaceElevated

    },
    spendingDescription: {
        flexDirection: 'column',
        gap: 4,
    },
    title: {
        fontFamily: fonts.black,
        fontSize: fontSize.md,
        letterSpacing: 0,
        color: colors.textSecondary,
    },
    description: {
        fontSize: fontSize.xs,
        color: colors.textSecondary,
        fontFamily: fonts.bold
    },
    accountSpendingWrap: {
        flexDirection: 'column',
        gap: 20,
    },
    accountSpending: {
        flexDirection: 'row',
        alignItems: "center",
        gap: 10,
    },
    accountSpendingIcon: {
        height: 34,
        width: 34,
    },
    accountSpendingDetails: {
        flex: 1,
        flexDirection: 'column',
        gap: 4,
    },
    name:{
        fontFamily: fonts.extraBold,
        fontSize: fontSize.md,
        color: colors.text
    },
    count:{
        fontFamily: fonts.bold,
        fontSize: fontSize.xs,
        color: colors.textSecondary
    },

    accountSpendingValue:{
        flexDirection: 'column',
    },
    accountSpendingAmount:{
        fontSize: fontSize.xxl,
        color: colors.text,
        fontFamily: fonts.display,
    },
    accountSpendingPercentage:{
        fontSize: fontSize.xs,
        color: colors.textSecondary,
        fontFamily: fonts.bold
    },
    reportWrap: {
        flexDirection: "row",
        gap: 12,
        borderRadius: radius.xl,
        backgroundColor: colors.surfaceElevated
    },
    reportFlow: {
        flexDirection: "row",
    },
    reportCard: {
        flex: 1,
        minWidth: 0,
        flexDirection: "column",
        gap: 8,
    },
    reportDirection: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    reportIcon: {
        height: 15,
        width: 15,
    },
    reportLabel: {
        fontSize: fontSize.xs,
        fontFamily: fonts.bold,
        color: colors.textSecondary
    },
    reportAmount: {
        fontSize: fontSize.displayMd,
        fontFamily: fonts.display,
    },
    reportDetails: {
        fontSize: fontSize.xs,
        color: colors.textSecondary,
        fontFamily: fonts.medium
    },
    recordCardFooter: {
        flexDirection: 'column',
        gap: 6,
    },
    breakdownCard: {
        flexDirection: 'column',
        gap: 14,
        backgroundColor: colors.surface,
        borderRadius: radius.xl,
    },
    expenseCategory: {
        flexDirection: 'row',
        alignItems: "center",
        gap: 16,
    },
    expenseIcon: {
        height: 32,
        width: 30,
    },
    expenseCategoryDetails: {
        flex: 1,
        flexDirection: 'column',
        gap: 8,
    },
    expenseCategoryData: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: "center",
        gap: 8,
    },
    expenseName: {
        fontSize: fontSize.lg,
        fontFamily: fonts.extraBold,
        color: colors.text
    },
    expenseAmount: {
        fontSize: fontSize.lg,
        fontFamily: fonts.extraBold,
        color: colors.text
    },
    progressBarWrap: {
        flexDirection: 'row',
        alignItems: "center",
        justifyContent: "space-between",
    },
    progressLabel: {
        fontSize: fontSize.xs,
        color: colors.textSecondary,
        fontFamily: fonts.bold,
    },
    progressValue: {
        fontSize: fontSize.xs,
        color: colors.textSecondary,
        fontFamily: fonts.bold,
    },
    progressBar: {
        flex: 1,
        borderRadius: radius.full,
        overflow: 'hidden',
        backgroundColor: colors.track
    },

    progress: {
        height: 7,
        borderRadius: radius.full,
        boxShadow: `inset 0 -3px 0 ${colors.shadowInset}`,
    },

    expensePercentage: {
        fontFamily: fonts.bold,
        fontSize: fontSize.sm,
        color: colors.textSecondary,
    },
    allowanceRecordWrap: {
        flexDirection: "column",
        borderRadius: radius.xl,
        backgroundColor: colors.surfaceElevated,
        gap: 16,
    },
    historyWrap: {
        flexDirection: 'column',
        gap: 12,
    }
})