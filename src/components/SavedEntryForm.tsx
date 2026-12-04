import {FormSkeleton} from "@/components/Skeleton";
import {useState} from "react";
import {Keyboard, Pressable, Text, View} from "react-native";
import TransactionPopup from "@/components/popups/TransactionPopup";
import EntryForm from "@/components/EntryForm";
import {useDeleteEntry, useEntryRecord} from "@/hooks/useEntryForm";
import {entryStyles as styles} from "@/styles/entry";
import type {EntryFormProps} from "@/types/entryFormsTypes";
import {FormatUtil} from "@/utils/formatUtil";
import {isDetailKind, type DetailKind} from "@/constance/entryData";

type Props = Omit<EntryFormProps, "kind"> & {kind: EntryFormProps["kind"] | DetailKind; id: number};

export default function SavedEntryForm({id, kind, ...props}: Props) {
    const {data, loading, error} = useEntryRecord(kind, id);
    const [confirming, setConfirming] = useState(false);
    const deletion = useDeleteEntry(props);
    if (loading) return <FormSkeleton />;
    if (error) return <Text accessibilityRole="alert" style={styles.error}>Could not load the saved data.</Text>;
    if (!data) return <Text style={styles.note}>{confirming && props.saving ? "Deleting…" : "This record is no longer available."}</Text>;

    if (kind === "moveMoney") return <EntryForm {...props} kind={kind} {...data}/>;

    const {account, transaction} = data;
    const action = account ? "Delete account" : "Delete entry";
    const name = account?.accountName ?? transaction?.description;
    const amount = transaction && "₱" + FormatUtil.formatAmount(transaction.amountCentavos / 100);
    const detail = transaction && [amount, transaction.accountName, FormatUtil.formatDate(transaction.date)].filter(Boolean).join(" · ");
    return (
        <>
            <View style={confirming ? {display: "none"} : styles.form}>
                {isDetailKind(kind) ? transaction && (
                    <TransactionPopup transaction={transaction} debt={data.debt} onClose={props.onClose}/>
                ) : <EntryForm {...props} kind={kind} {...data}/>}
                {(account || (transaction && transaction.entryKind !== "transfer")) && (
                    <Pressable accessibilityRole="button" disabled={props.saving} style={styles.deleteLink}
                        onPress={() => { Keyboard.dismiss(); setConfirming(true); }}>
                        <Text style={styles.error}>{action}</Text>
                    </Pressable>
                )}
            </View>
            {confirming && (
                <>
                    <Text accessibilityRole="header" style={styles.tileLabel}>Delete “{name}”?</Text>
                    {account ? (
                        <Text style={styles.note}>This permanently removes the account and its opening balance. You can only delete an account with no History entries.</Text>
                    ) : transaction && (
                        <Text style={styles.note}>
                            {detail}{"\n"}
                            {transaction.entryKind === "debtOpening" && transaction.balanceDeltaCentavos === 0 ? "This removes the debt. Its opening amount was already recorded, so the account balance stays the same. Remove its payments and increases first."
                                : transaction.entryKind === "debtOpening" ? "This removes the debt and reverses its opening account movement. Remove its payments and increases first."
                                : transaction.entryKind === "debtIncrease"
                                ? "This reduces the debt and reverses any linked account movement. The total must cover all recorded payments."
                                : transaction.entryKind === "deposit" ? "This subtracts the deposit from the account. The available balance must cover it."
                                : transaction.entryKind === "interest" ? "This removes the interest from the account. This credit will not be posted again."
                                : transaction.entryKind === "withdrawal" ? "This returns the withdrawn amount to the account balance."
                                : transaction.entryKind === "payment"
                                ? "Deleting this payment will update the account balance and increase the outstanding debt by this amount."
                                : "Deleting this entry will update the account balance and any affected allowance totals."}
                        </Text>
                    )}
                    {!!deletion.error && <Text accessibilityRole="alert" style={styles.error}>{deletion.error}</Text>}
                    <View style={styles.confirmActions}>
                        <Pressable accessibilityRole="button" disabled={props.saving} style={styles.cancel}
                            onPress={() => setConfirming(false)}>
                            <Text style={styles.tileLabel}>Cancel</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" disabled={props.saving} style={[styles.cancel, styles.destructive]}
                            onPress={() => deletion.remove(data)}>
                            <Text style={styles.destructiveLabel}>{props.saving ? "Deleting…" : action}</Text>
                        </Pressable>
                    </View>
                </>
            )}
        </>
    );
}
