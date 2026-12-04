import {useCallback, useEffect, useRef, useState} from "react";
import {Animated, Easing, Platform} from "react-native";
import {useReducedMotion} from "react-native-reanimated";

export const usePopupSlide = () => {
    const reduced = useReducedMotion();
    const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));
    const closing = useRef(false);
    const [leaving, setLeaving] = useState(false);
    const animate = useCallback((opening: boolean) => Animated.timing(progress, {
        toValue: opening ? 1 : 0,
        duration: opening ? 290 : 210,
        easing: opening ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
    }), [progress]);

    useEffect(() => {
        if (!reduced) animate(true).start();
        return () => progress.stopAnimation();
    }, [animate, progress, reduced]);

    const dismiss = useCallback((afterClose: () => void) => {
        if (closing.current) return;
        closing.current = true;
        setLeaving(true);
        if (reduced) return afterClose();
        animate(false).start(({finished}) => { if (finished) afterClose(); });
    }, [animate, reduced]);

    return {progress, leaving, dismiss};
};
