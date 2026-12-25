import { memo, type CSSProperties, type Ref, useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { PieChart } from "lucide-react";
import { useMoney } from "../contexts/currency.context";
import { numberFormatter } from "../utils/formatters.util";
import { budgetStatus } from "../utils/budget";
import { locale, tr } from "../i18n";
import EmptyState from "./EmptyState.component";
import Initial from "./Initial.component";
import MoneyFigure from "./MoneyFigure.component";
import type { Category, Summary } from "../types";

const TOP_CATEGORIES = 3;

/** Expenses, income and (beside a budget) the balance, as plain inline figures. */
function KindFigures({ summary, balance = false }: { summary: Summary; balance?: boolean }) {
  const money = useMoney();
  return (
    <dl className="fs-pair">
      <div data-kind="expense">
        <dt>{tr("Uscite")}</dt>
        <dd>{money(summary.expense)}</dd>
      </div>
      <div data-kind="income">
        <dt>{tr("Entrate")}</dt>
        <dd>{money(summary.income)}</dd>
      </div>
      {balance && (
        <div>
          <dt>{tr("Bilancio")}</dt>
          <dd>{money(summary.balance)}</dd>
        </div>
      )}
    </dl>
  );
}

/** Balance of a period as the big figure of the page. */
export function BalanceHero({
  eyebrow,
  summary,
  figureRef,
}: {
  eyebrow: string;
  summary: Summary;
  figureRef?: Ref<HTMLDivElement>;
}) {
  useTranslation();
  return (
    <section className="fs-hero" aria-label={eyebrow}>
      <p className="fs-eyebrow">{eyebrow}</p>
      <div ref={figureRef}>
        <MoneyFigure cents={summary.balance} />
      </div>
      <p className="fs-meta">{tr("Entrate meno spese del periodo selezionato.")}</p>
      <KindFigures summary={summary} />
    </section>
  );
}

/**
 * What is left of the monthly budget as the big figure (current month only).
 * The page wash follows data-tone: tint, orange from 85%, red over the limit.
 */
export function BudgetHero({
  limit,
  summary,
  daysLeft,
  figureRef,
}: {
  limit: number;
  summary: Summary;
  daysLeft: number;
  figureRef?: Ref<HTMLDivElement>;
}) {
  useTranslation();
  const money = useMoney();
  const spent = summary.expense;
  const status = budgetStatus(limit, spent);
  const over = status.remaining < 0;
  const tone = over ? "danger" : status.progress >= 85 ? "warning" : "ok";
  return (
    <section className="fs-hero" data-tone={tone} aria-label={tr("Budget del mese")}>
      <p className="fs-eyebrow">{tr(over ? "Limite superato di" : "Ti restano")}</p>
      <div ref={figureRef}>
        <MoneyFigure cents={Math.abs(status.remaining)} />
      </div>
      <div
        className="fs-progress"
        role="progressbar"
        aria-label={tr("Budget mensile utilizzato")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(status.progress)}
        aria-valuetext={tr("Spesi {{spent}} su {{limit}}", {
          spent: money(spent),
          limit: money(limit),
        })}
      >
        {/* Slides in from the left: a transform, no layout at every frame. */}
        <span style={{ translate: `${status.progress - 100}% 0` }} />
      </div>
      <p className="fs-meta">
        {tr("Hai usato {{spent}} di {{limit}}", { spent: money(spent), limit: money(limit) })}
        {" · "}
        {tr("{{count}} giorni alla fine del mese", { count: daysLeft })}
      </p>
      {tone !== "ok" && (
        <p className="fs-meta" data-alert>
          {tr(status.message)}
        </p>
      )}
      <KindFigures summary={summary} balance />
    </section>
  );
}

/** Where the money goes: one bar in the category colours, then the top ones as rows. */
export const CategorySpending = memo(function CategorySpending({
  summary,
  categories,
}: {
  summary: Summary;
  categories: Map<string, Category>;
}) {
  useTranslation();
  const money = useMoney();
  const listId = useId();
  const [expanded, setExpanded] = useState(false);
  const items = useMemo(
    () =>
      summary.byCategory
        .filter((item) => item.total > 0)
        .sort((a, b) => b.total - a.total)
        .map((item) => ({
          id: item._id,
          total: item.total,
          name: categories.get(item._id)?.name ?? tr("Categoria"),
          style: {
            "--fs-color": categories.get(item._id)?.color,
            "--fs-share": item.total,
          } as CSSProperties,
        })),
    [summary.byCategory, categories],
  );
  const percent = numberFormatter(locale(), { style: "percent", maximumFractionDigits: 1 });
  return (
    <section className="fs-section fs-section--categories">
      <div className="fs-section__head">
        <h2 className="fs-section__title">{tr("Dove vanno i soldi")}</h2>
        {items.length > TOP_CATEGORIES && (
          <button
            type="button"
            className="fs-link"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => setExpanded((value) => !value)}
          >
            {tr(expanded ? "Mostra meno" : "Tutte")}
          </button>
        )}
      </div>
      {!items.length ? (
        <EmptyState
          icon={<PieChart />}
          title={tr("Nessuna spesa")}
          text={tr("Le tue spese per categoria compariranno qui.")}
        />
      ) : (
        <>
          <div className="fs-split" aria-hidden="true">
            {items.map((item) => (
              <span key={item.id} style={item.style} />
            ))}
          </div>
          <ul id={listId} className="fs-rows">
            {items.slice(0, expanded ? undefined : TOP_CATEGORIES).map((item, index) => (
              <li key={item.id} className={index < TOP_CATEGORIES ? undefined : "ios-reveal"}>
                <div className="fs-row" style={item.style}>
                  <span className="fs-initial" aria-hidden="true">
                    <Initial name={item.name} />
                  </span>
                  <span className="fs-row__text">
                    <span className="fs-row__title">{item.name}</span>
                  </span>
                  <span className="fs-row__value">
                    <span>{money(item.total)}</span>
                    <small>{percent.format(item.total / summary.expense)}</small>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
});
