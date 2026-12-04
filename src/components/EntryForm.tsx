import AmountInput from "@/components/AmountInput";
import {type ReactNode} from "react";
import {Pressable, Text, TextInput, View} from "react-native";
import {Image} from "expo-image";
import {EntryDate, EntrySelect} from "@/components/EntryFields";
import {cashActions, debtActions, directionOptions, entryFields, expenseCategories} from "@/constance/entryData";
import {bankTypeOptions, interestFrequencies, interestRatePeriodOptions} from "@/constance/bankList";
import {colors, fonts} from "@/styles/theme";
import {useEntryForm} from "@/hooks/useEntryForm";
import {entryStyles as styles} from "@/styles/entry";
import {FormatUtil} from "@/utils/formatUtil";
import {EntryFormProps} from "@/types/entryFormsTypes";

const Field = ({label, children, inRow}: {label: string; children: ReactNode; inRow?: boolean}) => (
    <View style={[styles.field, inRow && styles.rowField]}>
        <Text style={styles.label}>{label}</Text>
        {children}
    </View>
);

const EntryForm = (props: EntryFormProps) => {
    const {kind, accounts, account, debt, transaction, saving} = props;
    const {draft, destinations, destination, updateField, updateAmount, accountNameOptions, updateAccountType, updateDebtAction, increasing, message, remaining, creditFrequency, estimatedInterest, save} = useEntryForm(props);
    const checkboxField = kind === "debt" ? "openingAlreadyRecorded" : "counted";
    const checkboxLabel = kind === "debt" ? "Already deducted from account" : "Count toward allowance";
    const fields = entryFields[kind];
    const movingMoney = kind === "moveMoney";
    const transferring = movingMoney && draft.cashAction === "transfer";
    const outgoing = movingMoney && draft.cashAction !== "deposit";
    const missingDestination = transferring && !destination;
    const amountLabel = debt ? "Amount" : kind === "account" && account ? "Current balance" : fields.amount;
    const receivesMoney = kind === "debt" ? draft.direction === "i_owe"
        : debt && (increasing ? debt.direction === "i_owe" : debt.direction === "owed_to_me");
    const bankLabel = kind === "allowance" ? "Deposited into" : receivesMoney ? "Received into" : "Paid from";
    const entered = Number.isFinite(draft.amount) ? draft.amount : 0;
    const projected = movingMoney ? (account?.balanceCentavos ?? 0) + (outgoing ? -entered : entered)
        : increasing ? remaining + entered : remaining - entered;
    const projectionLabel = movingMoney ? "Balance after " + draft.cashAction
        : increasing ? "New remaining balance" : "Remaining after payment";
    const isTransaction = kind === "expense" || kind === "allowance" || kind === "payment";
    const categoryOptions = transaction?.category && !expenseCategories.some(item => item.value === transaction.category)
        ? [...expenseCategories, {value: transaction.category, label: transaction.category}]
        : expenseCategories;

    return (
        <>
            <AmountInput label={amountLabel} value={draft.amountText} onChange={updateAmount}
                signed={kind==="account"} note={movingMoney ? account?.accountName : undefined}/>

            {movingMoney && (
                <Field label="Action">
                    <EntrySelect label="Action" options={cashActions} value={draft.cashAction}
                        onChange={value => updateField("cashAction", value)}/>
                </Field>
            )}

            {transferring && (
                <Field label="Transfer to">
                    {destinations.length ? (
                        <EntrySelect
                            label="Transfer to"
                            options={destinations.map(bank => ({label: bank.accountName, value: bank.id}))}
                            value={destination?.id}
                            onChange={value => updateField("destinationAccountId", value)}
                        />
                    ) : <Text accessibilityRole="alert" style={styles.error}>Add another account to make a transfer.</Text>}
                </Field>
            )}

            {debt && (
                <Field label="Action">
                    <EntrySelect label="Action" value={draft.debtAction} options={debtActions} onChange={updateDebtAction}/>
                </Field>
            )}

            {kind === "account" && (
                <>
                    <Field label="Account type">
                        <EntrySelect label="Account type" options={bankTypeOptions} value={draft.accountType} onChange={updateAccountType}/>
                    </Field>
                    <Field label={fields.name}>
                        <EntrySelect label={fields.name} options={accountNameOptions} value={draft.name}
                            onChange={name => updateField("name", name)}/>
                    </Field>
                    <Field label="Rate period">
                        <EntrySelect label="Rate period" options={interestRatePeriodOptions} value={draft.interestRatePeriod}
                            onChange={value => updateField("interestRatePeriod", value)}/>
                    </Field>
                    {!!draft.interestRatePeriod && (
                        <>
                            <Field label="Interest rate (%)">
                                <TextInput accessibilityLabel="Interest rate (%)" style={styles.input}
                                    keyboardType="decimal-pad" placeholder="e.g. 3.75" placeholderTextColor={colors.textMuted}
                                    value={draft.interestRateText} onChangeText={value => updateField("interestRateText", value)}/>
                            </Field>
                            <Field label="Credit frequency">
                                <EntrySelect label="Credit frequency" options={interestFrequencies} value={creditFrequency}
                                    onChange={value => updateField("interestCreditFrequency", value)}/>
                            </Field>
                            {estimatedInterest !== null && (
                                <Text style={styles.note}>Estimated {creditFrequency} credit · ₱{FormatUtil.formatAmount(estimatedInterest / 100)}</Text>
                            )}
                        </>
                    )}
                </>
            )}

            {!!fields.name && kind !== "account" && (
                <Field label={fields.name}>
                    <TextInput
                        accessibilityLabel={fields.name}
                        style={styles.input}
                        placeholder={fields.placeholder}
                        placeholderTextColor={colors.textMuted}
                        value={draft.name}
                        onChangeText={value => updateField("name", value)}
                    />
                </Field>
            )}

            {kind === "debt" && (
                <>
                    <Field label="Direction">
                        <EntrySelect
                            label="Direction"
                            options={directionOptions}
                            value={draft.direction}
                            onChange={value => updateField("direction", value)}
                        />
                    </Field>
                </>
            )}

            {(isTransaction || kind === "debt") && (
                <Field label={bankLabel}>
                    <EntrySelect
                        label={bankLabel}
                        options={accounts.map(bank => ({label: bank.accountName, value: bank.id}))}
                        value={draft.bankId}
                        onChange={value => updateField("bankId", value)}
                    />
                </Field>
            )}
            {(kind === "expense" || kind === "payment") && (
                    <View style={styles.fields}>
                        {kind === "expense" && (
                            <Field label="Category" inRow>
                                <EntrySelect
                                    label="Category"
                                    disabled={transaction?.billPeriodId != null} options={categoryOptions}
                                    value={draft.category}
                                    onChange={value => updateField("category", value)}
                                />
                            </Field>
                        )}
                        <Field label="Date" inRow>
                            <EntryDate label="Date" value={draft.date} onChange={value => updateField("date", value)}/>
                        </Field>
                    </View>
            )}
            {(debt || movingMoney) && (
                <View style={styles.projectionRow}>
                    <Text style={styles.label}>{projectionLabel}</Text>
                    <Text accessibilityLiveRegion="polite" style={[styles.projectionAmount, {color: increasing || outgoing ? colors.accentRed : colors.onGreen}]}>
                        <Text style={{fontFamily: fonts.black}}>₱</Text>
                        {Number.isSafeInteger(projected)
                            ? FormatUtil.formatAmount(projected / 100)
                            : "—"
                        }
                    </Text>
                </View>
            )}
            {(kind === "expense" || kind === "debt") && (
                <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel={checkboxLabel}
                    accessibilityHint={kind === "debt" ? "Record the debt without changing the selected account balance." : undefined}
                    accessibilityState={{checked: draft[checkboxField]}}
                    onPress={() => updateField(checkboxField, !draft[checkboxField])}
                    style={styles.check}
                >
                    <View style={[styles.checkBox, draft[checkboxField] && styles.checked]}>
                        {draft[checkboxField] && (
                            <Image source={require("@/assets/images/icons/check.svg")} style={styles.smallIcon} tintColor={colors.onPrimary}/>
                        )}
                    </View>
                    <Text style={styles.label}>{checkboxLabel}</Text>
                </Pressable>
            )}

            {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
            <Pressable
                accessibilityRole="button"
                disabled={saving || missingDestination || (!!debt && !increasing && (remaining <= 0 || !accounts.length))}
                onPress={save}
                style={[styles.save, missingDestination && {opacity: 0.65}]}
            >
                <Image source={require("@/assets/images/icons/check.svg")} style={styles.smallIcon} tintColor={colors.onPrimary}/>
                <Text style={styles.saveLabel}>{saving ? "Saving…" : movingMoney ? "Confirm" : debt ? "Save update" : "Save " + kind}</Text>
            </Pressable>
        </>
    );
};

export default EntryForm;
