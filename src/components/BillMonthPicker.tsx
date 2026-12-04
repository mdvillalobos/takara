import {useState} from "react";
import {Pressable, StyleSheet, Text, View} from "react-native";
import {colors, fonts, radius} from "@/styles/theme";
import {FormatUtil} from "@/utils/formatUtil";

const months = Array.from({length: 12}, (_, i) =>
    new Intl.DateTimeFormat("en-PH", {month: "short"}).format(new Date(2020, i, 1)),
);

export default function BillMonthPicker({value, onChange}: { value: string; onChange: (month: string) => void }) {
    const [year, setYear] = useState(Number(value.slice(0, 4)));
    return (
        <View style={styles.wrap}>
            <View style={styles.year}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Previous year"
                    disabled={year <= 1}
                    onPress={() => setYear(year - 1)}
                    style={styles.arrow}
                >
                    <Text style={styles.label}>‹</Text>
                </Pressable>
                <Text style={styles.title}>{year}</Text>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next year"
                    disabled={year >= 9999}
                    onPress={() => setYear(year + 1)}
                    style={styles.arrow}
                >
                    <Text style={styles.label}>›</Text>
                </Pressable>
            </View>
            <View style={styles.grid}>
                {months.map((label, index) => {
                    const month = String(year).padStart(4, "0") + "-" + String(index + 1).padStart(2, "0");
                    return (
                        <Pressable
                            key={month}
                            accessibilityRole="button"
                            accessibilityLabel={FormatUtil.formatMonth(month)}
                            accessibilityState={{selected: month === value}}
                            style={[styles.month, month === value && styles.selected]}
                            onPress={() => onChange(month)}
                        >
                            <Text style={styles.label}>{label}</Text>
                        </Pressable>
                    );
                })}
            </View>
            <Pressable
                accessibilityRole="button"
                style={styles.today}
                onPress={() => onChange(FormatUtil.localDate().slice(0, 7))}
            >
                <Text style={[styles.label, {color: colors.onGreen}]}>This month</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {gap: 16},
    year: {flexDirection: "row", justifyContent: "space-between", alignItems: "center"},
    title: {fontFamily: fonts.display, fontSize: 25, color: colors.text},
    label: {fontFamily: fonts.extraBold, color: colors.text, fontSize: 14},
    grid: {flexDirection: "row", flexWrap: "wrap", gap: 9},
    arrow: {
        backgroundColor: colors.surfaceRaised,
        padding: 10,
        borderRadius: radius.sm,
        minWidth: 40,
        alignItems: "center",
        boxShadow: `0 3px 0 ${colors.shadowRaised}`,
    },
    month: {
        flexBasis: "30%",
        flexGrow: 1,
        alignItems: "center",
        padding: 12,
        borderRadius: radius.sm,
        backgroundColor: colors.surfaceRaised,
        boxShadow: `0 3px 0 ${colors.shadowRaised}`,
    },
    selected: {backgroundColor: colors.primary, boxShadow: `0 3px 0 ${colors.primaryDark}`},
    today: {borderRadius: radius.sm, alignItems: "center", padding: 12, backgroundColor: colors.surfaceInset},
});
