import { memo, useMemo, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { Wallet } from "lucide-react";
import { useMoney } from "../contexts/currency.context";
import { today } from "../api";
import { locale, tr } from "../i18n";
import { groupByDay, previousDay } from "../utils/entry-days.util";
import { dateFormatter } from "../utils/formatters.util";
import EmptyState from "./EmptyState.component";
import Initial from "./Initial.component";
import type { Category, Entry, Subcategory } from "../types";

function dayLabel(date: string): string {
  const current = today();
  if (date === current) return tr("Oggi");
  if (date === previousDay(current)) return tr("Ieri");
  return dateFormatter(locale(), {
    day: "numeric",
    month: "long",
    year: date.slice(0, 4) === current.slice(0, 4) ? undefined : "numeric",
  }).format(new Date(`${date}T12:00:00Z`));
}

/**
 * Movements by day, as in Wallet: full-width rows with the initial of the
 * subcategory in the colour of its category, and the signed amount. A tap
 * opens the movement sheet, where it can also be deleted.
 */
export default memo(function EntryList({
  entries,
  categories,
  subcategories,
  emptyText,
  onOpen,
}: {
  entries: Entry[];
  categories: Map<string, Category>;
  subcategories: Map<string, Subcategory>;
  emptyText?: string;
  onOpen: (entry: Entry) => void;
}) {
  useTranslation();
  const money = useMoney();
  const days = useMemo(() => groupByDay(entries), [entries]);

  if (!entries.length)
    return (
      <EmptyState
        icon={<Wallet />}
        title={tr("Nessun movimento")}
        text={
          emptyText ??
          tr("Nessun movimento nel periodo selezionato. Usa il pulsante + per registrarne uno.")
        }
      />
    );

  return (
    <div className="fs-days">
      <span className="fs-days__edge" aria-hidden="true" />
      {days.map(({ date, items }) => (
        <section key={date} className="fs-day">
          <h3 className="fs-day__title">{dayLabel(date)}</h3>
          <ul className="fs-rows">
            {items.map((entry) => {
              const category = categories.get(entry.category);
              const categoryName = category?.name ?? tr("Categoria");
              const title = entry.subcategory
                ? (subcategories.get(entry.subcategory)?.name ?? tr("Categoria"))
                : categoryName;
              const income = entry.kind === "income";
              return (
                <li key={entry._id}>
                  <button
                    type="button"
                    className="fs-row"
                    style={{ "--fs-color": category?.color } as CSSProperties}
                    aria-label={tr("Modifica {{name}}", { name: title })}
                    onClick={() => onOpen(entry)}
                  >
                    <span className="fs-initial" aria-hidden="true">
                      <Initial name={title} />
                    </span>
                    <span className="fs-row__text">
                      <span className="fs-row__title">{title}</span>
                      {entry.subcategory && <small>{categoryName}</small>}
                    </span>
                    <span className="fs-row__value" data-kind={entry.kind}>
                      {income ? "+" : "−"}
                      {money(entry.amountCents)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
});
