import {createContext, useContext, type ComponentRef, type RefObject} from "react";
import type {View} from "react-native";

export type LogoView = ComponentRef<typeof View>;
export const LaunchLogoContext = createContext<RefObject<LogoView | null> | null>(null);

export const useLaunchLogo = () => useContext(LaunchLogoContext);
