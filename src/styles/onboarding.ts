import {StyleSheet} from "react-native";
import {css, cubicBezier} from "react-native-reanimated";
import {colors, fonts, radius} from "@/styles/theme";

export const onboardingMotion = css.create({
    artwork: {
        animationName: {
            from: {opacity: 0, transform: [{translateY: 16}, {scale: 0.88}]},
            "75%": {opacity: 1, transform: [{translateY: -3}, {scale: 1.02}]},
            to: {opacity: 1, transform: [{translateY: 0}, {scale: 1}]},
        },
        animationDuration: 700,
        animationTimingFunction: cubicBezier(0.2, 0.8, 0.25, 1),
        animationFillMode: "backwards",
    },
    content: {
        animationName: {
            from: {opacity: 0, transform: [{translateY: 12}]},
            to: {opacity: 1, transform: [{translateY: 0}]},
        },
        animationDuration: 480,
        animationTimingFunction: "ease-out",
        animationFillMode: "backwards",
    },
    float: {
        animationName: {
            from: {transform: [{translateY: 0}, {rotate: "-3deg"}]},
            to: {transform: [{translateY: -10}, {rotate: "2deg"}]},
        },
        animationDuration: 1800, animationDirection: "alternate", animationIterationCount: "infinite",
        animationDelay: 700, animationFillMode: "backwards", animationTimingFunction: "ease-in-out",
    },
    shadow: {
        animationName: {
            from: {opacity: 0.65, transform: [{scaleX: 1}]},
            to: {opacity: 0.4, transform: [{scaleX: 0.8}]},
        },
        animationDuration: 1800, animationDirection: "alternate", animationIterationCount: "infinite",
        animationDelay: 700, animationFillMode: "backwards", animationTimingFunction: "ease-in-out",
    },
});

export const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.background
    },
    landing: {
        width: "100%",
        maxWidth: 520,
        alignSelf: "center",
        flexGrow: 1,
        paddingHorizontal: 26,
        paddingTop: 24,
        paddingBottom: 30
    },
    compactLanding: {
        paddingHorizontal: 22,
        paddingTop: 18,
        paddingBottom: 25
    },
    art: {
        flexGrow: 1,
        minHeight: 220,
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 12
    },
    compactArt: {
        minHeight: 190
    },
    logo: {
        width: 130,
        height: 140
    },
    compactLogo: {
        width: 115,
        height: 125
    },
    shadow: {
        width: 82,
        height: 12,
        borderRadius: radius.ellipse,
        marginTop: 30,
        backgroundColor: colors.shadow,
        opacity: 0.65
    },

    title: {
        marginTop: 25,
        textAlign: "center",
        color: colors.text,
        fontFamily: fonts.display,
        fontSize: 38
    },

    compactTitle: {
        fontSize: 34
    },

    brand: {
        marginTop: 4,
        textAlign: "center",
        color: colors.onGreen,
        fontFamily: fonts.display,
        fontSize: 48
    },
    compactBrand: {
        fontSize: 44
    },
    copy: {
        marginTop: 18,
        textAlign: "center",
        fontSize: 14,
        lineHeight: 23,
        fontFamily: fonts.regular,
        color: colors.textSecondary
    },
    note: {
        marginTop: 19,
        textAlign: "center",
        fontFamily: fonts.bold,
        fontSize: 11,
        color: colors.textMuted
    },
    button: {
        marginTop: 30,
        minHeight: 48,
        borderRadius: radius.md,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        backgroundColor: colors.primary,
        boxShadow: `0 4px 0 ${colors.primaryDark}`,
    },

    largeButton: {
        minHeight: 54,
        marginTop: 34,
        borderRadius: radius.md
    },
    mutedButton: {
        backgroundColor: colors.primaryDisabled,
        boxShadow: `0 4px 0 ${colors.primaryDisabledShadow}`
    },

    pressedButton: {
        transform: [{translateY: 2}],
        boxShadow: `0 2px 0 ${colors.primaryDark}`
    },

    buttonLabel: {
        fontFamily: fonts.black,
        fontSize: 14,
        color: colors.primaryDeep
    },

    mutedButtonLabel: {
        color: colors.onPrimaryDisabled
    },
    arrow: {
        width: 18,
        height: 18
    },
    form: {
        width: "100%",
        maxWidth: 520,
        alignSelf: "center",
        flexGrow: 1,
        paddingHorizontal: 26,
        paddingTop: 64,
        paddingBottom: 34
    },
    compactForm: {
        paddingHorizontal: 22,
        paddingTop: 50,
        paddingBottom: 30
    },
    heading: {
        color: colors.text,
        fontFamily: fonts.display,
        fontSize: 34,
        lineHeight: 39
    },
    compactHeading: {
        fontSize: 31,
        lineHeight: 36
    },
    green: {
        color: colors.onGreen
    },
    label: {
        marginTop: 30,
        marginBottom: 9,
        marginLeft: 2,
        fontFamily: fonts.extraBold,
        fontSize: 12,
        color: colors.textSoft
    },
    inputWrap: {
        minHeight: 48,
        borderRadius: radius.md,
        outlineWidth: 0,
        outlineStyle: "solid",
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surfaceSelected,
        boxShadow: `0 2px 0 ${colors.shadow}`,
    },
    focused: {
        backgroundColor: colors.surfaceRaised,
        outlineWidth: 1,
        outlineColor: colors.text
    },
    input: {
        flex: 1,
        minHeight: 48,
        paddingVertical: 0,
        paddingLeft: 14,
        paddingRight: 38,
        borderRadius: radius.md,
        outlineStyle: "solid",
        outlineWidth: 0,
        fontFamily: fonts.bold,
        fontSize: 16,
        color: colors.text
    },
    check: {
        position: "absolute",
        right: 14,
        width: 16,
        height: 16,
        pointerEvents: "none"
    },
    hint: {
        marginTop: 12,
        marginLeft: 2,
        color: colors.textSecondary,
        fontFamily: fonts.regular,
        fontSize: 11,
        lineHeight: 17
    },
    error: {
        color: colors.accentRed
    },
    personalOverlay: {
        backgroundColor: colors.background
    },
    personalBody: {
        width: "100%",
        maxWidth: 520,
        alignSelf: "center",
        flex: 1,
        paddingHorizontal: 24,
        paddingBottom: 34,
        justifyContent: "center"
    },
    wordmark: {
        position: "absolute",
        top: 28,
        alignSelf: "center",
        flexDirection: "row",
        alignItems: "center",
        gap: 7
    },
    smallLogo: {
        width: 26,
        height: 29
    },
    smallBrand: {
        fontFamily: fonts.display,
        fontSize: 20,
        color: colors.text
    },
    message: {
        alignItems: "center"
    },
    welcome: {
        fontFamily: fonts.extraBold,
        fontSize: 21,
        color: colors.textSoft
    },
    nameClip: {
        alignSelf: "stretch",
        overflow: "hidden",
        paddingTop: 8,
        paddingBottom: 9
    },
    personalName: {
        color: colors.onGreen,
        textAlign: "center",
        fontFamily: fonts.display,
        letterSpacing: 0.2
    },
    track: {
        width: 76,
        height: 4,
        marginTop: 25,
        borderRadius: radius.xs,
        overflow: "hidden",
        backgroundColor: colors.surfaceSelected
    },
    fill: {
        width: "100%",
        height: "100%",
        borderRadius: radius.xs,
        backgroundColor: colors.accentAmber
    },
    tagline: {
        position: "absolute",
        bottom: 40,
        alignSelf: "center",
        fontFamily: fonts.medium,
        fontSize: 12,
        color: colors.textSecondary
    },
});
