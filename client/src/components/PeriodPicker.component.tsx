import { dateFormatter } from "../utils/formatters.util";
import { isSelectablePeriod, shiftPeriod } from "../utils/date-limits";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { locale, tr } from "../i18n";
import { today } from "../api";
import Modal from "./Modal.component";
import Button from "./Button.component";

/**
 * Month / year of a page: a glass capsule between two round arrows, pinned at
 * the top. The capsule opens a sheet with the months or years as tiles.
 */
export default function PeriodPicker({
  value,
  onChange,
  mode = "month",
  inline = false,
  detail,
  collapsed = false,
}: {
  value: string;
  onChange: (value: string) => void;
  mode?: "month" | "year";
  /** In the page flow, under a large title, instead of pinned at the top. */
  inline?: boolean;
  /** The big figure of the page, shown in the capsule once it has scrolled away. */
  detail?: string;
  collapsed?: boolean;
}) {
  useTranslation();
  const annual = mode === "year";
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(Number(value.slice(0, 4)));
  const currentYear = Number(today().slice(0, 4));
  const current = today().slice(0, annual ? 4 : 7);
  const monthName = (month: number, style: "long" | "short") =>
    dateFormatter(locale(), { month: style }).format(new Date(2020, month, 1));
  const yearPageStart = Math.floor((year - 2000) / 12) * 12 + 2000;
  const options = annual
    ? Array.from({ length: 12 }, (_, index) => String(yearPageStart + index)).map((option) => ({
        value: option,
        label: option,
      }))
    : Array.from({ length: 12 }, (_, index) => ({
        value: `${year}-${String(index + 1).padStart(2, "0")}`,
        label: monthName(index, "short"),
      }));
  const labelFor = (style: "long" | "short") =>
    annual ? value : `${monthName(Number(value.slice(5, 7)) - 1, style)} ${value.slice(0, 4)}`;
  const label = labelFor("long");

  const select = (next: string) => {
    if (!isSelectablePeriod(next, current)) return;
    onChange(next);
    setOpen(false);
  };

  return (
    <>
      <div
        className="fs-period"
        data-inline={inline || undefined}
        data-collapsed={(collapsed && Boolean(detail)) || undefined}
      >
        <button
          type="button"
          className="fs-period__step fs-glass"
          aria-label={tr(annual ? "Anno precedente" : "Mese precedente")}
          disabled={!isSelectablePeriod(shiftPeriod(value, -1), current)}
          onClick={() => select(shiftPeriod(value, -1))}
        >
          <ChevronLeft strokeWidth={2.2} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="fs-period__label fs-glass"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={
            annual
              ? tr("Seleziona anno: {{year}}", { year: value })
              : tr("Seleziona mese: {{month}}", { month: label })
          }
          onClick={() => {
            setYear(Number(value.slice(0, 4)));
            setOpen(true);
          }}
        >
          {/* The narrowest phones show the short month (Fullscreen.styles.css). */}
          <span data-short={labelFor("short")}>{label}</span>
          {collapsed && detail && <span className="fs-period__detail">{detail}</span>}
        </button>
        <button
          type="button"
          className="fs-period__step fs-glass"
          aria-label={tr(annual ? "Anno successivo" : "Mese successivo")}
          disabled={!isSelectablePeriod(shiftPeriod(value, 1), current)}
          onClick={() => select(shiftPeriod(value, 1))}
        >
          <ChevronRight strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <Modal
        isOpen={open}
        title={tr(annual ? "Scegli l’anno" : "Scegli il mese")}
        description={tr(
          annual
            ? "La tua panoramica, un anno alla volta."
            : "La tua panoramica, un mese alla volta.",
        )}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {tr("Annulla")}
            </Button>
            <Button type="button" disabled={value === current} onClick={() => select(current)}>
              {tr("Oggi")}
            </Button>
          </>
        }
      >
        <div className="ios-compose">
          <div className="et-period__bar">
            <button
              type="button"
              className="et-period__step"
              disabled={annual ? yearPageStart <= 2000 : year <= 2000}
              aria-label={tr("Anno precedente")}
              onClick={() => setYear((previous) => Math.max(2000, previous - (annual ? 12 : 1)))}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span aria-live="polite">
              {annual ? `${yearPageStart}–${Math.min(currentYear, yearPageStart + 11)}` : year}
            </span>
            <button
              type="button"
              className="et-period__step"
              disabled={annual ? yearPageStart + 12 > currentYear : year >= currentYear}
              aria-label={tr("Anno successivo")}
              onClick={() =>
                setYear((previous) => Math.min(currentYear, previous + (annual ? 12 : 1)))
              }
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div role="listbox" aria-label={tr(annual ? "Anni" : "Mesi")} className="et-period__grid">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                className="et-period__tile"
                aria-selected={value === option.value}
                data-current={current === option.value || undefined}
                disabled={!isSelectablePeriod(option.value, current)}
                onClick={() => select(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
