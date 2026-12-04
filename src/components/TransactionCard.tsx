import {Pressable, View, Text, StyleSheet} from "react-native";
import {router, usePathname} from "expo-router";
import {globalStyles} from "@/styles/global";
import {takaraCharacters} from "@/constance/takaraCharacters";
import type {Transaction} from "@/types/transactionTypes";
import {Image} from "expo-image";
import {colors, fonts, fontSize, radius} from "@/styles/theme";
import {FormatUtil} from "@/utils/formatUtil";

type TransactionCardProps = {
    transactionData: Transaction
}

const TransactionCard = ({ transactionData }: TransactionCardProps) => {
    const { category, accountName, amountCentavos, description, balanceDeltaCentavos, date, countsTowardAllowance } = transactionData

    const from = usePathname();
    const kind = transactionData.entryKind;

    return (
        <Pressable
            style={[globalStyles.container, style.record]}
            accessibilityRole="button"
            onPress={() => router.push({pathname: "/entry", params: {kind: "transaction", id: transactionData.id, from}})}>
            <Image
                source={takaraCharacters[transactionData.entryKind === "deposit" || transactionData.entryKind === "withdrawal" || transactionData.entryKind === "interest"
                    ? transactionData.accountType : category ?? "other"]}
                style={style.icon}
                contentFit="contain"
            />

            <View style={style.detailsWrap}>
                <Text style={style.name}>{kind === "debtOpening" ? "Debt opened · " : kind === "debtIncrease" ? "Debt added · " : ""}{description ?? (kind === "transfer" ? "Transfer" : kind)}</Text>
                <Text style={style.details}>
                    {accountName && accountName + " · "}{FormatUtil.formatDate(date)} {balanceDeltaCentavos === 0 && "· Already recorded"} {countsTowardAllowance ? '· Allowance' : null}
                </Text>
            </View>

            <View style={style.recordValueWrap}>
                <Text
                    style={[style.recordValue, {color: balanceDeltaCentavos === 0 ? colors.textMuted : balanceDeltaCentavos < 0 ? colors.accentRed : colors.onGreen}]}
                >
                    {balanceDeltaCentavos < 0 ? '- ' : balanceDeltaCentavos > 0 ? '+ ' : ''}₱{FormatUtil.formatAmount(amountCentavos / 100)}
                </Text>
            </View>
        </Pressable>
    )
}

export default TransactionCard;

const style = StyleSheet.create({
    record: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surfaceTinted,
        borderRadius: radius.xl,
        gap: 11,
    },

    icon: {
        width: 30,
        height: 32,
    },

    detailsWrap: {
        flex: 1,
        flexDirection: 'column',
        gap: 3
    },

    name: {
        fontSize: fontSize.lg,
        fontFamily: fonts.extraBold,
        color: colors.text,
    },

    details: {
        fontSize: fontSize.xs,
        fontFamily: fonts.extraBold,
        color: colors.textMuted,
    },

    recordValueWrap: {
        paddingVertical: 7,
        paddingHorizontal: 8,
        backgroundColor: colors.surfaceRaised,
        borderRadius: radius.md,
        boxShadow: `0 3px 0 ${colors.surfaceInset}`

    },

    recordValue: {
        color: colors.text,
        fontSize: fontSize.md,
        fontFamily: fonts.extraBold,
    }


})
