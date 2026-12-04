export class FormatUtil {
    static parseCentavos(text: string): number {
        if (!/\d/.test(text)) return Number.NaN;
        const [pesos, fraction = ""] = text.split(".");
        const centavos = Number(pesos + fraction.padEnd(2, "0"));
        return Number.isSafeInteger(centavos) ? centavos : Number.NaN;
    }

    static formatCentavosInput(amount: number) {
        const digits = String(Math.abs(amount)).padStart(3, "0");
        return `${amount < 0 ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}`;
    }

    static formatMonth(month: string): string {
        return new Intl.DateTimeFormat("en-PH", {month: "long", year: "numeric", timeZone: "UTC"})
            .format(new Date(month + "-01T00:00:00Z"));
    }

    static lastDayOfMonth(month: string): number {
        const date = new Date(month + "-01T00:00:00Z");
        date.setUTCMonth(date.getUTCMonth() + 1, 0);
        return date.getUTCDate();
    }

    static localDate(date: Date = new Date()): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    static formatAmount(balance: number): string {
        return new Intl.NumberFormat('en-PH', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(balance);
    }

    static formatAmountInput(text: string): string {
        const [whole, fraction] = text.split(".");
        const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        return fraction === undefined ? grouped : grouped + "." + fraction;
    }

    static formatDate(date: string){
        const dateFormatter = new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
        });

        return dateFormatter.format(new Date(date));
    }
}
