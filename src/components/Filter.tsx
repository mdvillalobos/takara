import {Pressable, StyleSheet, View} from "react-native";
import Animated, {useReducedMotion} from "react-native-reanimated";
import {colors, fonts, fontSize, radius} from "@/styles/theme";
import {Filter} from "@/constance/filterList";

type FilterProps = {
    filters: Filter[];
    currentActive: string;
    onChange: (value: string) => void;
}

const Filters = ({ filters, currentActive, onChange }: FilterProps) => {
    const reduceMotion = useReducedMotion();

    return (
        <View style={styles.filterContainer}>
            {filters.map((filter) => {
                const isActive = currentActive === filter.value;

                return (
                    <Pressable
                        key={filter.value}
                        style={styles.filterButton}
                        accessibilityRole="button"
                        accessibilityState={{selected: isActive}}
                        onPress={() => onChange(filter.value)}
                    >
                        {({pressed}) => (
                            <Animated.View
                                style={[
                                    styles.filter,
                                    isActive && styles.active,
                                    pressed && !reduceMotion && styles.pressed,
                                    {
                                        transitionProperty: ['backgroundColor', 'boxShadow', 'transform'],
                                        transitionDuration: reduceMotion ? 0 : [160, 160, pressed ? 70 : 320],
                                        transitionTimingFunction: ['ease-out', 'ease-out', pressed ? 'ease-out' : 'ease-in-out'],
                                    },
                                ]}
                            >
                                <Animated.Text
                                    style={[
                                        styles.filterLabel,
                                        {
                                            color: isActive ? colors.text : colors.textSecondary,
                                            transitionProperty: 'color',
                                            transitionDuration: reduceMotion ? 0 : 160,
                                        },
                                    ]}
                                >
                                    {filter.label}
                                </Animated.Text>
                            </Animated.View>
                        )}
                    </Pressable>
                )

            })}
        </View>
    )
}

export default Filters

const styles = StyleSheet.create({
    filterContainer: {
        flex: 1,
        flexDirection: 'row',
        gap: 6
    },
    filterButton: {
        flex: 1,
    },
    filter: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: colors.surfaceInteractive,
        boxShadow: `0 4px 0 ${colors.shadow}`,
        borderRadius: radius.sm,
        padding: 6,
        minHeight: 36,
        transform: [{translateY: 0}, {scale: 1}],
    },
    pressed: {
        transform: [{translateY: 2}, {scale: 0.97}],
    },
    filterLabel: {
        fontFamily: fonts.extraBold,
        fontSize: fontSize.sm,
    },
    active: {
        backgroundColor: colors.accentGreen,
        boxShadow: `0 2px 0 ${colors.accentGreenDark}`,
    },
})
