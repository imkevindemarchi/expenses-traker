import { createContext, useCallback, useContext } from "react";
import { money as formatMoney } from "../api";
export const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "CAD", "AUD"] as const;
export const CURRENCY_SYMBOLS: Record<string, string> = {
  EUR: "€",
  USD: "$",
  GBP: "£",
  CHF: "CHF",
  CAD: "CA$",
  AUD: "A$",
};
export const CurrencyContext = createContext("EUR");
export function useMoney() {
  const currency = useContext(CurrencyContext);
  // Stable, so that charts and lists only update when the currency does.
  return useCallback((cents: number) => formatMoney(cents, currency), [currency]);
}
