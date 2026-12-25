import { useContext, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { CurrencyContext } from "../contexts/currency.context";
import { numberFormatter } from "../utils/formatters.util";
import { locale } from "../i18n";

const LARGE_PARTS = new Set(["minusSign", "integer", "group"]);

/** An amount as the big figure of a page: decimals and currency smaller. */
export default function MoneyFigure({ cents }: { cents: number }) {
  useTranslation();
  const currency = useContext(CurrencyContext);
  const formatter = numberFormatter(locale(), { style: "currency", currency });
  const parts = formatter.formatToParts(cents / 100);
  // Rough width in em, so that long figures shrink to fit the screen.
  const width = parts.reduce(
    (total, { type, value }) => total + value.length * (LARGE_PARTS.has(type) ? 0.62 : 0.26),
    0,
  );
  return (
    <span
      className="fs-figure"
      data-negative={cents < 0 || undefined}
      style={{ "--fs-figure-width": width } as CSSProperties}
    >
      <span className="sr-only">{formatter.format(cents / 100)}</span>
      <span aria-hidden="true">
        {parts.map(({ type, value }, index) =>
          LARGE_PARTS.has(type) ? value : <small key={index}>{value}</small>,
        )}
      </span>
    </span>
  );
}
