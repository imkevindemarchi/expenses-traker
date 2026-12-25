import { lazy, Suspense, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import FloatingButton from "../components/FloatingButton.component";
import PeriodPicker from "../components/PeriodPicker.component";
import ReportPdfButton from "../components/ReportPdfButton.component";
import EntryList from "../components/EntryList.component";
import { BalanceHero, BudgetHero, CategorySpending } from "../components/MoneySummary.component";
import {
  ChartBarsSkeleton,
  OverviewSkeleton,
  RowsSkeleton,
} from "../components/Skeletons.component";
import useLayoutMemory from "../hooks/useLayoutMemory.hook";
import useScrolledPast from "../hooks/useScrolledPast.hook";
import { useMoney } from "../contexts/currency.context";
import { daysLeftInMonth } from "../utils/entry-days.util";
import { recallLayout } from "../utils/layout-memory.util";
import { today } from "../api";
import type { TReportSource } from "../utils/report-file.util";
import { tr } from "../i18n";
import type { Category, Entry, Subcategory, Summary, User } from "../types";
import "../styles/v2/Analytics.styles.css";
import "../styles/v2/Expenses.styles.css";

const DailyTrendChart = lazy(() =>
  import("../components/MoneyCharts.component").then((module) => ({
    default: module.DailyTrendChart,
  })),
);

/** Home: the month at a glance, straight on the page (v3/Fullscreen.styles.css). */
export default function DashboardPage({
  user,
  month,
  onMonthChange,
  summary,
  summaryLoading,
  categoriesLoading,
  entries,
  entriesLoading,
  categories,
  subcategories,
  onOpenEntry,
  onCreateEntry,
  onSeeAll,
}: {
  user: User;
  month: string;
  onMonthChange: (month: string) => void;
  summary: Summary;
  summaryLoading: boolean;
  categoriesLoading: boolean;
  entries: Entry[];
  entriesLoading: boolean;
  categories: Map<string, Category>;
  subcategories: Map<string, Subcategory>;
  onOpenEntry: (entry: Entry) => void;
  onCreateEntry: () => void;
  onSeeAll: () => void;
}) {
  useTranslation();
  const money = useMoney();
  const [figureRef, figurePast] = useScrolledPast();
  const limit = month === today().slice(0, 7) ? user.monthlyBudgetCents : null;
  const loading = summaryLoading || categoriesLoading;
  const layoutKey = limit != null ? "home-budget" : "home";
  const recent = useMemo(() => entries.slice(0, 5), [entries]);
  useLayoutMemory(layoutKey, !loading && !entriesLoading, {
    entries: recent,
    spending: summary.byCategory.filter((item) => item.total > 0).length,
  });
  const daily = useMemo(() => {
    const [year, number] = month.split("-").map(Number);
    const days = new Date(year, number, 0).getDate();
    const values = Array.from({ length: days }, () => ({ expense: 0, income: 0 }));
    for (const item of summary.daily) {
      const day = Number(item._id.date.slice(-2));
      if (values[day - 1]) values[day - 1][item._id.kind] += item.total;
    }
    return {
      labels: values.map((_, index) => String(index + 1)),
      income: values.map((value) => value.income),
      expense: values.map((value) => value.expense),
    };
  }, [month, summary.daily]);

  const report = useMemo<TReportSource | null>(
    () =>
      loading
        ? null
        : {
            kind: "month",
            period: month,
            summary,
            categories,
            subcategories,
            currency: user.currency,
          },
    [loading, month, summary, categories, subcategories, user.currency],
  );

  return (
    <main className="analytics-page ios-analytics fs-page">
      <div className="analytics-content mx-auto flex w-full flex-col">
        <h1 className="sr-only">{tr("Riepilogo mensile")}</h1>
        <PeriodPicker
          value={month}
          onChange={onMonthChange}
          collapsed={figurePast}
          detail={
            loading ? undefined : money(limit != null ? limit - summary.expense : summary.balance)
          }
        />

        {loading ? (
          <OverviewSkeleton budget={limit != null} />
        ) : (
          <div className="fs-stack">
            {limit != null ? (
              <BudgetHero
                limit={limit}
                summary={summary}
                daysLeft={daysLeftInMonth(today())}
                figureRef={figureRef}
              />
            ) : (
              <BalanceHero
                eyebrow={tr("Bilancio del mese")}
                summary={summary}
                figureRef={figureRef}
              />
            )}

            <CategorySpending summary={summary} categories={categories} />

            <section className="fs-section">
              <div className="fs-section__head">
                <h2 className="fs-section__title">{tr("Movimenti recenti")}</h2>
                <button type="button" className="fs-link" onClick={onSeeAll}>
                  {tr("Tutti")}
                </button>
              </div>
              {entriesLoading ? (
                <div className="ios-skeleton" aria-hidden="true">
                  <RowsSkeleton days={recallLayout(layoutKey).days ?? [2, 2, 1]} />
                </div>
              ) : (
                <EntryList
                  entries={recent}
                  categories={categories}
                  subcategories={subcategories}
                  onOpen={onOpenEntry}
                />
              )}
            </section>

            <section className="fs-section">
              <div className="fs-section__head">
                <h2 className="fs-section__title">{tr("Andamento del mese")}</h2>
              </div>
              <p className="fs-caption">{tr("Come si muove il tuo denaro, giorno per giorno.")}</p>
              <div className="fs-chart">
                {summary.count > 0 ? (
                  <Suspense
                    fallback={
                      <div className="ios-skeleton" aria-hidden="true">
                        <ChartBarsSkeleton />
                      </div>
                    }
                  >
                    <DailyTrendChart {...daily} />
                  </Suspense>
                ) : (
                  <p className="fs-empty">{tr("Nessun movimento nel mese.")}</p>
                )}
              </div>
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
