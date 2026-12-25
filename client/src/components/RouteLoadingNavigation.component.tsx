import { Check, ChevronLeft } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import FloatingButton from "./FloatingButton.component";
import { useTranslation } from "react-i18next";
import { tr } from "../i18n";
import { ROUTE_PATHS } from "../routes/routes.config";

/** The settings actions while their code loads: "back" works, "save" waits. */
export default function RouteLoadingNavigation() {
  useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  if (location.pathname !== ROUTE_PATHS.settings) return null;
  return (
    <div className="floating-actions mobile-floating-actions settings-floating-actions fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2">
      <FloatingButton
        alwaysVisibleOnMobile
        ariaLabel={tr("Indietro")}
        icon={<ChevronLeft size={27} />}
        onClick={() =>
          location.key === "default"
            ? navigate(ROUTE_PATHS.dashboard, { replace: true })
            : navigate(-1)
        }
      />
      <FloatingButton
        alwaysVisibleOnMobile
        type="submit"
        ariaLabel={tr("Salva")}
        icon={<Check size={26} strokeWidth={2.6} />}
        disabled
      />
    </div>
  );
}
