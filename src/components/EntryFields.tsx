import {useCallback, useEffect, useRef, useState, type ComponentRef, type CSSProperties} from "react";
import {Animated, BackHandler, Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Image} from "expo-image";
import {DateTimePicker} from "@expo/ui/community/datetime-picker";
import {colors, fonts, radius} from "@/styles/theme";
import {FormatUtil} from "@/utils/formatUtil";
import {entryStyles as styles} from "@/styles/entry";
import {usePopupSlide} from "@/hooks/usePopupSlide";
import {DropdownLayer} from "@/components/DropdownLayer";

type SelectOption<T> = {
    value: T;
    label: string
};

type SelectProps<T> = {
    label: string;
    value: T | undefined;
    options: readonly SelectOption<T>[];
    onChange: (value: T) => void
};

type Anchor = ComponentRef<typeof View>;

const webInput: CSSProperties = {
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
    height: 42,
    padding: "8px 11px",
    background:
    colors.surfaceInset,
    border: 0,
    borderRadius: radius.sm,
    color: colors.text,
    fontFamily:
    fonts.bold,
    fontSize: 14,
    colorScheme: "dark",
};


function SelectMenu<T extends string | number>({label, options, value, onChange, anchor, onClose}: SelectProps<T> & {
    anchor: Anchor; onClose: () => void;
}) {
    const container = useRef<Anchor>(null);
    const optionRefs = useRef<(Anchor | null)[]>([]);
    const [position, setPosition] = useState<{left: number; top?: number; bottom?: number; width: number; maxHeight: number}>();
    const {progress, leaving, dismiss} = usePopupSlide();
    const close = useCallback(() => dismiss(onClose), [dismiss, onClose]);
    const insets = useSafeAreaInsets();
    const frame = useRef<number | undefined>(undefined);
    const place = useCallback(() => {
        const layer = container.current?.getBoundingClientRect();
        const field = anchor.getBoundingClientRect();
        if (!layer?.height || !field.width || !field.height) return;
        const gap = 6;
        const top = field.top - layer.top;
        const bottom = field.bottom - layer.top;
        const above = top - gap - insets.top - 8;
        const below = layer.height - bottom - gap - insets.bottom - 8;
        const openAbove = below < Math.min(260, options.length * 44 + 8) && above > below;
        const width = Math.min(field.width, layer.width - insets.left - insets.right - 16);
        const left = Math.max(insets.left + 8, Math.min(field.left - layer.left, layer.width - insets.right - width - 8));
        const next = {
            width, left, maxHeight: Math.max(0, Math.min(260, openAbove ? above : below)),
            top: openAbove ? undefined : bottom + gap,
            bottom: openAbove ? layer.height - top + gap : undefined,
        };
        setPosition(old => old?.top === next.top && old?.bottom === next.bottom && old?.width === width &&
            old?.left === left && old?.maxHeight === next.maxHeight ? old : next);
    }, [anchor, insets, options.length]);

    // The trigger can still be moving with the sheet or keyboard after its layout event.
    const followLayout = useCallback(() => {
        if (frame.current !== undefined) cancelAnimationFrame(frame.current);
        const until = performance.now() + 350;
        const follow = () => {
            place();
            frame.current = performance.now() < until ? requestAnimationFrame(follow) : undefined;
        };
        follow();
    }, [place]);
    useEffect(() => () => {
        if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    }, []);

    const selectedIndex = Math.max(0, options.findIndex(option => option.value === value));
    const positioned = !!position;
    useEffect(() => {
        if (Platform.OS === "web" && positioned) optionRefs.current[selectedIndex]?.focus();
    }, [positioned, selectedIndex]);

    useEffect(() => {
        if (Platform.OS !== "web") {
            const keyboard = Keyboard.addListener("keyboardDidHide", followLayout);
            const back = Platform.OS === "android" && BackHandler.addEventListener("hardwareBackPress", () => {
                close();
                return true;
            });
            return () => { keyboard.remove(); if (back) back.remove(); };
        }
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                close();
                return;
            }
            const radios = optionRefs.current;
            const index = radios.findIndex(option => Object.is(option, document.activeElement));
            if (index < 0) return;
            const next = {ArrowDown: (index + 1) % radios.length, ArrowUp: (index + radios.length - 1) % radios.length,
                Home: 0, End: radios.length - 1};
            if (!Object.hasOwn(next, event.key)) return;
            event.preventDefault();
            radios[next[event.key as keyof typeof next]]?.focus();
        };
        window.addEventListener("keydown", onKey, true);
        window.addEventListener("resize", followLayout);
        window.addEventListener("scroll", place, true);
        return () => {
            window.removeEventListener("keydown", onKey, true);
            window.removeEventListener("resize", followLayout);
            window.removeEventListener("scroll", place, true);
        };
    }, [place, followLayout, close]);

    const menu = (
            <View ref={container} collapsable={false} onLayout={followLayout} style={styles.menuLayer}>
                <Pressable accessible={false} tabIndex={-1} style={StyleSheet.absoluteFill} onPress={close}/>
                {position && (
                    <Animated.View accessibilityViewIsModal pointerEvents={leaving ? "none" : "auto"}
                        style={[styles.menu, position, {opacity: progress, transform: [{translateY: progress.interpolate({
                            inputRange: [0, 1], outputRange: [position.bottom === undefined ? 4 : -4, 0],
                        })}]}]}>
                        <ScrollView accessibilityRole="radiogroup" accessibilityLabel={label} keyboardShouldPersistTaps="handled">
                            {options.map((option, index) => (
                                <Pressable key={option.value} ref={node => { optionRefs.current[index] = node; }} accessibilityRole="radio"
                                    accessibilityLabel={option.label} accessibilityState={{checked: option.value === value}}
                                    style={[styles.option, option.value === value && styles.selectedOption]}
                                    onPress={() => dismiss(() => { onChange(option.value); onClose(); })}>
                                    <Text style={styles.optionText}>{option.label}</Text>
                                    {option.value === value && <Image source={require("@/assets/images/icons/check.svg")}
                                        tintColor={colors.onGreen} style={styles.smallIcon}/>}
                                </Pressable>
                            ))}
                        </ScrollView>
                    </Animated.View>
                )}
            </View>
    );
    if (Platform.OS !== "web") return <DropdownLayer>{menu}</DropdownLayer>;
    return <Modal transparent animationType="none" visible onRequestClose={close} onShow={followLayout}>{menu}</Modal>;
}

export function EntrySelect<T extends string | number>(props: SelectProps<T> & {
    compact?: boolean;
    disabled?: boolean;
}) {
    const {compact, disabled} = props;
    const trigger = useRef<Anchor>(null);
    const [anchor, setAnchor] = useState<Anchor | null>(null);
    const selected = props.options.find(option => option.value === props.value);
    const close = useCallback(() => {
        setAnchor(null);
        if (Platform.OS === "web") trigger.current?.focus();
    }, []);
    return (
        <>
            <Pressable ref={trigger} collapsable={false} accessibilityRole="button" accessibilityLabel={props.label}
                accessibilityValue={{text: selected?.label}} accessibilityState={{expanded: !!anchor, disabled}}
                disabled={disabled} style={[styles.select, compact && styles.compactSelect, disabled && styles.disabledSelect]}
                onPress={() => { Keyboard.dismiss(); setAnchor(trigger.current); }}>
                <Text style={[styles.optionText, compact && styles.compactSelectText]} numberOfLines={1}>{selected?.label ?? "Select an option"}</Text>
                <Image source={require("@/assets/images/icons/chevron-down.svg")} tintColor={colors.textSecondary} style={compact ? styles.compactChevron : styles.smallIcon}/>
            </Pressable>
            {anchor && <SelectMenu {...props} anchor={anchor} onClose={close}/>}
        </>
    );
}

export function EntryDate({label, value, onChange, allowFuture = false}: {
    label: string;
    value: string;
    allowFuture?: boolean;
    onChange: (date: string) => void
}) {
    const [open, setOpen] = useState(false);
    const today = new Date();
    if (Platform.OS === "web") return <input aria-label={label} type="date" style={webInput} value={value}
                                             max={allowFuture ? undefined : FormatUtil.localDate(today)} onChange={event => onChange(event.target.value)}/>;
    const picker = <DateTimePicker value={new Date(value + "T12:00:00")} mode="date" maximumDate={allowFuture ? undefined : today}
                                   themeVariant="dark" accentColor={colors.onGreen} onDismiss={() => setOpen(false)}
                                   onValueChange={(_, date) => {
                                       setOpen(false);
                                       onChange(FormatUtil.localDate(date));
                                   }}/>;
    if (Platform.OS === "ios") return picker;
    return <>
        <Pressable accessibilityRole="button" accessibilityLabel={label + ", " + value} onPress={() => setOpen(true)}
                   style={{
                       backgroundColor: colors.surfaceInset,
                       borderRadius: radius.sm,
                       minHeight: 42,
                       paddingHorizontal: 11,
                       justifyContent: "center"
                   }}>
            <Text style={{color: colors.text, fontFamily: fonts.bold}}>{value}</Text>
        </Pressable>
        {open && picker}
    </>;
}
