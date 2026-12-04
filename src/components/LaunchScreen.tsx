import {useCallback, useEffect, useRef, useState, type ReactNode, type RefObject} from "react";
import {
    AccessibilityInfo, Animated, AppState, Easing, Platform, StyleSheet, Text, View,
    type LayoutChangeEvent,
} from "react-native";
import {Image} from "expo-image";
import {usePathname} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import {colors, fonts} from "@/styles/theme";
import {LaunchLogoContext, type LogoView} from "@/hooks/useLaunchLogo";

const logoWidth = 110;
const logoHeight = logoWidth * 70 / 66;
const centerY = 0.42;
const useNativeDriver = Platform.OS !== "web";
let launchComplete = false;

type Bounds = { x: number; y: number; width: number; height: number };
type Landing = { x: number; y: number; scale: number };
const fadeOnly: Landing = {x: 0, y: 0, scale: 1};

const measure = (view: LogoView | null) => new Promise<Bounds | null>(resolve => {
    if (!view) return resolve(null);
    view.measureInWindow((x, y, width, height) => resolve(width && height ? {x, y, width, height} : null));
});

type IntroProps = {
    ready: boolean;
    target: RefObject<LogoView | null>;
    onFinish: () => void;
};

const LaunchIntro = ({ready, target, onFinish}: IntroProps) => {
    const overlay = useRef<LogoView>(null);
    const pathname = usePathname();
    const initialPath = useRef(pathname);
    const [size, setSize] = useState<{ width: number; height: number }>();
    const [markLoaded, setMarkLoaded] = useState(false);
    const [dashLoaded, setDashLoaded] = useState(false);
    const [reduced, setReduced] = useState<boolean>();
    const [destination, setDestination] = useState<Landing>();
    const canStart = Boolean(ready && size && markLoaded && dashLoaded && reduced !== undefined);
    const landing = canStart && reduced ? fadeOnly : destination;
    const [reveal] = useState(() => new Animated.Value(0));
    const [handoff] = useState(() => new Animated.Value(0));

    useEffect(() => {
        let active = true;
        const timeout = setTimeout(onFinish, 5500);
        const motion = AccessibilityInfo.addEventListener("reduceMotionChanged", onFinish);
        const app = AppState.addEventListener("change", state => {
            if (state !== "active") onFinish();
        });
        if (AppState.currentState === "background") onFinish();
        AccessibilityInfo.isReduceMotionEnabled().then(value => {
            if (active) setReduced(value);
        }).catch(onFinish);
        return () => {
            active = false;
            clearTimeout(timeout);
            motion.remove();
            app.remove();
        };
    }, [onFinish]);

    useEffect(() => {
        if (pathname !== initialPath.current) onFinish();
    }, [pathname, onFinish]);

    useEffect(() => {
        if (!canStart) return;
        SplashScreen.hide();
        if (reduced) return;

        let active = true;
        const animation = Animated.timing(reveal, {
            toValue: 1190,
            duration: 1190,
            easing: Easing.linear,
            useNativeDriver
        });
        animation.start(async ({finished}) => {
            if (!finished || !active) return;
            const [screen, logo] = await Promise.all([measure(overlay.current), measure(pathname === "/" ? target.current : null)]);
            if (!active) return;
            if (!screen || !logo) return setDestination(fadeOnly);
            setDestination({
                x: logo.x + logo.width / 2 - (screen.x + screen.width / 2),
                y: logo.y + logo.height / 2 - (screen.y + screen.height * centerY),
                scale: Math.min(logo.width / logoWidth, logo.height / logoHeight),
            });
        });
        return () => {
            active = false;
            animation.stop();
        };
    }, [canStart, reduced, pathname, reveal, target]);

    useEffect(() => {
        if (!landing) return;
        const animation = Animated.timing(handoff, {
            toValue: 1, duration: reduced ? 180 : 760, easing: Easing.bezier(0.65, 0, 0.25, 1), useNativeDriver,
        });
        animation.start(({finished}) => {
            if (finished) onFinish();
        });
        return () => animation.stop();
    }, [landing, reduced, handoff, onFinish]);

    const handleLayout = ({nativeEvent: {layout}}: LayoutChangeEvent) => {
        if (!size) setSize({width: layout.width, height: layout.height});
        else if (size.width !== layout.width || size.height !== layout.height) onFinish();
    };
    const duringReveal = (inputRange: number[], outputRange: number[]) =>
        reveal.interpolate({inputRange, outputRange, extrapolate: "clamp"});
    const duringHandoff = (end: number, start = 0) =>
        handoff.interpolate({inputRange: [0, 1], outputRange: [start, end]});
    const fade = duringHandoff(0, 1);

    return (
        <View ref={overlay} onLayout={handleLayout} collapsable={false} style={styles.overlay}
              accessibilityLabel="Opening Takara" testID="launch-intro">
            <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, {opacity: fade}]}/>
            <Animated.View testID="launch-logo" style={[styles.logo, {
                opacity: landing === fadeOnly ? fade : 1,
                transform: [
                    {translateX: duringHandoff(landing?.x ?? 0)},
                    {translateY: duringHandoff(landing?.y ?? 0)},
                    {scale: duringHandoff(landing?.scale ?? 1, 1)},
                ],
            }]}>
                <Animated.View style={{
                    opacity: duringReveal([0, 360], [0, 1]),
                    transform: [
                        {translateY: duringReveal([0, 360, 650], [12, -4, 0])},
                        {scale: duringReveal([0, 360, 650], [0.82, 1.04, 1])},
                    ],
                }}>
                    <Image source={require("../../assets/images/icons/takara-loop.svg")} style={styles.mark}
                           contentFit="contain" onLoad={() => setMarkLoaded(true)} onError={onFinish}/>
                    <Animated.View style={[StyleSheet.absoluteFill, {
                        opacity: duringReveal([180, 385], [0, 1]),
                        transform: [{translateX: duringReveal([180, 500, 758], [18, -2, 0])}],
                    }]}>
                        <Image source={require("../../assets/images/icons/takara-dash.svg")} style={styles.mark}
                               contentFit="contain" onLoad={() => setDashLoaded(true)} onError={onFinish}/>
                    </Animated.View>
                    <Animated.Text allowFontScaling={false} style={[styles.glint, {
                        opacity: duringReveal([760, 920, 1190], [0, 0.85, 0]),
                        transform: [
                            {scale: duringReveal([760, 920, 1190], [0.3, 1, 0.5])},
                            {
                                rotate: reveal.interpolate({
                                    inputRange: [760, 1190],
                                    outputRange: ["0deg", "70deg"],
                                    extrapolate: "clamp"
                                })
                            },
                        ],
                    }]}>✦</Animated.Text>
                </Animated.View>
            </Animated.View>
            <Animated.View style={[styles.caption, {
                opacity: Animated.multiply(duringReveal([300, 700], [0, 1]), handoff.interpolate({
                    inputRange: [0, 0.25], outputRange: [1, 0], extrapolate: "clamp",
                })),
                transform: [{translateY: duringReveal([300, 700], [8, 0])}],
            }]}>
                <Text style={styles.name}>takara</Text>
                <Text style={styles.tagline}>Your money. Your pace.</Text>
            </Animated.View>
        </View>
    );
};

const LaunchScreen = ({ready, children}: { ready: boolean; children: ReactNode }) => {
    const target = useRef<LogoView>(null);
    const [visible, setVisible] = useState(() => !launchComplete);
    const finish = useCallback(() => {
        launchComplete = true;
        SplashScreen.hide();
        setVisible(false);
    }, []);

    return (
        <LaunchLogoContext.Provider value={visible ? target : null}>
            <View style={styles.root}>
                <View style={styles.content} pointerEvents={visible ? "none" : "auto"} aria-hidden={visible}
                      importantForAccessibility={visible ? "no-hide-descendants" : "auto"}>
                    {children}
                </View>
                {visible && <LaunchIntro ready={ready} target={target} onFinish={finish}/>}
            </View>
        </LaunchLogoContext.Provider>
    );
};

export default LaunchScreen;

const styles = StyleSheet.create({
    root: {flex: 1, backgroundColor: colors.background},
    content: {flex: 1},
    overlay: {...StyleSheet.absoluteFill, overflow: "hidden"},
    backdrop: {backgroundColor: colors.background},
    logo: {
        position: "absolute", top: "42%", left: "50%", width: logoWidth, height: logoHeight,
        marginLeft: -logoWidth / 2, marginTop: -logoHeight / 2,
    },
    mark: {width: logoWidth, height: logoHeight},
    glint: {position: "absolute", right: 12, top: -4, color: colors.accentAmberLight, fontSize: 16},
    caption: {position: "absolute", top: "42%", marginTop: 84, width: "100%", alignItems: "center", gap: 10},
    name: {fontFamily: fonts.display, color: colors.text, fontSize: 38, lineHeight: 42},
    tagline: {fontFamily: fonts.extraBold, color: colors.textSecondary, fontSize: 11},
});
