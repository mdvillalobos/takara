export type Bills = {
    id: number;
    description: string;
    monthlyAmountCentavos: number;
    dueDay: number;
    isInstallment: 0 | 1;
    durationMonths: number | null;
    startMonth: string;
    openingPaidThroughMonth: string | null;
    archivedAt: string | null;
    createdAt: string;
    updatedAt: string;
};

export type BillInput = Pick<
    Bills,
    "description" | "monthlyAmountCentavos" | "dueDay" | "startMonth" | "durationMonths"
>;

export type BillsPeriod = {
    id: number;
    billId: number;
    billingMonth: string;
    dueDate: string;
    amountDueCentavos: number;
    installmentNumber: number | null;
    createdAt: string;
    updatedAt: string;
    paidCentavos: number;
    remainingCentavos: number;
};

export type BillPlan = Bills & {totalPaidCentavos: number; paidMonths: number};
