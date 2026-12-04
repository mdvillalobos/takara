import {Text} from "react-native";
import type {TextProps} from "react-native";
import {fonts} from "@/styles/theme";
import {FormatUtil} from "@/utils/formatUtil";

const Amount = ({ centavos, signed, style }: {centavos?: number; signed?: boolean; style: TextProps["style"]}) => (
    <Text style={style} numberOfLines={1} adjustsFontSizeToFit>
        {centavos === undefined ? "—" : <>
            {centavos < 0 ? "−" : signed && centavos > 0 ? "+" : ""}
            <Text style={{fontFamily: fonts.black}}>₱</Text>{FormatUtil.formatAmount(Math.abs(centavos) / 100)}
        </>}
    </Text>
);

export default Amount
