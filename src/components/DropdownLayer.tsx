import {createContext, useContext, useLayoutEffect, useState, type ReactNode} from "react";
import {Platform, StyleSheet, View} from "react-native";

const LayerContext = createContext<((menu: ReactNode) => void) | null>(null);

// Native dropdowns share the sheet's window, outside its clipping ScrollView.
export function DropdownHost({children}: {children: ReactNode}) {
    const [menu, setMenu] = useState<ReactNode>(null);
    if (Platform.OS === "web") return children;
    return (
        <LayerContext.Provider value={setMenu}>
            <View style={{flex: 1}}>
                <View style={{flex: 1}} accessibilityElementsHidden={!!menu}
                      importantForAccessibility={menu ? "no-hide-descendants" : "auto"}>
                    {children}
                </View>
                {menu && <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>{menu}</View>}
            </View>
        </LayerContext.Provider>
    );
}

export function DropdownLayer({children}: {children: ReactNode}) {
    const setMenu = useContext(LayerContext);
    useLayoutEffect(() => {
        setMenu?.(children);
    }, [children, setMenu]);
    useLayoutEffect(() => () => setMenu?.(null), [setMenu]);
    return null;
}
