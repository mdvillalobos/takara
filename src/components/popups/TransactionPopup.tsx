import {router} from "expo-router";
import {Pressable, StyleSheet, Text, View} from "react-native";
import Amount from "@/components/Amount";
import {categoriesColor} from "@/constance/categoryList";
import {directionOptions} from "@/constance/entryData";
import {entryStyles} from "@/styles/entry";
import {colors, fonts, radius} from "@/styles/theme";
import type {Debt} from "@/types/debtTypes";
import type {EntryFormProps} from "@/types/entryFormsTypes";
import type {Transaction} from "@/types/transactionTypes";
import {FormatUtil} from "@/utils/formatUtil";

const typeLabels: Record<Transaction["entryKind"], string> = {
    debtOpening: "Debt opening", debtIncrease: "Debt increase", payment: "Debt payment",
    expense: "Expense", allowance: "Allowance deposit", deposit: "Deposit",
    withdrawal: "Withdrawal", interest: "Interest credit", transfer: "Transfer",
};

type Props = Pick<EntryFormProps, "onClose"> & {transaction: Transaction; debt?: Debt};

function DetailRow({label, value}: {label: string; value: string}) {
    return (
        <View style={styles.row}>
            <Text style={entryStyles.note}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
        </View>
    );
}

export default function TransactionPopup({transaction, debt, onClose}: Props) {
    const {entryKind, amountCentavos, balanceDeltaCentavos: delta, accountName, description, date} = transaction;
    const direction = directionOptions.find(option => option.value === debt?.direction);
    const editable = entryKind === "expense" || entryKind === "allowance";
    const impact = delta === 0 ? "₱0.00 · Already recorded" :
        (delta > 0 ? "+" : "−") + "₱" + FormatUtil.formatAmount(Math.abs(delta) / 100);

    return (
        <>
            <View style={styles.amountPanel}>
                <View style={entryStyles.caption}>
                    <Text style={entryStyles.label}>{typeLabels[entryKind]}</Text>
                    <Text style={entryStyles.tag}>PHP</Text>
                </View>
                <Amount centavos={amountCentavos} style={styles.amount}/>
            </View>
            <View style={styles.details}>
                {description && <DetailRow label="Description" value={description}/>}
                <DetailRow label="Account" value={accountName}/>
                <DetailRow label="Date" value={FormatUtil.formatDate(date)}/>
                {direction && <DetailRow label="Direction" value={direction.label}/>}
                {entryKind === "expense" && transaction.category && (
                    <DetailRow label="Category" value={categoriesColor[transaction.category].name}/>
                )}
                {entryKind === "expense" && (
                    <DetailRow label="Count toward allowance" value={transaction.countsTowardAllowance ? "Yes" : "No"}/>
                )}
                <DetailRow label="Balance impact" value={impact}/>
            </View>
            {debt && (
                <Pressable accessibilityRole="button" style={entryStyles.save}
                    onPress={() => onClose({pathname: "/insights", params: {filter: "debts", debtId: debt.id}})}>
                    <Text style={entryStyles.saveLabel}>View debt</Text>
                </Pressable>
            )}
            {editable && (
                <Pressable accessibilityRole="button" style={entryStyles.save}
                    onPress={() => router.setParams({kind: entryKind})}>
                    <Text style={entryStyles.saveLabel}>Edit {entryKind}</Text>
                </Pressable>
            )}
        </>
    );
}

const styles = StyleSheet.create({
    amountPanel: {...entryStyles.amountPanel, gap: 6, paddingBottom: 14},
    amount: {fontFamily: fonts.display, fontSize: 32, color: colors.text},
    details: {backgroundColor: colors.surfaceInset, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 4},
    row: {flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12, paddingVertical: 8},
    value: {flexShrink: 1, textAlign: "right", fontFamily: fonts.extraBold, color: colors.text, fontSize: 13},
});
