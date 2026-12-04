import {Skeleton, SkeletonRows} from "@/components/Skeleton";
import {useCallback} from "react";
import {ScrollView, Text, View, StyleSheet} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {globalStyles} from "@/styles/global";
import {historyFilterData} from "@/constance/filterList";
import Filters from "@/components/Filter";
import {router, useFocusEffect, useLocalSearchParams} from "expo-router";
import {useAccounts} from "@/hooks/useAccounts";
import {EntrySelect} from "@/components/EntryFields";
import {DropdownHost} from "@/components/DropdownLayer";
import {useTransactions} from "@/hooks/useTransactions";
import {groupTransactions} from "@/utils/sort";
import TransactionCard from "@/components/TransactionCard";
import EmptyState from "@/components/EmptyState";
import {colors, fonts, fontSize} from "@/styles/theme";
import {FormatUtil} from "@/utils/formatUtil";


const HistoryScreen = () => {
    const insets = useSafeAreaInsets();
    const {transactions, loading: loadingTransactions, error: transactionError} = useTransactions();
    const {accounts, loading: loadingAccounts, error: accountError} = useAccounts();

    const {filter: activeFilter = 'all', accountId} = useLocalSearchParams<{filter?: string; accountId?: string}>();

    const selectedAccount = accounts.find(account => String(account.id) === accountId);
    useFocusEffect(useCallback(() => {
        if (accountId && !loadingAccounts && !accountError && !selectedAccount) {
            router.setParams({accountId: ""});
        }
    }, [accountId, loadingAccounts, accountError, selectedAccount]));

    const accountOptions = [
        {value: "", label: "All accounts"},
        ...accounts.map(account => ({value: String(account.id), label: account.accountName})),
    ];
    const filteredTransactions = transactions.filter(transaction =>
        (!accountId || String(transaction.accountId) === accountId) &&
        (activeFilter === "all" || transaction.entryKind === activeFilter));
    const groupedTransactions = groupTransactions(filteredTransactions);

    return (
        <ScrollView
            style={globalStyles.main}
            contentContainerStyle={[
                globalStyles.scrollContent,
                {paddingTop: Math.max(insets.top, 16), paddingBottom: 70 + 12 + 16 + insets.bottom},
            ]}
            showsVerticalScrollIndicator={false}
        >
            <View style={globalStyles.mainHeader}>
                <Text
                    accessibilityRole="header"
                    style={globalStyles.headerTitle}
                >
                    History
                </Text>
            </View>

            <View style={globalStyles.mainContent}>
                <Filters
                    filters={historyFilterData}
                    currentActive={activeFilter}
                    onChange={(filter) => router.setParams({filter})}
                />

                <View style={styles.filterRow}>
                    {loadingTransactions ? <Skeleton width={60} /> : !transactionError && <Text accessibilityLiveRegion="polite" style={globalStyles.sectionMeta}>
                            {filteredTransactions.length} {filteredTransactions.length === 1 ? "entry" : "entries"}
                    </Text>}
                    {loadingAccounts ? <Skeleton width={130} height={36} /> : <EntrySelect
                            compact
                            disabled={accountError || !accounts.length}
                            label="Filter history by account"
                            options={accountOptions}
                            value={selectedAccount ? String(selectedAccount.id) : ""}
                            onChange={value => router.setParams({accountId: value})}
                    />}
                </View>
                {accountError && <Text style={styles.dateHeader}>Could not load account filters.</Text>}
                {loadingTransactions && <SkeletonRows label="Loading history entries" />}
                {transactionError && <Text style={styles.dateHeader}>Could not load history.</Text>}
                {!transactionError && !loadingTransactions && !groupedTransactions.length && (
                    <EmptyState page kind={activeFilter === "expense" || activeFilter === "allowance" || activeFilter === "payment" ? activeFilter : "all"}/>
                )}
                {!transactionError && !loadingTransactions && groupedTransactions.map((item) => (
                    <View
                        key={item.date}
                        style={styles.historyListWrap}
                    >
                        <Text style={styles.dateHeader}>{FormatUtil.formatDate(item.date)}</Text>
                        {item.data?.map((transaction) => (
                            <TransactionCard
                                key={transaction.id}
                                transactionData={transaction}
                            />
                        ))}
                    </View>
                ))}

            </View>
        </ScrollView>
    )
}

export default function History() {
    return <DropdownHost><HistoryScreen/></DropdownHost>;
}

const styles = StyleSheet.create({
    filterRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
    },
    historyListWrap: {
        flexDirection: "column",
        gap: 12,
    },
    dateHeader: {
        fontSize: fontSize.sm,
        textTransform: "uppercase",
        letterSpacing: 0.8,
        fontFamily: fonts.black,
        color: colors.textSecondary

    }
})
