import {useState} from "react";
import {FormatUtil} from "@/utils/formatUtil";

export function useBillAmount(initial?: number) {
    const [text, setText] = useState(() =>
        initial === undefined ? "" : FormatUtil.formatAmountInput(FormatUtil.formatCentavosInput(initial)),
    );
    const change = (input: string) => {
        const raw = input.replaceAll(",", "");
        if (!/^\d*(?:\.\d{0,2})?$/.test(raw)) return text;
        const formatted = FormatUtil.formatAmountInput(raw);
        setText(formatted);
        return formatted;
    };
    return {text, change, centavos: FormatUtil.parseCentavos(text.replaceAll(",", ""))};
}
