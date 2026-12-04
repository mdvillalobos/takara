import {ErrorBoundary as RouterErrorBoundary, Stack, type ErrorBoundaryProps} from "expo-router";
import {useCallback, useEffect, useState} from "react";
import {Platform, View} from "react-native";
import * as SplashScreen from "expo-splash-screen";
import {useFonts} from "expo-font";
import {LilitaOne_400Regular} from "@expo-google-fonts/lilita-one";
import {
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black
} from "@expo-google-fonts/nunito";
import {SQLiteProvider} from "expo-sqlite";
import {initDatabase} from "@/databse/init";
import LaunchScreen from "@/components/LaunchScreen";
import {colors} from "@/styles/theme";
import {useAppSettings} from "@/hooks/useAppSettings";
import {useBillSchedule} from "@/hooks/useBills";
import {useInterestCredits} from "@/hooks/useInterestCredits";
import {OnboardingContext} from "@/hooks/useOnboarding";
import PersonalWelcome from "@/components/PersonalWelcome";

void SplashScreen.preventAutoHideAsync().catch(() => {});

// A departing browser document can briefly retain its SQLite file handle.
let retriedStorageOpen = false;

export function ErrorBoundary({error, retry}: ErrorBoundaryProps) {
    const storageBusy = Platform.OS === "web" && /createSyncAccessHandle|access handle.*open/i.test(error.message);
    useEffect(() => {
        SplashScreen.hide();
        if (!storageBusy || retriedStorageOpen) return;
        const timer = setTimeout(() => {
            retriedStorageOpen = true;
            void retry();
        }, 800);
        return () => clearTimeout(timer);
    }, [storageBusy, retry]);
    const message = storageBusy ? new Error("The local ledger is open in another page. Close other Takara tabs and tap Retry.") : error;
    return <RouterErrorBoundary error={message} retry={retry}/>;
}

const AppNavigator = ({hasProfile, saveDisplayName}: Pick<ReturnType<typeof useAppSettings>, "saveDisplayName"> & {hasProfile: boolean}) => {
    // Keep the cold-launch decision even after the profile write notifies SQLite subscribers.
    const [returning] = useState(hasProfile);
    const [newName, setNewName] = useState("");
    const [welcomeDone, setWelcomeDone] = useState(false);
    const [navigationReady, setNavigationReady] = useState(false);
    const finishWelcome = useCallback(() => setWelcomeDone(true), []);
    const showWelcome = !!newName && !welcomeDone;
    const canOpenLedger = returning || !!newName;

    const saveName = async (name: string) => {
        await saveDisplayName(name);
        setNewName(name);
    };

    const navigation = (
        <View style={{flex: 1}} onLayout={() => setNavigationReady(true)}
              pointerEvents={showWelcome ? "none" : "auto"} aria-hidden={showWelcome}
              importantForAccessibility={showWelcome ? "no-hide-descendants" : "auto"}>
            <Stack screenOptions={{headerShown: false, contentStyle: {backgroundColor: colors.background}}}>
                <Stack.Protected guard={canOpenLedger}>
                    <Stack.Screen name="(tabs)"/>
                    <Stack.Screen name="entry" options={{presentation: "transparentModal", animation: "none", gestureEnabled: false, contentStyle: {backgroundColor: colors.transparent}}}/>
                </Stack.Protected>
                <Stack.Protected guard={!canOpenLedger}>
                    <Stack.Screen name="onboarding" options={{animation: "none"}}/>
                </Stack.Protected>
            </Stack>
        </View>
    );

    if (returning) return <LaunchScreen ready={navigationReady}>{navigation}</LaunchScreen>;
    return (
        <OnboardingContext.Provider value={saveName}>
            {navigation}
            {showWelcome && <PersonalWelcome name={newName} onFinish={finishWelcome}/>}
        </OnboardingContext.Provider>
    );
};

const ProfileGate = () => {
    useEffect(() => { retriedStorageOpen = false; }, []);
    useInterestCredits();
    useBillSchedule();
    const {appSettingsData, loading, error, saveDisplayName} = useAppSettings();
    if (error) throw new Error("Could not load your local profile. Please try again.");
    if (loading) return null;
    return <AppNavigator hasProfile={!!appSettingsData?.displayName.trim()} saveDisplayName={saveDisplayName}/>;
};

export default function RootLayout() {
    const [loaded, error] = useFonts({
        LilitaOne_400Regular,
        Nunito_400Regular,
        Nunito_600SemiBold,
        Nunito_700Bold,
        Nunito_800ExtraBold,
        Nunito_900Black
    });

    useEffect(() => {
        const timeout = setTimeout(SplashScreen.hide, 5500);
        return () => clearTimeout(timeout);
    }, []);

    if (error) throw error;

    return (
        <View style={{flex: 1, backgroundColor: colors.background}}>
            {loaded && (
                <SQLiteProvider databaseName="takayo.db" onInit={initDatabase} options={{enableChangeListener: true}}>
                    <ProfileGate/>
                </SQLiteProvider>
            )}
        </View>
    );

}
