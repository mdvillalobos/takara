import {Pressable, StyleSheet, Text, View} from "react-native";
import {Image} from "expo-image";
import type {ReactNode} from "react";
import {colors, fonts, fontSize, radius} from "@/styles/theme";
import {FormatUtil} from "@/utils/formatUtil";

type ProgressCardProps = {
    icon: ReactNode;
    name: string;
    description: string;
    statusLabel?: string;
    amountCentavos: number;
    paidValue: string;
    paidDescription: string;
    progressDetail: string;
    percent: number;
    tone: "red" | "green";
    buttonLabel: string;
    buttonIcon?: "payment" | "edit";
    onPress: () => void;
    expanded: boolean;
    onToggle: () => void;
};

const ProgressCard = ({
    icon, name, description, statusLabel, amountCentavos, paidValue, paidDescription, progressDetail, percent,
    tone, buttonLabel, buttonIcon = "payment", onPress, expanded, onToggle,
}: ProgressCardProps) => {
    const color = tone === "red" ? colors.accentRed : colors.onGreen;
    const amount = FormatUtil.formatAmount(amountCentavos / 100);

    return (
        <View style={[styles.card, expanded && styles.openCard, statusLabel && styles.stampedCard]}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${name}, ${description}, ${statusLabel ? statusLabel + ", " : ""}₱${amount}`}
                accessibilityState={{expanded}}
                style={styles.heading}
                onPress={onToggle}
            >
                {icon}

                <View style={styles.details}>
                    <Text style={styles.title}>{name}</Text>
                    <Text style={styles.meta}>{description}</Text>
                </View>

                <View style={styles.badge}>
                    <Text style={[styles.amount, {color}]}>₱{amount}</Text>
                </View>

                <Image
                    source={require('../../assets/images/icons/chevron-down.svg')}
                    style={[styles.chevron, expanded && styles.chevronUp]}
                    tintColor={colors.textSecondary}
                    contentFit="contain"
                />
            </Pressable>

            {statusLabel && (
                <View pointerEvents="none" aria-hidden style={[
                    styles.stamp,
                    {backgroundColor: color, boxShadow: `0 3px 0 ${tone === "red" ? colors.accentRedDark : colors.accentGreenDark}`},
                ]}>
                    <Text style={styles.stampText}>{statusLabel}</Text>
                </View>
            )}

            {expanded && (
                <View style={styles.body}>
                    <View style={styles.summary}>
                        <Text style={styles.meta}>
                            <Text style={styles.paid}>{paidValue}</Text>{" "}{paidDescription}
                        </Text>

                        <Text style={styles.meta}>{progressDetail}</Text>
                    </View>
                    <View
                        accessibilityRole="progressbar"
                        accessibilityLabel={`${name} progress`}
                        accessibilityValue={{min: 0, max: 100, now: percent}}
                        style={styles.track}
                    >
                        <View style={[styles.fill, {width: `${percent}%`, backgroundColor: color}]} />
                    </View>
                    <Pressable
                        accessibilityRole="button"
                        onPress={onPress}
                        style={[styles.paymentButton, {
                            backgroundColor: color,
                            boxShadow: `0 4px 0 ${tone === "red" ? colors.accentRedDark : colors.accentGreenDark}`,
                        }]}
                    >
                        <Image source={buttonIcon === "edit" ? require("@/assets/images/icons/pencil.svg") : require("@/assets/images/icons/payment.svg")} style={styles.chevron} tintColor={colors.textInverse} />
                        <Text style={styles.buttonLabel}>{buttonLabel}</Text>
                    </Pressable>
                </View>
            )}
        </View>
    )
}

export default ProgressCard;

const styles = StyleSheet.create({
    card: {
        borderRadius: radius.xl,
        backgroundColor: colors.surfaceSelected,
        boxShadow: `0 5px 0 ${colors.shadow}`,
    },
    stampedCard: {marginTop: 10},
    stamp: {
        position: "absolute", right: 14, top: -11, borderRadius: radius.xs,
        paddingHorizontal: 12, paddingVertical: 3, transform: [{rotate: "-6deg"}],
    },
    stampText: {fontFamily: fonts.display, fontSize: fontSize.md, color: colors.textInverse},
    openCard: {
        backgroundColor: colors.surfaceActive,
    },
    heading: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 66,
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 9,
    },
    details: {flex: 1, gap: 4},
    title: {fontFamily: fonts.extraBold, fontSize: fontSize.lg, color: colors.text},
    meta: {fontFamily: fonts.bold, fontSize: fontSize.xs, color: colors.textSecondary},
    badge: {
        paddingVertical: 8,
        paddingHorizontal: 10,
        backgroundColor: colors.surfaceRaised,
        borderRadius: radius.lg,
        boxShadow: `0 3px 0 ${colors.shadowRaised}`,
    },
    amount: {fontFamily: fonts.black, fontSize: fontSize.md},
    chevron: {width: 14, height: 14},
    chevronUp: {transform: [{rotate: '180deg'}]},
    body: {
        paddingHorizontal: 15,
        paddingBottom: 16,
    },
    summary: {flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8},
    paid: {fontFamily: fonts.black, color: colors.text},
    track: {marginTop: 8, height: 6, backgroundColor: colors.track, borderRadius: radius.full},
    fill: {height: '100%', borderRadius: radius.full},
    paymentButton: {
        marginTop: 16,
        minHeight: 40,
        borderRadius: radius.sm,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
    },
    buttonLabel: {fontFamily: fonts.black, fontSize: fontSize.md, color: colors.textInverse},
});
