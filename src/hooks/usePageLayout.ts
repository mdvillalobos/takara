import {useWindowDimensions} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";

export const tabletBreakpoint = 768;

export function usePageLayout() {
    const {width} = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const availableWidth = width - insets.left - insets.right;
    const isTablet = availableWidth >= tabletBreakpoint;
    // Match the reference's 24pt outer margin and 816pt reading area.
    const gutter = isTablet ? Math.max(24, (availableWidth - 816) / 2) + 28 : 20;

    return {
        isTablet,
        contentInsets: {
            paddingLeft: insets.left + gutter,
            paddingRight: insets.right + gutter,
            paddingTop: Math.max(insets.top, isTablet ? 32 : 16),
            paddingBottom: 98 + insets.bottom,
        },
    };
}
