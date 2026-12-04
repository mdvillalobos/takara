import {type ReactNode} from "react";
import {QueryFocusContext} from "@/hooks/useDatabaseQuery";
import {Tabs, router, useIsFocused} from "expo-router";
import Navigation from "@/components/Navigation";
import {colors} from "@/styles/theme";


function TabQueries({children}: {children: ReactNode}) {
    const focused = useIsFocused();
    return <QueryFocusContext.Provider value={focused}>{children}</QueryFocusContext.Provider>;
}

const TabLayout = () => {
    const handleAddPress = (tab: string) => {
        router.push({pathname: "/entry", params: {kind: "quick", from: tab}});
    };

    return (
        <Tabs
            screenLayout={({children}) => <TabQueries>{children}</TabQueries>}
            screenOptions={{
                headerShown: false,
                sceneStyle: {
                    backgroundColor: colors.background,
                }
            }}
            tabBar={(props) => (
                <Navigation
                    {...props}
                    onAddPress={() => handleAddPress(props.state.routes[props.state.index].name)}
                />
            )}
        >
            <Tabs.Screen name="index" options={{ title: 'Home' }} />
            <Tabs.Screen name="accounts" options={{ title: 'Accounts' }} />
            <Tabs.Screen name="bills" options={{title: 'Monthly bills'}} />
            <Tabs.Screen name="history" options={{ title: 'History' }} />
            <Tabs.Screen name="insights" options={{ title: 'Insights' }} />
        </Tabs>
    )
}

export default TabLayout
