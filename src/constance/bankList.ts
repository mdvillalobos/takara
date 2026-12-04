import type {AccountType} from "@/types/accountTypes";

export const BankList = [
    {
        id: 1,
        key: 'online',
        name: 'Online Bank',
        list: [
            {
                key: 'bpi',
                name: 'BPI'
            },
            {
                key: 'bdo',
                name: 'BDO'
            },
            {
                key: 'securityBank',
                name: 'Security Bank'
            },
            {
                key: 'metrobank',
                name: 'Metrobank'
            },
            {
                key: 'unionBank',
                name: 'UnionBank'
            },
            {
                key: 'rcbc',
                name: 'RCBC'
            },
            {
                key: 'pnb',
                name: 'Philippine National Bank (PNB)'
            },
            {
                key: 'chinabank',
                name: 'Chinabank'
            },
            {
                key: 'eastWest',
                name: 'EastWest Bank'
            },
            {
                key: 'landBank',
                name: 'LandBank'
            },
            {
                key: 'psBank',
                name: 'Philippine Savings Bank (PSBank)'
            },
            {
                key: 'aub',
                name: 'Asia United Bank (AUB)'
            },
        ]
    },
    {
        id: 2,
        key: 'digital',
        name: 'Digital Bank',
        list: [
            {
                key: 'goTyme',
                name: 'GoTyme'
            },
            {
                key: 'mayaBank',
                name: 'Maya Bank'
            },
            {
                key: 'mariBank',
                name: 'MariBank'
            },
        ],
    },
    {
        id: 3,
        key: 'eWallet',
        name: 'E-Wallet',
        list: [
            {
                key: 'gcash',
                name: 'GCash'
            },
            {
                key: 'mayaWallet',
                name: 'Maya Wallet (formerly PayMaya)'
            },
        ]
    }
 ] as const;

export const bankTypeOptions = BankList.map(group => ({value: group.key, label: group.name}));

export const interestFrequencies = [
    {value: "daily", label: "Daily"},
    {value: "weekly", label: "Weekly"},
    {value: "monthly", label: "Monthly"},
    {value: "quarterly", label: "Quarterly"},
    {value: "semi_annual", label: "Semi-annually"},
    {value: "annual", label: "Annually"},
] as const;

export const interestRatePeriodOptions = [{value: "", label: "No interest"}, ...interestFrequencies] as const;

export const getBankGroup = (type: AccountType) => BankList.find(group => group.key === type);
