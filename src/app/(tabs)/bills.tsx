import {Skeleton, SkeletonRows} from "@/components/Skeleton";
import {useState} from "react";
import {Image} from "expo-image";
import {Pressable, ScrollView, StyleSheet, Text, View} from "react-native";
import {router, useLocalSearchParams} from "expo-router";
import {usePageLayout} from "@/hooks/usePageLayout";
import {globalStyles} from "@/styles/global";
import {colors, fonts, radius} from "@/styles/theme";
import Amount from "@/components/Amount";
import {FormatUtil} from "@/utils/formatUtil";
import EmptyState from "@/components/EmptyState";
import ProgressCard from "@/components/ProgressCard";
import HistoryButton from "@/components/HistoryButton";
import {useBillDate, useBills} from "@/hooks/useBills";
import type {BillsPeriod} from "@/types/billTypes";
import type {BillEditorKind} from "@/constance/entryData";

export default function BillsScreen() {
    const [expanded, setExpanded] = useState<Record<number, boolean>>({});
    const today = useBillDate();
    const {month: requested} = useLocalSearchParams<{ month?: string }>();
    const month = requested && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : today.slice(0, 7);
    const {data, loading, error} = useBills(month);
    const {isTablet, contentInsets} = usePageLayout();
    const open = (kind: BillEditorKind, id?: number) =>
        router.push({pathname: "/entry", params: {kind, month, ...(id ? {id} : {})}});
    const periods = data?.periods ?? [];
    const plans = new Map(data?.plans.map(plan => [plan.id, plan]));
    const selectedMonth = periods.filter(p => p.billingMonth === month);
    const leftToPay = selectedMonth.reduce((sum, period) => sum + period.remainingCentavos, 0);
    const monthly = periods.filter(period => period.installmentNumber === null);
    const installments = periods.filter(period => period.installmentNumber !== null);
    const upcomingNextMonth = data?.upcomingNextMonth ?? 0;
    const changeMonth = (offset: -1 | 1) => {
        const date = new Date(month + "-01T00:00:00Z");
        date.setUTCMonth(date.getUTCMonth() + offset);
        if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) return;
        router.setParams({month: date.toISOString().slice(0, 7)});
    };
    const addBill = () => open("bill");
    const renderCard = (period: BillsPeriod) => {
        const plan = plans.get(period.billId);
        if (!plan) return null;

        const settled = period.remainingCentavos === 0;
        const status = settled ? "PAID" : period.dueDate <= today ? "DUE" : undefined;
        const term = plan.durationMonths;
        const percent = term ? 100 * plan.paidMonths / term : 100 * period.paidCentavos / period.amountDueCentavos;
        let description = term ? `Installment · ${term} months` : "Monthly bill";
        if (period.billingMonth !== month) description += ` · ${FormatUtil.formatDate(period.dueDate)}`;
        if (plan.archivedAt) description += " · Archived";

        return (
            <ProgressCard
                key={period.id}
                icon={<View style={styles.calendar}>
                    <Text style={styles.due}>DUE</Text>
                    <Text style={styles.day}>{Number(period.dueDate.slice(-2))}</Text>
                </View>}
                name={plan.description}
                description={description}
                statusLabel={status}
                amountCentavos={settled ? period.amountDueCentavos : period.remainingCentavos}
                paidValue={term ? String(plan.paidMonths) : `₱${FormatUtil.formatAmount(period.paidCentavos / 100)}`}
                paidDescription={term ? `of ${term} months paid` : `of ₱${FormatUtil.formatAmount(period.amountDueCentavos / 100)} paid`}
                progressDetail={`₱${FormatUtil.formatAmount((term ? plan.totalPaidCentavos : period.paidCentavos) / 100)} paid`}
                percent={percent}
                tone={settled ? "green" : "red"}
                expanded={!!expanded[period.id]}
                onToggle={() => setExpanded(current => ({...current, [period.id]: !current[period.id]}))}
                buttonLabel={settled ? (plan.archivedAt ? "Manage bill" : "Edit bill") : "Log payment"}
                buttonIcon={settled ? "edit" : "payment"}
                onPress={() => settled ? open("bill", plan.id) : open("billPayment", period.id)}
            />
        );
    };
    return (
        <ScrollView
            style={globalStyles.main}
            contentContainerStyle={[globalStyles.scrollContent, contentInsets]}
        >
            <View style={globalStyles.mainHeader}>
                <Text accessibilityRole="header" style={globalStyles.headerTitle}>
                    Monthly bills
                </Text>
                <HistoryButton/>
            </View>
            {error && <Text style={globalStyles.sectionMeta}>Could not load bills.</Text>}
            <View style={styles.card}>
                <View style={styles.row}>
                    <Text style={styles.caption}>Left to pay this month</Text>
                    {monthly.length > 0 && (
                        <Text accessibilityRole="button" onPress={addBill} style={styles.action}>+ Add bill</Text>
                    )}
                </View>
                <View style={styles.row}>
                    {loading ? <Skeleton width={150} height={38}/> :
                        <Amount centavos={error ? undefined : leftToPay} style={styles.balance}/>}
                    <Image
                        source={require("@/assets/images/characters/bills.webp")}
                        style={{width: 40, height: 40}}
                        contentFit="contain"
                    />
                </View>
                {loading ? <Skeleton width={155}/> : (
                    <Text style={styles.caption}>
                        {error ? "—" : `${upcomingNextMonth} upcoming ${upcomingNextMonth === 1 ? "bill" : "bills"} next month`}
                    </Text>
                )}
            </View>
            <View style={globalStyles.section}>
                <View style={styles.monthControls}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Choose bill month"
                        onPress={() => open("billMonth")}
                        style={[styles.monthButton, styles.picker]}
                    >
                        <Text style={styles.caption}>{FormatUtil.formatMonth(month)}</Text>
                        <Image
                            source={require("@/assets/images/icons/chevron-down.svg")}
                            tintColor={colors.textSecondary}
                            style={styles.chevron}
                            accessible={false}
                        />
                    </Pressable>

                    {([-1, 1] as const).map(offset => {
                        const previous = offset === -1;
                        const disabled = previous ? month <= "0001-01" : month >= "9999-12";
                        return (
                            <Pressable
                                key={offset}
                                accessibilityRole="button"
                                accessibilityLabel={previous ? "Previous month" : "Next month"}
                                accessibilityState={{disabled}}
                                disabled={disabled}
                                onPress={() => changeMonth(offset)}
                                style={[styles.monthButton, styles.arrowButton]}
                            >
                                <Image
                                    source={require("@/assets/images/icons/chevron-right.svg")}
                                    style={[styles.arrowIcon, previous && styles.pointLeft]}
                                    tintColor={disabled ? colors.textMuted : colors.text}
                                    accessible={false}
                                />
                            </Pressable>
                        );
                    })}
                </View>
                <View style={isTablet ? globalStyles.tabletRow : globalStyles.mainContent}>
                    <View style={[globalStyles.section, isTablet && globalStyles.tabletColumn]}>
                        <Text accessibilityRole="header" style={globalStyles.sectionTitle}>Monthly</Text>
                        {loading ? <SkeletonRows count={1}
                                                 label="Loading monthly bills"/> : error ? null : monthly.length > 0 ? monthly.map(renderCard) : (
                            <EmptyState kind={selectedMonth.length ? "noMonthlyBills" : "bills"} onAction={addBill}/>
                        )}
                    </View>
                    {installments.length > 0 && (
                        <View style={[globalStyles.section, isTablet && globalStyles.tabletColumn]}>
                            <Text accessibilityRole="header" style={globalStyles.sectionTitle}>Installment</Text>
                            {installments.map(renderCard)}
                        </View>
                    )}
                </View>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    calendar: {
        width: 28,
        height: 32,
        borderRadius: radius.xxs,
        backgroundColor: colors.calendarPaper,
        alignItems: "center",
        overflow: "hidden",
    },
    due: {
        width: "100%",
        textAlign: "center",
        backgroundColor: colors.accentAmber,
        color: colors.textInverse,
        fontFamily: fonts.black,
        fontSize: 7,
        lineHeight: 11,
    },
    day: {color: colors.textInverse, fontFamily: fonts.display, fontSize: 17, lineHeight: 21},
    action: {color: colors.onGreen, fontFamily: fonts.black, paddingVertical: 6},
    card: {
        backgroundColor: colors.surfaceElevated,
        borderRadius: radius.xxl,
        padding: 18,
        gap: 12,
        boxShadow: `0 3px 0 ${colors.shadow}`,
    },
    row: {flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8},
    caption: {fontFamily: fonts.extraBold, color: colors.textSecondary, fontSize: 12},
    balance: {flexShrink: 1, fontFamily: fonts.display, fontSize: 36, color: colors.text},
    monthControls: {flexDirection: "row", alignItems: "stretch", gap: 8, alignSelf: "flex-end"},
    monthButton: {
        minHeight: 36,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surfaceRaised,
        borderRadius: radius.sm,
        boxShadow: `0 2px 2px ${colors.shadowFloating}`,
    },
    arrowButton: {width: 36},
    arrowIcon: {width: 15, height: 15},
    pointLeft: {transform: [{rotate: "180deg"}]},
    picker: {flexDirection: "row", gap: 6, paddingHorizontal: 10, paddingVertical: 6},
    chevron: {width: 12, height: 12},
});
