import { ImageProps } from "expo-image";

export type NavigationTabs = 'index' | 'accounts' | 'bills' | 'insights'

export type NavigationItem = {
    id: NavigationTabs
    label: string;
    icon: NonNullable<ImageProps['source']>;
}

export const navigationList: NavigationItem[] = [
    {
        id: 'index',
        label: 'Home',
        icon: require('../../assets/images/icons/home.svg')
    },
    {
        id: 'accounts',
        label: 'Accounts',
        icon: require('../../assets/images/icons/wallet.svg')
    },
    {
        id: 'bills',
        label: 'Monthly bills',
        icon: require('../../assets/images/icons/calendar.svg')
    },
    {
        id: 'insights',
        label: 'Insights',
        icon: require('../../assets/images/icons/insights.svg')
    },
]
