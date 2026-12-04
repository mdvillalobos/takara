const emptyBills = {
    art: "bills",
    title: "No bills this month",
    description: "Add a bill or installment to keep track of your due dates.",
    action: "bill",
} as const;

export const states = {
    bills: emptyBills,
    noMonthlyBills: {...emptyBills, title: "No monthly bills scheduled"},
    billsPaid: {...emptyBills, title: "All paid for this month", description: "Your scheduled bills are taken care of."},
    recent: {
        art: "bills",
        title: "Your first entry starts here",
        description: "Log an expense and find your recent spending here.",
        action: "expense"
    },
    accounts: {
        art: "online",
        title: "A home for your money",
        description: "Add your first account to track its balance and activity.",
        action: "account"
    },
    all: {
        art: "bills",
        title: "Your history starts here",
        description: "Your recorded entries will appear here, newest first.",
        action: "quick"
    },
    expense: {
        art: "bills",
        title: "No expenses yet",
        description: "Your recorded expenses will appear here, newest first.",
        action: "expense"
    },
    allowance: {
        art: "allowance",
        title: "No allowance yet",
        description: "Your recorded deposits will appear here, newest first.",
        action: "allowance"
    },
    payment: {
        art: "debt",
        title: "No payments yet",
        description: "Debt payments will appear here once recorded.",
        action: "debts"
    },
    breakdown: {
        art: "food",
        title: "No spending to break down",
        description: "Log an expense to see where your money goes this month.",
        action: "expense"
    },
    debts: {
        art: "debt",
        title: "No debts recorded",
        description: "Keep track of what you owe and what comes back to you.",
        action: "debt"
    },
    deposits: {
        art: "allowance",
        title: "Room for your first allowance",
        description: "Record money you receive and track what is left.",
        action: "allowance"
    },
} as const;

export const labels = {
    bill: "Add bill",
    account: "Add account",
    quick: "Add entry",
    expense: "Log expense",
    allowance: "Log allowance",
    debt: "Add debt",
    debts: "View debts"
};