import { annualYear } from "../utils/annual-year";
import { useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Plus, TriangleAlert } from "lucide-react";
import { api, today } from "../api";
import { tr, locale } from "../i18n";
import type { AnnualSummary, Entry, Category, Subcategory } from "../types";
import FloatingButton from "../components/FloatingButton.component";
import PeriodPicker from "../components/PeriodPicker.component";
import ReportPdfButton from "../components/ReportPdfButton.component";
import EntryList from "../components/EntryList.component";
import EmptyState from "../components/EmptyState.component";
import { MonthlyBarsChart } from "../components/MoneyCharts.component";
import { BalanceHero, CategorySpending } from "../components/MoneySummary.component";
import { OverviewSkeleton } from "../components/Skeletons.component";
import useLayoutMemory from "../hooks/useLayoutMemory.hook";
import useScrolledPast from "../hooks/useScrolledPast.hook";
import { CurrencyContext, useMoney } from "../contexts/currency.context";
import { dateFormatter } from "../utils/formatters.util";
import { annualMonths } from "../utils/annual";
import type { TReportSource } from "../utils/report-file.util";
import "../styles/v2/Analytics.styles.css";
import "../styles/v2/Expenses.styles.css";

/** The year at a glance, with the same layout as Home. */
export default function AnnualPage({
  refresh,
  categories,
  subcategories,
  onOpenEntry,
  onCreateEntry,
}: {
  refresh: number;
  categories: Map<string, Category>;
  subcategories: Map<string, Subcategory>;
  onOpenEntry: (entry: Entry) => void;
  onCreateEntry: () => void;
}) {
  useTranslation();
  const money = useMoney();
  const currency = useContext(CurrencyContext);
  const [figureRef, figurePast] = useScrolledPast();
  const [params, setParams] = useSearchParams();
  const currentYear = Number(today().slice(0, 4));
  const year = annualYear(params.get("year"), currentYear);
  const [summary, setSummary] = useState<AnnualSummary | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setSummary(null);
    setError("");
    api<AnnualSummary>(`/annual-summary?year=${year}`, { signal: controller.signal })
      .then((result) => {
        if (active) setSummary(result);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Si è verificato un errore.");
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [year, refresh]);

  const months = useMemo(() => {
    if (!summary) return null;
    const items = annualMonths(year, summary.monthly);
    return {
      labels: items.map((month) =>
        dateFormatter(locale(), { month: "short" }).format(new Date(month.month + "-01T12:00:00Z")),
      ),
      income: items.map((month) => month.income),
      expense: items.map((month) => month.expense),
    };
  }, [summary, year]);

  useLayoutMemory("annual", Boolean(summary), {
    entries: summary?.entries,
    spending: summary?.byCategory.filter((item) => item.total > 0).length,
  });

  const report = useMemo<TReportSource | null>(
    () =>
      summary && categories.size > 0
        ? { kind: "year", period: year, summary, categories, subcategories, currency }
        : null,
    [summary, year, categories, subcategories, currency],
  );

  return (
    <main className="analytics-page ios-analytics fs-page">
      <div className="analytics-content mx-auto flex w-full flex-col">
        <h1 className="sr-only">{tr("Riepilogo annuale")}</h1>
        <PeriodPicker
          mode="year"
          value={year}
          onChange={(value) => setParams({ year: value })}
          collapsed={figurePast}
          detail={summary ? money(summary.balance) : undefined}
        />

        {error ? (
          <EmptyState
            icon={<TriangleAlert />}
            title={tr("Si è verificato un errore.")}
            text={tr(error)}
          />
        ) : !summary || !months ? (
          <OverviewSkeleton year />
        ) : (
          <div className="fs-stack">
            <BalanceHero
              eyebrow={tr("Bilancio dell’anno")}
              summary={summary}
              figureRef={figureRef}
            />

            <section className="fs-section">
              <div className="fs-section__head">
                <h2 className="fs-section__title">{tr("Andamento dell’anno")}</h2>
              </div>
              <p className="fs-caption">{tr("Entrate e spese di ogni mese dell’anno.")}</p>
              <div className="fs-chart">
                {summary.count > 0 ? (
                  <MonthlyBarsChart {...months} />
                ) : (
                  <p className="fs-empty">{tr("Nessun movimento nell’anno.")}</p>
                )}
              </div>
            </section>

            <CategorySpending summary={summary} categories={categories} />

            <section className="fs-section">
              <div className="fs-section__head">
                <h2 className="fs-section__title">{tr("Ultimi movimenti dell’anno")}</h2>
              </div>
              <EntryList
                entries={summary.entries}
                categories={categories}
                subcategories={subcategories}
                onOpen={onOpenEntry}
              />
            </section>
          </div>
        )}
      </div>

      <div className="mobile-floating-actions fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 max-[359px]:gap-2">
        <ReportPdfButton source={report} />
        <FloatingButton
          alwaysVisibleOnMobile
          primary
          ariaLabel={tr("Nuovo movimento")}
          icon={<Plus size={28} />}
          onClick={onCreateEntry}
        />
      </div>
    </main>
  );
}
