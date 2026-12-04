import {useState} from "react";
import {Keyboard, Pressable, Text, TextInput, View} from "react-native";
import {Image} from "expo-image";
import BillStartMonth from "@/components/BillStartMonth";
import AmountInput from "@/components/AmountInput";
import {EntryDate, EntrySelect} from "@/components/EntryFields";
import {installmentTerms, useBillForm} from "@/hooks/useBillForm";
import {entryStyles as styles} from "@/styles/entry";
import {colors} from "@/styles/theme";
import {FormatUtil} from "@/utils/formatUtil";
import type {BillPlan, BillsPeriod} from "@/types/billTypes";
import type {EntryFormProps} from "@/types/entryFormsTypes";

export type SaveBillChange = (operation: () => Promise<unknown>, month?: string) => Promise<void>;

type Props = Pick<EntryFormProps, "accounts" | "saving"> & {
    month: string;
    plan?: BillPlan;
    payment?: BillsPeriod & {description: string};
    save: SaveBillChange;
};

const dueDays = Array.from({length: 31}, (_, index) => ({value: index + 1, label: "Day " + (index + 1)}));

export default function BillEditor({month, plan, payment, accounts, saving, save}: Props) {
    const form = useBillForm(month, accounts[0]?.id, plan, payment);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const disabled = saving || (payment !== undefined && payment.remainingCentavos <= 0);

    if (confirmingDelete && plan) {
        return (
            <>
                <Text accessibilityRole="header" style={styles.tileLabel}>Delete “{plan.description}”?</Text>
                <Text style={styles.note}>
                    This removes the bill and its scheduled periods. Recorded payments stay in History and your account balance stays the same.
                </Text>
                <View style={styles.confirmActions}>
                    <Pressable accessibilityRole="button" style={styles.cancel} disabled={saving}
                        onPress={() => setConfirmingDelete(false)}>
                        <Text style={styles.tileLabel}>Cancel</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" style={[styles.cancel, styles.destructive]} disabled={saving}
                        onPress={() => void save(form.deleteBill)}>
                        <Text style={styles.destructiveLabel}>{saving ? "Deleting…" : "Delete bill"}</Text>
                    </Pressable>
                </View>
            </>
        );
    }

    return (
        <>
            {plan?.archivedAt ? (
                <Text style={styles.note}>{plan.description} · Archived</Text>
            ) : (
                <>
                    {payment && (
                        <Text style={styles.note}>
                            {payment.description} · Due {FormatUtil.formatDate(payment.dueDate)} · ₱
                            {FormatUtil.formatAmount(payment.remainingCentavos / 100)} left
                        </Text>
                    )}
                    {payment ? (
                        <>
                            <Text style={styles.label}>Paid from</Text>
                            {form.account !== undefined && (
                                <EntrySelect
                                    label="Paid from"
                                    value={form.account}
                                    onChange={form.setAccount}
                                    options={accounts.map(a => ({value: a.id, label: a.accountName}))}
                                />
                            )}
                            <Text style={styles.label}>Payment date</Text>
                            <EntryDate label="Payment date" value={form.date} onChange={form.setDate} />
                        </>
                    ) : (
                        <>
                            <AmountInput label="Monthly amount" value={form.amount.text} onChange={form.amount.change} />
                            <Text style={styles.label}>Bill name</Text>
                            <TextInput
                                accessibilityLabel="Bill name"
                                style={styles.input}
                                value={form.name}
                                onChangeText={form.setName}
                                placeholder="e.g. Internet"
                                placeholderTextColor={colors.textMuted}
                            />
                            <Text style={styles.label}>Bill type</Text>
                            <EntrySelect
                                label="Bill type"
                                options={[
                                    {value: "monthly", label: "Monthly bill"},
                                    {value: "installment", label: "Installment"},
                                ]}
                                value={form.type}
                                onChange={form.setType}
                            />
                            {form.type === "installment" && (
                                <>
                                    <Text style={styles.label}>Installment term</Text>
                                    <EntrySelect
                                        label="Installment term"
                                        options={installmentTerms}
                                        value={form.customTerm ? "custom" : form.term}
                                        onChange={form.chooseTerm}
                                    />
                                    {form.customTerm && (
                                        <TextInput
                                            accessibilityLabel="Number of months"
                                            keyboardType="number-pad"
                                            style={styles.input}
                                            value={form.term}
                                            onChangeText={v => {
                                                if (/^\d*$/.test(v)) form.setTerm(v);
                                            }}
                                        />
                                    )}
                                </>
                            )}
                            <Text style={styles.label}>Started month</Text>
                            <BillStartMonth value={form.start} onChange={form.chooseStart} />
                            <Text style={styles.label}>Monthly due day</Text>
                            <EntrySelect label="Monthly due day" value={form.day} onChange={form.setDay} options={dueDays} />
                            {!plan && form.start <= form.currentMonth && (
                                <>
                                    <Pressable
                                        accessibilityRole="checkbox"
                                        accessibilityLabel="Already paid through this month"
                                        accessibilityState={{checked: form.alreadyPaid}}
                                        onPress={() => form.setAlreadyPaid(!form.alreadyPaid)}
                                        style={styles.check}
                                    >
                                        <View style={[styles.checkBox, form.alreadyPaid && styles.checked]}>
                                            {form.alreadyPaid && (
                                                <Image source={require("@/assets/images/icons/check.svg")} style={styles.smallIcon} tintColor={colors.onPrimary} />
                                            )}
                                        </View>
                                        <Text style={styles.label}>Already paid through this month</Text>
                                    </Pressable>
                                    {form.alreadyPaid && (
                                        <Text style={styles.note}>
                                            Scheduled months through {FormatUtil.formatMonth(form.currentMonth)} will be marked paid without deducting from an account.
                                        </Text>
                                    )}
                                </>
                            )}
                            {plan && (
                                <Text style={styles.note}>
                                    Amount and due-day changes apply to future months with no payments.
                                </Text>
                            )}
                        </>
                    )}
                    <Pressable
                        accessibilityRole="button"
                        style={[styles.save, disabled && {opacity: 0.65}]}
                        disabled={disabled}
                        onPress={() => void save(form.submit, form.destinationMonth)}
                    >
                        <Text style={styles.saveLabel}>
                            {saving ? "Saving…" : payment ? "Confirm payment" : plan ? "Save bill" : "Add bill"}
                        </Text>
                    </Pressable>
                </>
            )}
            {plan && (
                <Pressable
                    accessibilityRole="button"
                    disabled={saving}
                    style={styles.deleteLink}
                    onPress={() => {
                        Keyboard.dismiss();
                        setConfirmingDelete(true);
                    }}
                >
                    <Text style={styles.error}>Delete bill</Text>
                </Pressable>
            )}
        </>
    );
}
