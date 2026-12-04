import {Pressable, StyleSheet, Text, View} from "react-native";
import {EntrySelect} from "@/components/EntryFields";
import {entryStyles} from "@/styles/entry";
import {colors, radius} from "@/styles/theme";

const monthFormat = new Intl.DateTimeFormat("en-PH", {month: "long", timeZone: "UTC"});
const months = Array.from({length: 12}, (_, index) => ({
    value: String(index + 1).padStart(2, "0"),
    label: monthFormat.format(Date.UTC(2000, index, 1)),
}));

export default function BillStartMonth({value, onChange}: {value: string; onChange: (month: string) => void}) {
    const [year, month] = value.split("-");
    const changeYear = (offset: number) => {
        onChange(String(Number(year) + offset).padStart(4, "0") + "-" + month);
    };

    return (
        <View style={entryStyles.fields}>
            <View style={entryStyles.field}>
                <EntrySelect label="Started month" value={month} options={months}
                    onChange={selected => onChange(year + "-" + selected)} />
            </View>
            <View style={styles.year}>
                <Pressable accessibilityRole="button" accessibilityLabel="Previous start year"
                    disabled={Number(year) <= 1} onPress={() => changeYear(-1)} style={styles.arrow}>
                    <Text style={entryStyles.optionText}>‹</Text>
                </Pressable>
                <Text style={entryStyles.optionText}>{year}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Next start year"
                    disabled={Number(year) >= 9999} onPress={() => changeYear(1)} style={styles.arrow}>
                    <Text style={entryStyles.optionText}>›</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    year: {
        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
        backgroundColor: colors.surfaceInset, borderRadius: radius.sm,
    },
    arrow: {minWidth: 40, minHeight: 42, alignItems: "center", justifyContent: "center"},
});
