import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDownLeft, ArrowUpRight, List } from "lucide-react";
import { tr } from "../i18n";

export type TKindFilter = "all" | "expense" | "income";

/** The kinds of Movements: plain tabs, icon and name, with a sliding underline. */
export default function KindTabs({
  value,
  onChange,
}: {
  value: TKindFilter;
  onChange: (value: TKindFilter) => void;
}) {
  useTranslation();
  const tabs = [
    { value: "all", label: tr("Tutti"), icon: List },
    { value: "expense", label: tr("Spese"), icon: ArrowUpRight },
    { value: "income", label: tr("Entrate"), icon: ArrowDownLeft },
  ] as const;
  return (
    <div
      className="et-kinds"
      role="tablist"
      aria-label={tr("Tipo")}
      data-value={value}
      style={{ "--kind-index": tabs.findIndex((tab) => tab.value === value) } as CSSProperties}
    >
      {tabs.map(({ value: kind, label, icon: Icon }) => (
        <button
          key={kind}
          type="button"
          role="tab"
          aria-selected={value === kind}
          className="et-kind"
          onClick={() => onChange(kind)}
        >
          <Icon size={20} strokeWidth={2} aria-hidden="true" />
          <span className="et-kind__label">{label}</span>
        </button>
      ))}
      <span className="et-kinds__indicator" aria-hidden="true" />
    </div>
  );
}
