import {tabletBreakpoint} from "@/hooks/usePageLayout";
import {FormSkeleton, SkeletonRows} from "@/components/Skeleton";
import BillEntry from "@/components/BillEntry";
import {useCallback, useState} from "react";
import {Animated, BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View} from "react-native";
import {Image} from "expo-image";
import {router, useFocusEffect, useLocalSearchParams, type Href} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import EntryForm from "@/components/EntryForm";
import {DropdownHost} from "@/components/DropdownLayer";
import {entryShortcuts, entryTitles, isDetailKind, type EntryKind} from "@/constance/entryData";
import {takaraCharacters} from "@/constance/takaraCharacters";
import {getBankGroup} from "@/constance/bankList";
import {colors} from "@/styles/theme";
import {useAccounts} from "@/hooks/useAccounts";
import SavedEntryForm from "@/components/SavedEntryForm";
import {entryStyles as styles} from "@/styles/entry";
import {usePopupSlide} from "@/hooks/usePopupSlide";
import {EntryFormProps} from "@/types/entryFormsTypes";

const closeEntry = () => router.canGoBack() ? router.back() : router.replace("/");

type EditorProps = {
    kind: Exclude<EntryKind, "quick">;
    recordId?: string;
    from?: string;
    saving: boolean;
    onSavingChange: (saving: boolean) => void;
    onOpen: (kind: EntryKind) => void;
    onClose: EntryFormProps["onClose"];
};

const Editor = ({kind, recordId, from, saving, onSavingChange, onOpen, onClose}: EditorProps) => {
    const needsAccounts = kind !== "billMonth" && kind !== "billManage" && kind !== "bill" && kind !== "account";
    const {accounts, loading, error} = useAccounts(needsAccounts);
    if (needsAccounts && loading) return kind === "switch" ? <SkeletonRows label="Loading accounts" /> : <FormSkeleton />;
    if (needsAccounts && error) return <Text accessibilityRole="alert" style={styles.error}>Could not load the saved data.</Text>;

    if (!accounts.length && (kind === "expense" || kind === "allowance" || kind === "switch" || kind === "debt" || kind === "payment" || kind === "moveMoney")) {
        return (
            <>
                <Text style={styles.note}>Add an account first, then start recording your money.</Text>
                <Pressable accessibilityRole="button" onPress={() => onOpen("account")} style={styles.save}>
                    <Text style={styles.saveLabel}>Add account</Text>
                </Pressable>
            </>
        );
    }

    const id = Number(recordId) || 0;
    if (kind === "bill" || kind === "billMonth" || kind === "billManage" || kind === "billPayment") {
        return <BillEntry kind={kind} id={id} accounts={accounts} saving={saving} onSavingChange={onSavingChange} onClose={onClose} onAddAccount={()=>onOpen("account")}/>;
    }
    if (kind === "switch") {
        return accounts.map(account => {
            const selected = account.id === id;
            return (
                <Pressable
                    key={account.id}
                    accessibilityRole="radio"
                    accessibilityState={{checked: selected}}
                    style={styles.bankChoice}
                    onPress={() => onClose({pathname: "/accounts", params: {accountId: account.id}})}
                >
                    <Image
                        source={takaraCharacters[account.accountType]}
                        contentFit="contain"
                        style={styles.mascot}
                    />

                    <View style={styles.bankCopy}>
                        <Text style={styles.tileLabel}>{account.accountName}</Text>
                        <Text style={styles.note}>{getBankGroup(account.accountType)?.name}</Text>
                    </View>

                    <Image
                        source={selected ? require("@/assets/images/icons/checked.svg") : require("@/assets/images/icons/chevron-right.svg")}
                        style={styles.smallIcon}
                        tintColor={selected ? colors.onGreen : colors.textSecondary}
                    />
                </Pressable>
            );
        });
    }

    const formProps = {accounts, from, saving, onSavingChange, onClose};
    if (kind === "moveMoney" || kind === "payment" || isDetailKind(kind) || (recordId && kind !== "debt")) {
        return <SavedEntryForm id={id} kind={kind} {...formProps}/>;
    }
    return <EntryForm kind={kind} {...formProps}/>;
};

const EntryPopup = ({kind, id, from}: {kind: EntryKind; id?: string; from?: string}) => {
    const editing = id && (kind === "bill" || kind === "account" || kind === "expense" || kind === "allowance");
    const heading = editing ? "Edit " + kind : entryTitles[kind];
    const insets = useSafeAreaInsets();
    const [saving, setSaving] = useState(false);
    const {progress, leaving, dismiss} = usePopupSlide();
    const {width, height} = useWindowDimensions();
    const isTablet = width - insets.left - insets.right >= tabletBreakpoint;
    const [sheetHeight, setSheetHeight] = useState(0);
    const travel = isTablet ? height : (sheetHeight || height) + Math.max(insets.bottom, 7);
    const close = useCallback((destination?: Href) => {
        Keyboard.dismiss();
        dismiss(() => destination ? router.dismissTo(destination) : closeEntry());
    }, [dismiss]);
    const open = (next: EntryKind) => dismiss(() => router.setParams({kind: next, id: ""}));

    useFocusEffect(useCallback(() => {
        if (Platform.OS === "android") {
            const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
                if (!saving) close();
                return true;
            });
            return () => subscription.remove();
        }
        if (Platform.OS !== "web") return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !event.defaultPrevented && !saving) close();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [saving, close]));

    return (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.veil}>
            <View style={[styles.popupArea, isTablet ? [styles.tabletPopup, {paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24}] : {paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 7)}]}>
                <Pressable
                    accessible={false}
                    tabIndex={-1}
                    disabled={saving || leaving}
                    onPress={() => close()}
                    style={StyleSheet.absoluteFill}
                />

                <Animated.View
                    accessibilityViewIsModal pointerEvents={leaving ? "none" : "auto"}
                    onLayout={event => setSheetHeight(event.nativeEvent.layout.height)}
                    style={[styles.sheet, isTablet ? (kind === "billMonth" ? styles.tabletMonthWidth : styles.tabletSheetWidth) : kind !== "billMonth" && styles.standardSheetWidth, {
                        transform: [{
                            translateY: progress.interpolate({inputRange: [0, 1], outputRange: [travel, 0]})
                        }]
                    }]}>
                    <View style={styles.heading}>
                        <Text accessibilityRole="header" style={styles.title}>{heading}</Text>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Close"
                            disabled={saving}
                            onPress={() => close()}
                            style={styles.close}
                        >
                            <Image
                                source={require("@/assets/images/icons/close.svg")}
                                style={styles.smallIcon}
                                tintColor={colors.text}
                            />
                        </Pressable>
                    </View>

                    <ScrollView keyboardShouldPersistTaps="handled" style={{flexGrow: 0}} contentContainerStyle={styles.form}>
                        {kind === "quick" ? (
                            <View style={styles.shortcutList}>
                                {entryShortcuts.map(item => (
                                    <Pressable
                                        key={item.kind}
                                        accessibilityRole="button"
                                        onPress={() => open(item.kind)}
                                        style={styles.shortcutRow}
                                    >
                                        <Image accessible={false} source={item.icon} contentFit="contain" style={styles.mascot}/>
                                        <Text style={styles.shortcutLabel}>{entryTitles[item.kind]}</Text>
                                        <Image accessible={false} source={require("@/assets/images/icons/chevron-right.svg")}
                                            style={styles.shortcutChevron} tintColor={colors.textSecondary}/>
                                    </Pressable>
                                ))}
                            </View>
                        ) : (
                            <Editor
                                key={kind + ":" + (id ?? "")}
                                kind={kind}
                                recordId={id}
                                from={from}
                                saving={saving}
                                onSavingChange={setSaving}
                                onOpen={open}
                                onClose={close}
                            />
                        )}
                    </ScrollView>
                </Animated.View>
            </View>
        </KeyboardAvoidingView>
    );
};

const EntryScreen = () => {
    const {kind: requested = "quick", id, from} = useLocalSearchParams<{kind?: string; id?: string; from?: string}>();
    const kind = Object.hasOwn(entryTitles, requested) ? requested as EntryKind : "quick";
    return <DropdownHost><EntryPopup key={kind + ":" + (id ?? "")} kind={kind} id={id} from={from}/></DropdownHost>;
};

export default EntryScreen;
