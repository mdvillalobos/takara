import {StyleSheet, View, type DimensionValue} from "react-native";
import {colors, radius} from "@/styles/theme";

type Props = {width?: DimensionValue; height?: number; label?: string};

export function Skeleton({width = "100%", height = 14, label = "Loading"}: Props) {
    return <View accessible accessibilityLabel={label} accessibilityState={{busy: true}}
        style={[styles.line, {width, height}]} />;
}

export function SkeletonRows({count = 2, label = "Loading records"}: {count?: number; label?: string}) {
    return (
        <View accessible accessibilityLabel={label} accessibilityState={{busy: true}} style={styles.list}>
            {Array.from({length: count}, (_, index) => (
                <View key={index} style={styles.row} aria-hidden>
                    <View style={styles.icon} />
                    <View style={styles.copy}>
                        <View style={[styles.line, styles.title]} />
                        <View style={[styles.line, styles.detail]} />
                    </View>
                </View>
            ))}
        </View>
    );
}

export function FormSkeleton() {
    return (
        <View accessible accessibilityLabel="Loading form fields" accessibilityState={{busy: true}} style={styles.list}>
            {[0, 1, 2].map(index => (
                <View key={index} aria-hidden style={styles.fields}>
                    <View style={[styles.line, styles.fieldLabel]} />
                    <View style={styles.input} />
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    fields: {gap: 5},
    fieldLabel: {width: 86, height: 11},
    input: {height: 42, borderRadius: radius.sm, backgroundColor: colors.surfaceInset},
    list: {gap: 10},
    row: {flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 62, borderRadius: radius.lg, backgroundColor: colors.surfaceElevated},
    icon: {width: 28, height: 28, borderRadius: radius.xs, backgroundColor: colors.surfaceRaised},
    copy: {flex: 1, gap: 7},
    line: {borderRadius: radius.xs, maxWidth: "100%", backgroundColor: colors.surfaceRaised},
    title: {height: 12, width: "60%"},
    detail: {height: 9, width: "36%"},
});
