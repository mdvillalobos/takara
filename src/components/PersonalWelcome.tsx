import {useEffect, useState} from "react";
import {Animated, Easing, Platform, StyleSheet, Text, View} from "react-native";
import {useReducedMotion} from "react-native-reanimated";
import {SafeAreaView} from "react-native-safe-area-context";
import {Image} from "expo-image";
import {styles} from "@/styles/onboarding";

const PersonalWelcome = ({name, onFinish}: {name: string; onFinish: () => void}) => {
    const reduced = useReducedMotion();
    const [entrance] = useState(() => new Animated.Value(0));
    const [progress] = useState(() => new Animated.Value(0));
    const [opacity] = useState(() => new Animated.Value(1));
    useEffect(() => {
        const timing = (value: Animated.Value, toValue: number, duration: number) => Animated.timing(value, {
            toValue, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== "web",
        });
        const animation = Animated.sequence([
            timing(entrance, 1, reduced ? 150 : 710),
            reduced ? Animated.delay(1700) : timing(progress, 1, 1700),
            timing(opacity, 0, reduced ? 150 : 450),
        ]);
        const timeout = setTimeout(onFinish, 4500);
        animation.start(({finished}) => { if (finished) onFinish(); });
        return () => { clearTimeout(timeout); animation.stop(); };
    }, [entrance, progress, opacity, reduced, onFinish]);

    const nameSize = name.length > 20 ? 30 : name.length > 12 ? 36 : name.length > 8 ? 46 : 60;
    return (
        <Animated.View style={[StyleSheet.absoluteFill, styles.personalOverlay, {opacity}]} accessibilityViewIsModal>
            <SafeAreaView style={styles.screen}>
                <View style={styles.personalBody}>
                    <View style={styles.wordmark}>
                        <Image source={require("../../assets/images/icons/takara.svg")} contentFit="contain" style={styles.smallLogo}/>
                        <Text style={styles.smallBrand}>takara</Text>
                    </View>
                    <Animated.View accessibilityLiveRegion="polite" style={[styles.message, {opacity: entrance}]}>
                        <Text style={styles.welcome}>Welcome,</Text>
                        <View style={styles.nameClip}>
                            <Animated.Text adjustsFontSizeToFit numberOfLines={3} style={[styles.personalName, {
                                fontSize: nameSize, transform: [{translateY: entrance.interpolate({
                                    inputRange: [0, 0.2, 0.85, 1], outputRange: reduced ? [0, 0, 0, 0] : [nameSize, nameSize, -3, 0],
                                })}],
                            }]}>{name}</Animated.Text>
                        </View>
                        <View style={styles.track}>
                            <Animated.View style={[styles.fill, {transform: [{translateX: reduced ? 0 : progress.interpolate({
                                inputRange: [0, 1], outputRange: [-76, 0],
                            })}]}]}/>
                        </View>
                    </Animated.View>
                    <Animated.Text style={[styles.tagline, {opacity: entrance}]}>Your money. Your pace.</Animated.Text>
                </View>
            </SafeAreaView>
        </Animated.View>
    );
};

export default PersonalWelcome;
