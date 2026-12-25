import { useEffect, useRef, type CSSProperties, type FC } from "react";
import { useTranslation } from "react-i18next";
import { locale, tr } from "../i18n";
import { revealAboveKeyboard } from "../utils/keyboard-reveal.util";

interface IProps {
  /** Monthly limit as typed ("1250", "1250.5", "" = no limit). */
  value: string;
  currencySymbol: string;
  disabled?: boolean;
  error?: string;
  onChange: (value: string) => void;
}

/**
 * Monthly spending limit, the same field as the PPV price on Alice & Kevin
 * (PricePicker): one big figure with the currency of the same size right beside
 * it, where the app shows it ("1250,00 €" in Italian, "€1250.00" in English).
 */
const BudgetPicker: FC<IProps> = ({ value, currencySymbol, disabled = false, error, onChange }) => {
  useTranslation();
  const block = useRef<HTMLLabelElement>(null);
  const cancelReveal = useRef<() => void>(() => undefined);
  useEffect(() => () => cancelReveal.current(), []);

  const italian = locale().startsWith("it");
  const shown = italian ? value.replace(".", ",") : value.replace(",", ".");
  const placeholder = italian ? "0,00" : "0.00";
  const length = (shown || placeholder).length;

  return (
    <section id="settings-budget-limit" tabIndex={-1} className="ios-group">
      <div className="ios-group__head">
        <h2 className="ios-group__title" id="monthly-budget-label">
          {tr("Limite di spesa mensile")}
        </h2>
        {value !== "" && (
          <button
            type="button"
            className="ios-group__action"
            disabled={disabled}
            onClick={() => onChange("")}
          >
            {tr("Rimuovi")}
          </button>
        )}
      </div>
      <div className="ios-group__card et-budget">
        <label
          ref={block}
          className="ios-amount"
          data-symbol={italian ? "after" : "before"}
          data-invalid={error ? true : undefined}
          style={{ "--amount-length": length + currencySymbol.length } as CSSProperties}
        >
          <input
            id="monthly-budget"
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            placeholder={placeholder}
            aria-labelledby="monthly-budget-label"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "monthly-budget-error" : undefined}
            value={shown}
            disabled={disabled}
            className="ios-amount__value"
            // As wide as the figure, so the symbol sits right beside it.
            style={{ width: `${length + 0.2}ch` }}
            onFocus={(event) => {
              event.currentTarget.select();
              cancelReveal.current();
              cancelReveal.current = revealAboveKeyboard(block.current);
            }}
            onBlur={() => {
              // "1250," is still being typed: saved as "1250".
              if (/[.,]$/.test(value)) onChange(value.slice(0, -1));
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              event.currentTarget.blur();
            }}
            onChange={(event) => {
              // Digits and one decimal separator (comma or dot), two decimals at most.
              const [whole = "", ...rest] = event.target.value
                .replace(/,/g, ".")
                .replace(/[^0-9.]/g, "")
                .split(".");
              const digits = whole.slice(0, 7);
              onChange(rest.length ? `${digits || "0"}.${rest.join("").slice(0, 2)}` : digits);
            }}
          />
          <span className="ios-amount__currency" aria-hidden="true">
            {currencySymbol}
          </span>
        </label>
        {error && (
          <p id="monthly-budget-error" role="alert" className="ios-group__error ios-amount__error">
            {error}
          </p>
        )}
      </div>
      <p className="ios-group__footer">
        {tr("Vuoto: nessun limite. Il residuo compare nel riepilogo del mese corrente.")}
      </p>
    </section>
  );
};

export default BudgetPicker;
