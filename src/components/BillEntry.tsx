import {FormSkeleton, SkeletonRows} from "@/components/Skeleton";
import {useCallback, useRef, useState} from "react";
import {Pressable, Text, View} from "react-native";
import {router, useLocalSearchParams} from "expo-router";
import type {SQLiteDatabase} from "expo-sqlite";
import BillEditor, {type SaveBillChange} from "@/components/BillEditor";
import AmountInput from "@/components/AmountInput";
import BillMonthPicker from "@/components/BillMonthPicker";
import {billTables} from "@/hooks/useBills";
import {useDatabaseQuery} from "@/hooks/useDatabaseQuery";
import {BillsController} from "@/lib/billsController";
import {entryStyles as styles} from "@/styles/entry";
import {FormatUtil} from "@/utils/formatUtil";
import type {BillEditorKind} from "@/constance/entryData";
import type {EntryFormProps} from "@/types/entryFormsTypes";

type EditorProps = Pick<EntryFormProps, "accounts" | "onClose" | "saving" | "onSavingChange"> & {
    kind: BillEditorKind;
    id: number;
    onAddAccount: () => void;
};

export default function BillEntry({kind, id, accounts, saving, onSavingChange, onClose, onAddAccount}: EditorProps) {
    const {month: requested} = useLocalSearchParams<{month?: string}>();
    const month =
        requested && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : FormatUtil.localDate().slice(0, 7);
    const busy = useRef(false);
    const [error, setError] = useState("");
    const read = useCallback(
        async (db: SQLiteDatabase) => {
            const plans = kind === "billManage" || (kind === "bill" && id) ? await BillsController.getPlans(db) : [];
            const period = kind === "billPayment" ? await BillsController.getPeriod(db, id) : null;
            return {plans, period};
        },
        [kind, id],
    );
    const query = useDatabaseQuery(read, billTables, kind === "billPayment" || kind === "billManage" || (kind === "bill" && !!id));
    const close = (value = month) => onClose({pathname: "/bills", params: {month: value}});
    const save: SaveBillChange = async (operation, value) => {
        if (busy.current) return;
        busy.current = true;
        onSavingChange(true);
        setError("");
        try {
            await operation();
            close(value);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not save the bill.");
            busy.current = false;
            onSavingChange(false);
        }
    };
    if (kind === "billMonth") return <BillMonthPicker value={month} onChange={close} />;
    if (kind === "bill" && !id) return <View style={styles.form}>
        <BillEditor accounts={accounts} month={month} save={save} saving={saving} />
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>;
    if (query.error) return <Text style={styles.note}>Could not load bills.</Text>;
    if (!query.data) return kind === "billManage" ? <SkeletonRows label="Loading bills" /> : <FormSkeleton />;
    const {plans, period} = query.data;
    if (kind === "billManage")
        return (
            <>
                {plans.map(p => (
                    <Pressable
                        key={p.id}
                        style={styles.bankChoice}
                        accessibilityRole="button"
                        onPress={() => router.setParams({kind: "bill", id: String(p.id)})}
                    >
                        <Text style={styles.tileLabel}>
                            {p.description}
                            {p.archivedAt ? " · Archived" : ""}
                        </Text>
                    </Pressable>
                ))}
            </>
        );
    const plan = plans.find(p => p.id === id);
    if (kind === "bill" && id && !plan) return <Text style={styles.note}>This bill is unavailable.</Text>;
    return (
        <View style={styles.form}>
            {kind === "bill" ? (
                <BillEditor accounts={accounts} plan={plan} month={month} save={save} saving={saving} />
            ) : !accounts.length ? (
                <>
                    <Text style={styles.note}>Add an account to record a payment.</Text>
                    <Pressable accessibilityRole="button" style={styles.save} onPress={onAddAccount}>
                        <Text style={styles.saveLabel}>Add account</Text>
                    </Pressable>
                </>
            ) : period && period.remainingCentavos > 0 ? (
                <>
                    <AmountInput
                        label="Payment amount"
                        value={FormatUtil.formatAmount(period.remainingCentavos / 100)}
                        editable={false}
                    />
                    <BillEditor
                        key={period.id}
                        month={month}
                        payment={period}
                        accounts={accounts}
                        save={save}
                        saving={saving}
                    />
                </>
            ) : (
                <Text style={styles.note}>This period is paid or unavailable.</Text>
            )}
            {kind === "billPayment" && period && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Edit bill"
                    disabled={saving}
                    accessibilityState={{disabled: saving}}
                    style={styles.deleteLink}
                    onPress={() => {
                        setError("");
                        router.setParams({kind: "bill", id: String(period.billId)});
                    }}
                >
                    <Text style={styles.editLabel}>Edit bill</Text>
                </Pressable>
            )}
            {!!error && (
                <Text accessibilityRole="alert" style={styles.error}>
                    {error}
                </Text>
            )}
        </View>
    );
}
