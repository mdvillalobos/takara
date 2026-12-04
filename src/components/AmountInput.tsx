import {useEffect, useRef, useState} from "react";
import {Platform, Text, TextInput, View, type TextInputChangeEvent} from "react-native";
import {entryStyles as styles} from "@/styles/entry";
import {colors} from "@/styles/theme";

type Props = {label: string; value: string; signed?: boolean; note?: string} & (
    | {editable?: true; onChange: (text: string) => string}
    | {editable: false; onChange?: never}
);
export default function AmountInput({label, value, onChange, signed, note, editable = true}: Props) {
    const lastSelection = useRef({start: 0, end: 0});
    const [selection, setSelection] = useState<{start: number; end: number}>();

    useEffect(() => {
        if (!selection) return;
        const frame = requestAnimationFrame(() => setSelection(undefined));
        return () => cancelAnimationFrame(frame);
    }, [selection]);

    const onAmountChange = (event: TextInputChangeEvent) => {
        if (!onChange) return;
        const {text} = event.nativeEvent;
        const previous = value;
        const formatted = onChange(text);
        if (formatted === text) return;

        // Keep the caret beside the same digit when commas move during a middle edit.
        const {start, end} = lastSelection.current;
        const suffix = previous.slice(end);
        const fallback = text.endsWith(suffix) ? text.length - suffix.length : start;
        const caret =
            (Platform.OS === "web" && event.target instanceof HTMLInputElement
                ? event.target.selectionStart
                : event.nativeEvent.selection?.end) ?? fallback;
        const digitsBeforeCaret = text.slice(0, caret).replaceAll(",", "").length;
        let offset = 0;
        let count = 0;
        while (offset < formatted.length && count < digitsBeforeCaret) {
            if (formatted[offset] !== ",") count++;
            offset++;
        }
        // Forward-delete over an automatic separator so the next Delete reaches a digit.
        if (
            formatted === previous &&
            previous[start] === "," &&
            text === previous.slice(0, start) + previous.slice(start + 1)
        ) {
            offset = start + 1;
        }
        setSelection({start: offset, end: offset});
    };

    return (
        <View style={styles.amountPanel}>
            <View style={styles.caption}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.tag}>PHP</Text>
            </View>
            <View style={styles.amountRow}>
                <Text style={styles.peso}>₱</Text>
                <TextInput
                    accessibilityLabel={label}
                    editable={editable}
                    accessibilityState={{disabled: !editable}}
                    value={value}
                    onChange={onAmountChange}
                    selection={selection}
                    onSelectionChange={event => {
                        lastSelection.current = event.nativeEvent.selection;
                    }}
                    style={styles.amount}
                    keyboardType={signed ? "numbers-and-punctuation" : "decimal-pad"}
                    placeholder="0.00"
                    placeholderTextColor={colors.textMuted}
                />
            </View>
            {note && <Text style={styles.note}>{note}</Text>}
        </View>
    );
}
