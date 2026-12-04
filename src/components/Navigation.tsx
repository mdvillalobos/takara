import {StyleSheet, Pressable, useWindowDimensions, View} from "react-native";
import {Image} from "expo-image";
import {BottomTabBarProps} from "expo-router/tabs";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {NavigationItem, navigationList, NavigationTabs} from "@/constance/navigationList";
import Animated, {useReducedMotion} from "react-native-reanimated";
import {colors, radius} from "@/styles/theme";

import {tabletBreakpoint} from "@/hooks/usePageLayout";

type NavigationProps = BottomTabBarProps & {
    onAddPress: () => void;
};

const Navigation = ({ state, descriptors, emitter, navigateToTab, onAddPress }: NavigationProps) => {
    const insets = useSafeAreaInsets();
    const {width} = useWindowDimensions();
    const isTablet = width - insets.left - insets.right >= tabletBreakpoint;
    const reduceMotion = useReducedMotion();
    const activeRoute = state.routes[state.index];

    const onTabPress = (tab: NavigationTabs) => {
        const route = state.routes.find((item) => item.name === tab);

        if (!route) return;

        const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
        });

        if (
            route.key !== activeRoute?.key &&
            !event.defaultPrevented
        ) {
            navigateToTab(route.key);
        }
    };

    const onTabLongPress = (tab: NavigationTabs) => {
        const route = state.routes.find((item) => item.name === tab);

        if (!route) return;

        emitter.emit({
            type: 'tabLongPress',
            target: route.key,
        });
    };


    const renderTab = (nav: NavigationItem) => {
        const route = state.routes.find((item) => item.name === nav.id);

        if (!route) return null;

        const selected = activeRoute?.key === route.key;
        const options = descriptors[route.key]?.options;

        return (
            <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={
                    options?.tabBarAccessibilityLabel ??
                    options?.title ??
                    nav.label
                }
                accessibilityState={{ selected }}
                testID={options?.tabBarButtonTestID}
                onPress={() => onTabPress(nav.id)}
                onLongPress={() => onTabLongPress(nav.id)}
                style={styles.tabButton}
            >
                {({ pressed }) => (
                    <Animated.View
                        pointerEvents="none"
                        style={[
                            styles.tab,
                            pressed && styles.tabPressed,
                            pressed && !reduceMotion && styles.pressed,
                            {
                                transitionProperty: ['backgroundColor', 'transform'],
                                transitionDuration: reduceMotion ? 0 : [160, pressed ? 70 : 320],
                                transitionTimingFunction: ['ease-out', pressed ? 'ease-out' : 'ease-in-out'],
                            },
                        ]}
                    >
                        <Image
                            source={nav.icon}
                            style={styles.icon}
                            contentFit="contain"
                            tintColor={selected ? colors.accentGreenLight : colors.textSubtle}
                            accessible={false}
                        />
                        {selected && <View pointerEvents="none" style={styles.indicator} />}
                    </Animated.View>
                )}
            </Pressable>
        );
    };


    return (
        <View
            pointerEvents="box-none"
            style={[
                styles.container,
                {
                    paddingBottom: Math.max(insets.bottom, 10),
                    paddingLeft: insets.left + 13,
                    paddingRight: insets.right + 13,
                },
            ]}
        >
            <View style={[styles.bar, isTablet && styles.tabletBar]}>
                {navigationList.slice(0, 2).map(renderTab)}

                <View style={styles.addSlot}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Add entry"
                        onPress={onAddPress}
                        style={styles.addButton}
                    >
                        {({ pressed }) => (
                            <Animated.View
                                pointerEvents="none"
                                style={[
                                    styles.addFace,
                                    pressed && !reduceMotion && styles.pressed,
                                    {
                                        transitionProperty: 'transform',
                                        transitionDuration: reduceMotion ? 0 : pressed ? 70 : 320,
                                        transitionTimingFunction: pressed ? 'ease-out' : 'ease-in-out',
                                    },
                                ]}
                            >
                                <Image
                                    source={require('../../assets/images/icons/add.svg')}
                                    style={styles.addIcon}
                                    contentFit="contain"
                                    tintColor={colors.textInverse}
                                    accessible={false}
                                />
                            </Animated.View>
                        )}
                    </Pressable>
                </View>

                {navigationList.slice(2).map(renderTab)}
            </View>
        </View>
    )
}

export default Navigation


const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 10,
        paddingTop: 16,
        backgroundColor: colors.transparent,
    },
    tabletBar: {width: "100%", maxWidth: 410, alignSelf: "center"},
    bar: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 70,
        marginBottom: 3,
        paddingHorizontal: 8,
        paddingVertical: 7,
        gap: 3,
        borderRadius: radius.xxl,
        backgroundColor: colors.surfaceElevated,
        boxShadow: `0 5px 0 ${colors.shadow}`,
    },
    tabButton: {
        flex: 1,
        height: 56,
    },
    tab: {
        flex: 1,
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.lg,
        backgroundColor: colors.transparent,
        transform: [{translateY: 0}, {scale: 1}],
    },
    tabPressed: {
        backgroundColor: colors.surfaceSoft,
    },
    pressed: {
        transform: [{translateY: 2}, {scale: 0.97}],
    },
    icon: {
        width: 20,
        height: 20,
    },
    indicator: {
        position: 'absolute',
        bottom: 7,
        width: 4,
        height: 4,
        borderRadius: radius.full,
        backgroundColor: colors.accentGreenLight,
    },
    addSlot: {
        width: 60,
        height: 56,
        alignItems: 'center',
    },
    addButton: {
        position: 'absolute',
        top: -10,
        width: 50,
        height: 54,
    },
    addFace: {
        width: 50,
        height: 50,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.accentAmber,
        boxShadow: `0 4px 0 ${colors.accentAmberDark}`,
        transform: [{translateY: 0}, {scale: 1}],
    },
    addIcon: {
        width: 21,
        height: 21,
    },
})
