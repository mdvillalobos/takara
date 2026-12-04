import {ImageProps} from "expo-image";
import {CategoryType, TransactionAction} from "@/types/transactionTypes";
import {AccountType} from "@/types/accountTypes";

type TakaraCharacters =
    | CategoryType
    | AccountType
    | TransactionAction;

export const takaraCharacters: Record<TakaraCharacters, NonNullable<ImageProps['source']>> = {
    food: require('@/assets/images/characters/food.webp'),
    bills: require('@/assets/images/characters/bills.webp'),
    debt: require('@/assets/images/characters/debt.webp'),
    allowance: require('@/assets/images/characters/allowance.webp'),
    shopping: require('@/assets/images/characters/shopping.webp'),
    transportation: require('@/assets/images/characters/transport.webp'),
    other: require('@/assets/images/characters/other.webp'),
    digital: require('@/assets/images/characters/bank.webp'),
    online: require('@/assets/images/characters/card.webp'),
    eWallet: require('@/assets/images/characters/ewallet.webp'),
    transfer: require('@/assets/images/characters/ewallet.webp'),
    withdrawal: require('@/assets/images/characters/ewallet.webp'),
    deposit: require('@/assets/images/characters/ewallet.webp'),
    payment: require('@/assets/images/characters/ewallet.webp'),
    increase: require('@/assets/images/characters/ewallet.webp'),
    interest: require('@/assets/images/characters/ewallet.webp'),
    interest_credit: require('@/assets/images/characters/ewallet.webp'),
} as const;