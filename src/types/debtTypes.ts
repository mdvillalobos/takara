
export type Debt = {
    id: number;
    counterpartyName: string;
    description: string | null;
    openingPaidAmountCentavos: number;
    principalCentavos: number;
    paidCentavos: number;
    date: string;
    dueDate: string | null;
    openingAlreadyRecorded: 0 | 1;
    openingAccountId: number | null;
    direction: 'owed_to_me' | 'i_owe';
    totalAmountCentavos: number;
    createdAt: string;
    updatedAt: string;

}