import { useState, type CSSProperties, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Shape } from "./LoadingShapes.component";
import { limitDays, recallLayout, type TLayoutKey } from "../utils/layout-memory.util";
import { tr } from "../i18n";
import "../styles/DangerZone.styles.css";
import "../styles/v2/Pagination.styles.css";
import "../styles/v2/Skeletons.styles.css";
import "../styles/Categories.styles.css";

/**
 * Skeletons built on the real iOS markup of each page, so the loading state
 * has exactly the size, radius and rhythm of the content that replaces it. What
 * depends on the data (rows, days, cards, height of the hero) takes the shape the
 * page had last time (utils/layout-memory.util.ts).
 */

/** At most this many rows: the others would be far below the screen. */
const MAX_ROWS = 20;
const DEFAULT_DAYS = [2, 2, 1];

const useLayout = (key: TLayoutKey) => useState(() => recallLayout(key))[0];

/** A skeleton line inside a box as tall as the real line of text. */
function TextLine({
  line,
  width,
  height,
  phoneOnly = false,
}: {
  /** px, or a CSS length such as "1lh" (the real line-height on every breakpoint). */
  line: number | string;
  width: CSSProperties["width"];
  height: number;
  /** A line that only exists where the text wraps: phones. */
  phoneOnly?: boolean;
}) {
  return (
    <span
      className={`ios-skeleton__text ${phoneOnly ? "ios-skeleton__phone-only" : ""}`}
      style={{ "--line": typeof line === "number" ? `${line}px` : line } as CSSProperties}
    >
      <Shape width={width} height={height} />
    </span>
  );
}

/** Full-width rows: initial, title and detail, value. By day for the movements. */
export function RowsSkeleton({
  rows = 0,
  days,
  detail = true,
}: {
  rows?: number;
  /** Movements: the rows of each day, under its header. */
  days?: number[];
  /** The second line under the title. */
  detail?: boolean;
}) {
  const row = (i: number) => (
    <li key={i}>
      <div className="fs-row">
        <Shape width={36} height={36} />
        <span className="fs-row__text">
          <TextLine line={21} width={`${46 + ((i * 17) % 34)}%`} height={14} />
          {detail && <TextLine line={18} width="34%" height={11} />}
        </span>
        <span className="fs-row__value ios-skeleton__value">
          <TextLine line={21} width={72} height={14} />
          {!detail && <TextLine line={18} width={34} height={11} />}
        </span>
      </div>
    </li>
  );
  if (!days) return <ul className="fs-rows">{Array.from({ length: rows }, (_, i) => row(i))}</ul>;
  return (
    <div className="fs-days">
      {days.map((count, day) => (
        <section key={day} className="fs-day">
          <div className="fs-day__title">
            <TextLine line={18} width={64 + (day % 4) * 14} height={11} />
          </div>
          <ul className="fs-rows">{Array.from({ length: count }, (_, i) => row(day + i))}</ul>
        </section>
      ))}
    </div>
  );
}

function SectionHead({ width, link = false }: { width: number; link?: boolean }) {
  return (
    <div className="fs-section__head">
      <TextLine line={25} width={width} height={17} />
      {link && <TextLine line={20} width={40} height={12} />}
    </div>
  );
}

/** The hero as tall as last time: long amounts shrink, notes wrap, warnings come and go. */
function useHeroSize(key: TLayoutKey): CSSProperties | undefined {
  const { hero } = useLayout(key);
  return hero?.width === window.innerWidth ? { height: hero.height } : undefined;
}

/** The big figure: eyebrow, amount, progress of the budget, inline figures. */
function HeroSkeleton({ budget, layout }: { budget: boolean; layout: TLayoutKey }) {
  return (
    <section className="fs-hero" style={useHeroSize(layout)}>
      <TextLine line={20} width={120} height={13} />
      <span className="fs-figure">
        <Shape width="68%" height="1em" />
      </span>
      {budget && <div className="fs-progress" />}
      <div className="fs-meta">
        <TextLine line={18} width="76%" height={11} />
      </div>
      <div className="fs-pair">
        {Array.from({ length: budget ? 3 : 2 }, (_, i) => (
          <div key={i}>
            <TextLine line={18} width={48} height={11} />
            <TextLine line={28} width={88} height={18} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** The bars alone, also while the code of the chart loads. */
export function ChartBarsSkeleton() {
  return (
    <div className="fs-chart ios-skeleton__bars">
      {[42, 68, 50, 82, 58, 92, 70, 84, 64, 76].map((height, i) => (
        <Shape key={i} width="100%" height={`${height}%`} />
      ))}
    </div>
  );
}

function ChartSkeleton() {
  return (
    <section className="fs-section">
      <SectionHead width={180} />
      <div className="fs-caption">
        <TextLine line={18} width="64%" height={11} />
      </div>
      <ChartBarsSkeleton />
    </section>
  );
}

/** Where the money goes: the split bar and the top three categories. */
function CategoriesSpendingSkeleton({ count = 4 }: { count?: number }) {
  return (
    <section className="fs-section">
      <SectionHead width={190} link={count > 3} />
      <div className="fs-split">
        <Shape width="100%" height={12} round />
      </div>
      <RowsSkeleton rows={Math.min(count, 3)} detail={false} />
    </section>
  );
}

/** Summaries, in the order of the pages: Home, or the year with its chart first. */
export function OverviewSkeleton({
  year = false,
  budget = false,
}: {
  year?: boolean;
  budget?: boolean;
}) {
  const key = year ? "annual" : budget ? "home-budget" : "home";
  const { spending, days = DEFAULT_DAYS } = useLayout(key);
  return (
    <div className="fs-stack ios-skeleton" aria-hidden="true">
      <HeroSkeleton budget={budget} layout={key} />
      {year && <ChartSkeleton />}
      <CategoriesSpendingSkeleton count={spending} />
      <section className="fs-section">
        <SectionHead width={year ? 210 : 170} link={!year} />
        <RowsSkeleton days={days} />
      </section>
      {!year && <ChartSkeleton />}
    </div>
  );
}

/** The pager under a list: its real capsule, with the arrows and two lines. */
function PagerSkeleton() {
  return (
    <div className="pagination-surface lg-pager">
      <div className="lg-pager__capsule ios-skeleton__pager">
        <Shape width={44} height={44} round />
        <span>
          <TextLine line={20} width={108} height={13} />
          <TextLine line={16} width={72} height={10} />
        </span>
        <Shape width={44} height={44} round />
      </div>
    </div>
  );
}

/** Movements: filtered balance, the days, then the pager. */
export function EntriesSkeleton({ rows }: { rows: number }) {
  const { days = Array.from({ length: 6 }, () => 2) } = useLayout("entries");
  return (
    <div className="fs-stack et-entries ios-skeleton" aria-hidden="true">
      <section className="fs-hero fs-hero--compact">
        <TextLine line={20} width={210} height={13} />
        <span className="fs-figure">
          <Shape width={210} height="1em" />
        </span>
        <div className="fs-meta">
          <TextLine line={18} width={96} height={11} />
        </div>
      </section>
      <RowsSkeleton days={limitDays(days, Math.min(rows, MAX_ROWS))} />
      <PagerSkeleton />
    </div>
  );
}

/** A group footnote: the real text, unseen, gives its lines in every language and width. */
function FooterLines({ text }: { text: string }) {
  return (
    <div className="ios-group__footer">
      <div className="ios-skeleton__copy">
        <span>{text}</span>
        <div>
          {["96%", "72%", "84%", "60%"].map((width) => (
            <TextLine key={width} line={18} width={width} height={11} />
          ))}
        </div>
      </div>
    </div>
  );
}

function GroupSkeleton({
  titleWidth,
  rows,
  footer,
  actions = false,
  flat = false,
  value = false,
  children,
}: {
  titleWidth: number;
  rows: number;
  /** The text of the footnote. */
  footer: string;
  /** Action rows (export, import, delete): the taller button cells, no chevron. */
  actions?: boolean;
  /** Full-width rows instead of an inset card. */
  flat?: boolean;
  /** The current choice before the chevron. */
  value?: boolean;
  /** What follows the footnote (the deletion card). */
  children?: ReactNode;
}) {
  return (
    <section className={`ios-group ${flat ? "fs-flat" : ""}`.trim()}>
      <div className="ios-group__head">
        <TextLine line={25} width={titleWidth} height={17} />
      </div>
      <div className="ios-group__card">
        {Array.from({ length: rows }, (_, i) => (
          <div className={`ios-cell ${actions ? "ios-cell--action" : ""}`} key={i}>
            <Shape width={30} height={30} />
            {actions ? (
              // Title and one-line description, as in the real buttons.
              <span className="ios-cell__label">
                <TextLine line={22} width={`${40 + ((i * 19) % 36)}%`} height={15} />
                <TextLine line={18} width="78%" height={11} />
                {/* Export and delete wrap to two lines on phones; import fits in one. */}
                {i !== 1 && <TextLine line={18} width="46%" height={11} phoneOnly />}
              </span>
            ) : (
              <>
                <TextLine line={22} width={`${40 + ((i * 19) % 36)}%`} height={15} />
                <span className="ios-cell__value">
                  {value && <Shape width={34} height={14} />}
                  <span className="ios-skeleton__chevron">
                    <Shape width={9} height={14} />
                  </span>
                </span>
              </>
            )}
          </div>
        ))}
      </div>
      <FooterLines text={footer} />
      {children}
    </section>
  );
}

/** Name and surname: text fields, with their glyph at the end. */
function ProfileSkeleton() {
  return (
    <section className="ios-group">
      <div className="ios-group__head">
        <TextLine line={25} width={80} height={17} />
      </div>
      <div className="ios-group__card">
        {[72, 96].map((width) => (
          <div key={width} className="ios-cell-block">
            <TextLine line={52} width={width} height={15} />
            <span className="mr-3 ml-auto">
              <Shape width={18} height={18} round />
            </span>
          </div>
        ))}
      </div>
      <FooterLines
        text={tr("Aggiungi il tuo nome e cognome. Entrambi i campi sono facoltativi.")}
      />
    </section>
  );
}

/** The deletion card (DangerZone): tile, title, description, full-width button. */
function DangerZoneSkeleton() {
  return (
    <div className="danger-zone mt-4">
      <div className="danger-zone__body">
        <div className="danger-zone__copy">
          <Shape width={40} height={40} />
          <div className="min-w-0 flex-1">
            <TextLine line={20} width={120} height={13} />
            <div className="danger-zone__description">
              <TextLine line="1lh" width="92%" height={11} />
              <TextLine line="1lh" width="56%" height={11} phoneOnly />
            </div>
          </div>
        </div>
        <span className="ios-skeleton__danger-button">
          <Shape width="100%" height="100%" />
        </span>
      </div>
    </div>
  );
}

/** Settings "Your data": export, import, then the deletion of the account. */
function DataSkeleton() {
  return (
    <GroupSkeleton
      titleWidth={90}
      rows={2}
      footer={tr(
        "L’importazione aggiunge categorie, sottocategorie e movimenti al tuo account. Importare più volte lo stesso backup può duplicare i movimenti.",
      )}
      actions
      flat
    >
      <DangerZoneSkeleton />
    </GroupSkeleton>
  );
}

/** Categories: one card each (initial, name, count, "Edit"), closed. */
export function CategoriesSkeleton() {
  const { cards = 6 } = useLayout("categories");
  return (
    <div className="et-categories ios-skeleton" aria-hidden="true">
      {Array.from({ length: Math.min(cards, MAX_ROWS) }, (_, i) => (
        <section key={i} className="et-category-card">
          <div className="et-category-card__head">
            <Shape width={42} height={42} />
            <span className="et-category-card__copy">
              <TextLine line={22} width={76 + (i % 3) * 20} height={14} />
              <TextLine line={18} width={100} height={11} />
            </span>
            {/* "Edit": the real pill. */}
            <span className="et-category-card__edit">
              <TextLine line="1lh" width={56} height={12} />
            </span>
            <span className="ios-skeleton__chevron ios-skeleton__chevron--down">
              <Shape width={14} height={9} />
            </span>
          </div>
        </section>
      ))}
    </div>
  );
}

/** Settings: the monthly budget, then one column of grouped forms, data last. */
export function SettingsSkeleton() {
  const { t } = useTranslation();
  return (
    <div className="ios-page ios-skeleton" aria-hidden="true">
      <section className="fs-hero et-settings-hero" style={useHeroSize("settings")}>
        <TextLine line={20} width={130} height={13} />
        <span className="fs-figure">
          <Shape width="60%" height="1em" />
        </span>
        <div className="fs-meta">
          <TextLine line={18} width="88%" height={11} />
          <TextLine line={18} width={96} height={11} phoneOnly />
        </div>
        {/* Currency. */}
        <div className="ios-hero__pills">
          <span className="ios-hero__pill">
            <TextLine line="1lh" width={84} height={11} />
          </span>
        </div>
      </section>
      <ProfileSkeleton />
      <GroupSkeleton
        titleWidth={70}
        rows={1}
        footer={tr("Cambiare valuta non converte gli importi già registrati.")}
        value
      />
      <section className="ios-group">
        <div className="ios-group__head">
          <TextLine line={25} width={190} height={17} />
        </div>
        <div className="ios-group__card et-budget">
          <div className="ios-amount">
            <TextLine line="1.1em" width={190} height={44} />
          </div>
        </div>
        <FooterLines
          text={tr("Vuoto: nessun limite. Il residuo compare nel riepilogo del mese corrente.")}
        />
      </section>
      <GroupSkeleton
        titleWidth={100}
        rows={1}
        footer={tr(
          "Usa almeno 10 caratteri. Dopo il cambio, le altre sessioni dovranno accedere di nuovo.",
        )}
      />
      <section className="ios-group">
        <div className="ios-group__head">
          <TextLine line={25} width={110} height={17} />
        </div>
        <div className="ios-group__card ios-group__card--padded lg-clarity">
          <div className="lg-clarity__preview">
            <Shape width="100%" height="100%" />
          </div>
          <span className="lg-clarity__label">
            <TextLine line="1lh" width="45%" height={13} />
          </span>
          <div className="lg-clarity__row">
            <TextLine line={28} width="100%" height={8} />
          </div>
        </div>
        <FooterLines text={t("settings.appearance.glassHint")} />
      </section>
      <DataSkeleton />
    </div>
  );
}
