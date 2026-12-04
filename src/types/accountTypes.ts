
export type AccountType = 'online' | 'digital' | 'eWallet'
export type Period = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'semi_annual' | 'annual'

export type Account = {
    id: number;
    accountType: AccountType;
    accountName: string;
    openingDate: string;
    openingBalanceCentavos: number;
    balanceCentavos: number;
    hasAllowance: number;
    openingAllowanceCentavos: number;
    interestRatePpm: number | null;
    interestRatePeriod: Period | null;
    interestCreditFrequency: Period | null
    createdAt: string;
    updatedAt: string;
}

