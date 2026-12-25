import { useLocation, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import RouteLoadingNavigation from "./RouteLoadingNavigation.component";
import Header from "./Header.component";
import FloatingButton from "./FloatingButton.component";
import PeriodPicker from "./PeriodPicker.component";
import ReportPdfButton from "./ReportPdfButton.component";
import { OverviewSkeleton, SettingsSkeleton } from "./Skeletons.component";
import { annualYear } from "../utils/annual-year";
import { today } from "../api";
import { tr } from "../i18n";
import { ROUTE_PATHS } from "../routes/routes.config";
import { requestPaletteAction } from "../utils/command-palette.util";
import { Plus } from "lucide-react";
import "../styles/v2/Analytics.styles.css";
import "../styles/v2/Expenses.styles.css";

/** The lazy pages (annual summary, settings) while their code loads. */
function RouteSkeletonContent() {
  useTranslation();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  if (pathname === ROUTE_PATHS.annual)
    return (
      <main className="analytics-page ios-analytics fs-page">
        <div className="analytics-content mx-auto flex w-full flex-col">
          <h1 className="sr-only">{tr("Riepilogo annuale")}</h1>
          <PeriodPicker
            mode="year"
            value={annualYear(params.get("year"), Number(today().slice(0, 4)))}
            onChange={(year) => setParams({ year })}
          />
          <OverviewSkeleton year />
        </div>
        <div className="mobile-floating-actions fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 max-[359px]:gap-2">
          <ReportPdfButton />
          <FloatingButton
            alwaysVisibleOnMobile
            primary
            ariaLabel={tr("Nuovo movimento")}
            icon={<Plus size={28} />}
            onClick={() => requestPaletteAction({ type: "new-entry" })}
          />
        </div>
      </main>
    );
  if (pathname === ROUTE_PATHS.settings)
    return (
      <main className="subscription-settings-page ios-settings fs-page">
        <Header title={tr("Impostazioni")} />
        <SettingsSkeleton />
      </main>
    );
  return null;
}

export default function RouteSkeleton() {
  return (
    <>
      <RouteSkeletonContent />
      <RouteLoadingNavigation />
    </>
  );
}
