import {useRef, useState, type ComponentRef} from "react";
import {Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import Animated, {useReducedMotion} from "react-native-reanimated";
import {Image} from "expo-image";
import * as SplashScreen from "expo-splash-screen";
import {useOnboarding} from "@/hooks/useOnboarding";
import {colors} from "@/styles/theme";
import {onboardingMotion, styles} from "@/styles/onboarding";

const ActionButton = ({label, onPress, muted, busy, large}: { label: string; onPress: () => void; muted?: boolean; busy?: boolean; large?: boolean; }) => (
    <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{busy, disabled: busy}}
        disabled={busy}
        onPress={onPress}
        style={({pressed}) => [styles.button, large && styles.largeButton, muted && styles.mutedButton, pressed && styles.pressedButton]}
    >
        <Text style={[styles.buttonLabel, muted && styles.mutedButtonLabel]}>{label}</Text>

        <Image
            source={require("../../assets/images/icons/arrow-right.svg")}
            style={styles.arrow}
            tintColor={muted ? colors.onPrimaryDisabled : colors.primaryDeep}
        />
    </Pressable>
);

const OnboardingScreen = ()=> {
    const saveName = useOnboarding();
    const reduced = useReducedMotion();
    const saving = useRef(false);
    const input = useRef<ComponentRef<typeof TextInput>>(null);

    const [ enteringName, setEnteringName ] = useState(false);
    const [ name, setName ] = useState("");
    const [ error, setError ] = useState("");
    const [ busy, setBusy ] = useState(false);
    const [ focused, setFocused ] = useState(false);

    const compact = useWindowDimensions().width <= 390;
    const trimmed = name.trim();

    const submit = async () => {
        if (saving.current) return;

        if (!trimmed) {
            setError("Enter a name to continue.");
            input.current?.focus();
            return;
        }

        saving.current = true;
        setBusy(true);
        Keyboard.dismiss();

        try {
            await saveName(trimmed);
        } catch {
            saving.current = false;
            setBusy(false);
            setError("Could not save your name. Please try again.");
        }
    };

    return (
        <SafeAreaView style={styles.screen} onLayout={SplashScreen.hide}>
            {enteringName ? (
                <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.form, compact && styles.compactForm]}>
                        <Animated.Text accessibilityRole="header" style={[styles.heading, compact && styles.compactHeading, !reduced && onboardingMotion.content]}>
                            What should we{"\n"}call <Text style={styles.green}>you?</Text>
                        </Animated.Text>

                        <Animated.Text style={[styles.label, !reduced && [onboardingMotion.content, {animationDelay: 120}]]}>
                            Your name
                        </Animated.Text>

                        <Animated.View style={[styles.inputWrap, focused && styles.focused, !reduced && [onboardingMotion.content, {animationDelay: 180}]]}>
                            <TextInput
                                ref={input}
                                accessibilityLabel="Your name"
                                style={styles.input}
                                placeholder="e.g. Kai"
                                placeholderTextColor={colors.textMuted}
                                selectionColor={colors.onGreen}
                                underlineColorAndroid={colors.transparent}
                                value={name}
                                maxLength={32}
                                editable={!busy}
                                autoComplete="given-name"
                                autoCapitalize="words"
                                autoCorrect={false}
                                returnKeyType="done"
                                onSubmitEditing={submit}
                                onFocus={() => setFocused(true)}
                                onBlur={() => setFocused(false)}
                                onChangeText={value => {
                                    setName(value);
                                    setError("");
                                }}
                            />

                            {!!trimmed &&
                                <Image
                                    source={require("../../assets/images/icons/check.svg")}
                                    style={styles.check}
                                    tintColor={colors.onGreen}/>
                            }
                        </Animated.View>

                        <Animated.Text
                            accessibilityLiveRegion="polite"
                            style={[styles.hint, error && styles.error, !reduced && [onboardingMotion.content, {animationDelay: 240, animationDuration: 420}]]}
                        >
                            {error || "A first name or nickname is perfect."}
                        </Animated.Text>

                        <Animated.View style={!reduced && [onboardingMotion.content, {animationDelay: 300}]}>
                            <ActionButton
                                label={busy ? "Saving…" : "Continue"}
                                muted={!trimmed || busy}
                                busy={busy}
                                onPress={submit}
                            />
                        </Animated.View>
                    </ScrollView>
                </KeyboardAvoidingView>
            ) : (
                <ScrollView contentContainerStyle={[styles.landing, compact && styles.compactLanding]}>
                    <Animated.View style={[styles.art, compact && styles.compactArt, !reduced && onboardingMotion.artwork]}>
                        <Animated.View style={!reduced && onboardingMotion.float}>
                            <Image
                                source={require("../../assets/images/icons/takara.svg")}
                                contentFit="contain"
                                style={compact ? styles.compactLogo : styles.logo}
                            />
                        </Animated.View>

                        <Animated.View style={[styles.shadow, !reduced && onboardingMotion.shadow]}/>
                    </Animated.View>

                    <Animated.View style={!reduced && [onboardingMotion.content, {animationDelay: 140}]}>
                        <Text accessibilityRole="header" style={[styles.title, compact && styles.compactTitle]}>Welcome to</Text>
                        <Text style={[styles.brand, compact && styles.compactBrand]}>Takara</Text>
                    </Animated.View>

                    <Animated.Text style={[styles.copy, !reduced && [onboardingMotion.content, {animationDelay: 220}]]}>
                        Keep track of your money.{"\n"}Make room for what matters.
                    </Animated.Text>

                    <Animated.View style={!reduced && [onboardingMotion.content, {animationDelay: 300}]}>
                        <ActionButton label="Get started" large onPress={() => setEnteringName(true)}/>
                    </Animated.View>

                    <Animated.Text style={[styles.note, !reduced && [onboardingMotion.content, {animationDelay: 360, animationDuration: 420}]]}>
                        Your money. Your pace.
                    </Animated.Text>
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

export default OnboardingScreen
