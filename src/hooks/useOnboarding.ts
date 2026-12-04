import {createContext, useContext} from "react";

export const OnboardingContext = createContext<((name: string) => Promise<void>) | null>(null);

export const useOnboarding = () => {
    const saveName = useContext(OnboardingContext);
    if (!saveName) throw new Error("Onboarding requires a profile provider.");
    return saveName;
};
