export type Filter = {
    label: string;
    value: string;
}

export const historyFilterData: Filter[] = [
    {
        label: 'All',
        value: 'all',
    },
    {
        label: 'Expenses',
        value: 'expense',
    },
    {
        label: 'Allowance',
        value: 'allowance',
    },
    {
        label: 'Payments',
        value: 'payment',
    },
]

export const insightFilterData: Filter[] = [
    {
        label: 'Expenses',
        value: 'expenses',
    },
    {
        label: 'Debts',
        value: 'debts',
    },
    {
        label: 'Allowance',
        value: 'allowance',
    },
]
