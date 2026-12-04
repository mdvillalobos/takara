import {useState} from "react";
import {useSQLiteContext} from "expo-sqlite";
import {useBillAmount} from "@/hooks/useBillAmount";
import {BillsController} from "@/lib/billsController";
import {TransactionController} from "@/lib/transactionController";
import {FormatUtil} from "@/utils/formatUtil";
import type {BillPlan, BillsPeriod} from "@/types/billTypes";

const durations = [3, 6, 12, 18, 24, 36];
export const installmentTerms = [
    ...durations.map(n => ({value: String(n), label: n + " months"})),
    {value: "custom", label: "Custom term"},
];

export function useBillForm(
    month: string,
    defaultAccountId?: number,
    plan?: BillPlan,
    payment?: BillsPeriod & {description: string},
) {
    const db = useSQLiteContext();
    const amount = useBillAmount(plan?.monthlyAmountCentavos);
    const [date, setDate] = useState(() => FormatUtil.localDate());
    const [account, setAccount] = useState(defaultAccountId);
    const [name, setName] = useState(plan?.description ?? "");
    const [type, setType] = useState(plan?.isInstallment ? "installment" : "monthly");
    const [term, setTerm] = useState(String(plan?.durationMonths ?? 12));
    const [customTerm, setCustomTerm] = useState(!!plan?.durationMonths && !durations.includes(plan.durationMonths));
    const [start, setStart] = useState(plan?.startMonth ?? month);
    const [day, setDay] = useState(plan?.dueDay ?? (month === date.slice(0, 7) ? Number(date.slice(-2)) : 1));
    const [alreadyPaid, setAlreadyPaid] = useState(false);
    const currentMonth = FormatUtil.localDate().slice(0, 7);
    const chooseStart = (value: string) => {
        setStart(value);
        if (value > currentMonth) setAlreadyPaid(false);
    };
    const chooseTerm = (value: string) => {
        setCustomTerm(value === "custom");
        if (value !== "custom") setTerm(value);
    };
    const submit = async () => {
        if (payment) {
            if (account === undefined) throw new Error("Choose an account for this payment.");
            await TransactionController.addTransaction(db, {
                entryKind: "expense",
                category: "bills",
                accountId: account,
                amountCentavos: payment.remainingCentavos,
                description: payment.description,
                date,
                billPeriod: payment,
            });
            return;
        }
        const draft = {
            description: name,
            monthlyAmountCentavos: amount.centavos,
            dueDay: day,
            startMonth: start,
            durationMonths: type === "installment" ? Number(term) : null,
        };
        if (plan) await BillsController.updateBill(db, plan.id, draft);
        else await BillsController.addBill(db, {...draft, alreadyPaid});
    };
    const deleteBill = () => {
        if (!plan) throw new Error("This bill is unavailable.");
        return BillsController.deleteBill(db, plan.id);
    };

    return {
        deleteBill,
        amount,
        date,
        setDate,
        account,
        setAccount,
        name,
        setName,
        type,
        setType,
        term,
        setTerm,
        customTerm,
        chooseTerm,
        day,
        setDay,
        start,
        chooseStart,
        currentMonth,
        alreadyPaid,
        setAlreadyPaid,
        submit,
        destinationMonth: payment?.billingMonth ?? (plan ? month : start),
    };
}
