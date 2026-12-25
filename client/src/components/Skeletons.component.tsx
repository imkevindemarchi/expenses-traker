import type { CSSProperties, ReactNode } from "react";
import { Shape } from "./LoadingShapes.component";
import "../styles/DangerZone.styles.css";
import "../styles/v2/Pagination.styles.css";
import "../styles/v2/Skeletons.styles.css";
import "../styles/Categories.styles.css";

/**
 * Skeletons built on the real iOS markup of each page, so the loading state
 * has exactly the size, radius and rhythm of the content that replaces it.
 */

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

function SectionTitle({ width }: { width: number }) {
  return (
    <div className="ios-analytics__section-title">
      <TextLine line={28} width={width} height={18} />
    </div>
  );
}

/** Rows of an inset grouped list: icon, two lines, value (Movements, categories). */
export function RowsSkeleton({
  rows,
  meter = false,
  chevron = true,
  list = false,
  wrapOnPhone = false,
  pie = false,
}: {
  rows: number;
  meter?: boolean;
  /** Expenses by category: the pie on top of the rows, in the same card. */
  pie?: boolean;
  chevron?: boolean;
  /** Movement rows: the card of EntryList (et-entry-list) instead of a stats list. */
  list?: boolean;
  /** The title wraps to a second line on phones (the Movements summary). */
  wrapOnPhone?: boolean;
}) {
  return (
    <div className={`ios-analytics__card ${list ? "et-entry-list" : "ios-analytics__list"}`}>
      {pie && (
        <div className="et-category-pie">
          <Shape width={184} height={184} round />
        </div>
      )}
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className={`ios-analytics__row ${chevron ? "" : "ios-analytics__row--static"} ${meter ? "ios-analytics__row--meter" : ""} ${list ? "et-entry-row" : ""}`}
        >
          <Shape width={30} height={30} />
          <span className="ios-analytics__row-label">
            <TextLine line={22} width={`${46 + ((i * 17) % 34)}%`} height={15} />
            {wrapOnPhone && <TextLine line={22} width="40%" height={15} phoneOnly />}
            <TextLine line={18} width="38%" height={11} />
          </span>
          <TextLine line={22} width={72} height={15} />
          {chevron && <span />}
          {meter && (
            <span className="ios-analytics__meter">
              <span style={{ width: `${30 + ((i * 15) % 60)}%`, background: "transparent" }} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** The footnote under a section (.ios-analytics__footnote, 13/18). */
function Footnote({ width }: { width: CSSProperties["width"] }) {
  return (
    <div className="ios-analytics__footnote">
      <TextLine line={18} width={width} height={11} />
    </div>
  );
}

function ChartSkeleton({ titleWidth }: { titleWidth: number }) {
  return (
    <section className="ios-analytics__section ios-analytics__chart-section et-pair">
      <SectionTitle width={titleWidth} />
      <div className="ios-analytics__card ios-analytics__chart">
        <div className="ios-analytics__caption">
          <TextLine line={18} width="64%" height={11} />
        </div>
        <div className="ios-analytics__chart-canvas ios-skeleton__bars">
          {[42, 68, 50, 82, 58, 92, 70, 84, 64, 76].map((height, i) => (
            <Shape key={i} width="100%" height={`${height}%`} />
          ))}
        </div>
      </div>
    </section>
  );
}

/** The balance hero: eyebrow, total, caption, income/expense split and legend. */
function HeroSkeleton() {
  return (
    <section className="ios-analytics__card ios-analytics__hero">
      <TextLine line={20} width={140} height={14} />
      <span className="ios-skeleton__text ios-skeleton__text--hero">
        <Shape width="52%" height="78%" />
      </span>
      <TextLine line={18} width={240} height={11} />
      <div className="ios-analytics__split">
        <Shape width="48%" height={10} round />
        <Shape width="52%" height={10} round />
      </div>
      <div className="ios-analytics__legend">
        {[0, 1].map((i) => (
          <div key={i}>
            <Shape width={10} height={10} round />
            <Shape width="40%" height={14} />
            <span className="ios-skeleton__push" />
            <Shape width={84} height={16} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Expenses by category: title, rows with their meter, total footnote. */
function CategoriesSpendingSkeleton() {
  return (
    <section className="ios-analytics__section et-pair">
      <SectionTitle width={190} />
      <RowsSkeleton rows={4} pie chevron={false} />
      <Footnote width={150} />
    </section>
  );
}

/**
 * Summaries, section by section in the order of the pages:
 * month — hero, budget, chart, categories, latest movements ("See all");
 * year — hero, chart, categories, latest movements of the year.
 */
export function OverviewSkeleton({
  layout,
  budget = false,
}: {
  layout: "month" | "year";
  budget?: boolean;
}) {
  return (
    <div className="ios-analytics__grid ios-skeleton" aria-hidden="true">
      <HeroSkeleton />
      {layout === "month" ? (
        <>
          {budget && (
            <section className="ios-analytics__section et-span-all">
              <SectionTitle width={160} />
              <RowsSkeleton rows={1} meter chevron={false} />
              <Footnote width="60%" />
            </section>
          )}
          <ChartSkeleton titleWidth={180} />
          <CategoriesSpendingSkeleton />
          <section className="ios-analytics__section et-span-all">
            <div className="ios-group__head">
              <TextLine line={28} width={170} height={18} />
              <span className="ios-group__action">
                <TextLine line="1lh" width={70} height={13} />
              </span>
            </div>
            <RowsSkeleton rows={5} list />
          </section>
        </>
      ) : (
        <>
          <ChartSkeleton titleWidth={180} />
          <CategoriesSpendingSkeleton />
          <section className="ios-analytics__section et-span-all">
            <SectionTitle width={210} />
            <RowsSkeleton rows={5} list />
          </section>
        </>
      )}
    </div>
  );
}

/** The pager under a list: its real capsule, with the arrows and two lines. */
function PagerSkeleton() {
  return (
    <div className="pagination-surface lg-pager sm:mt-5">
      <div className="lg-pager__capsule ios-skeleton__pager">
        <Shape width={44} height={44} round />
        <span>
          <TextLine line={20} width={92} height={13} />
          <TextLine line={16} width={72} height={10} />
        </span>
        <Shape width={44} height={44} round />
      </div>
    </div>
  );
}

/** Movements: filtered balance, the list, then the pager. */
export function EntriesSkeleton({ rows }: { rows: number }) {
  return (
    <div className="ios-analytics__grid et-entries ios-skeleton" aria-hidden="true">
      <RowsSkeleton rows={1} chevron={false} wrapOnPhone />
      <RowsSkeleton rows={Math.min(rows, 12)} list />
      <PagerSkeleton />
    </div>
  );
}

/** A group footnote: its lines, plus the ones it wraps to on phones. */
function FooterLines({ lines, phone = lines }: { lines: number; phone?: number }) {
  const total = Math.max(lines, phone);
  return (
    <div className="ios-group__footer">
      {Array.from({ length: total }, (_, i) => (
        <TextLine
          key={i}
          line={18}
          width={i === total - 1 ? "72%" : "100%"}
          height={11}
          // The extra phone lines sit before the last one, so desktop still ends short.
          phoneOnly={i >= lines - 1 && i < total - 1}
        />
      ))}
    </div>
  );
}

function GroupSkeleton({
  titleWidth,
  rows,
  footer = false,
  actions = false,
  phoneFooter,
  className = "",
  children,
}: {
  titleWidth: number;
  rows: number;
  /** The footnote, or how many lines it wraps to. */
  footer?: boolean | number;
  /** Action rows (export, import, delete): the taller button cells, no chevron. */
  actions?: boolean;
  /** Lines of the footnote on phones, where it wraps more. */
  phoneFooter?: number;
  className?: string;
  /** What follows the footnote (the deletion card). */
  children?: ReactNode;
}) {
  return (
    <section className={`ios-group ${className}`.trim()}>
      <div className="ios-group__head">
        <TextLine line={28} width={titleWidth} height={18} />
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
                <Shape width={9} height={14} />
              </>
            )}
          </div>
        ))}
      </div>
      {footer !== false && <FooterLines lines={footer === true ? 1 : footer} phone={phoneFooter} />}
      {children}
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
function DataSkeleton({ className }: { className: string }) {
  return (
    <GroupSkeleton
      titleWidth={90}
      rows={2}
      footer={2}
      phoneFooter={3}
      actions
      className={className}
    >
      <DangerZoneSkeleton />
    </GroupSkeleton>
  );
}

/** Categories: one card per category (icon, name, count, "Edit") with its rows. */
export function CategoriesSkeleton() {
  return (
    <div className="et-categories ios-skeleton" aria-hidden="true">
      {[2, 1, 2, 1, 2].map((rows, i) => (
        <section key={i} className="et-category-card">
          <div className="et-category-card__head">
            <Shape width={42} height={42} />
            <span className="et-category-card__copy">
              <TextLine line={22} width={90 + (i % 3) * 30} height={16} />
              <TextLine line={18} width={100} height={11} />
            </span>
            {/* "Edit": the real pill. */}
            <span className="et-category-card__edit">
              <TextLine line="1lh" width={56} height={12} />
            </span>
          </div>
          <div className="et-category-card__list">
            {Array.from({ length: rows }, (_, row) => (
              <div className="ios-category" key={row}>
                <div className="ios-cell ios-category__open">
                  <Shape width={32} height={32} />
                  <TextLine line={22} width={`${40 + ((row * 19 + i * 7) % 36)}%`} height={15} />
                  <Shape width={9} height={14} />
                </div>
                <span className="ios-category__delete">
                  <Shape width={17} height={17} />
                </span>
              </div>
            ))}
            {/* "New subcategory" */}
            <div className="ios-cell ios-cell--action">
              <Shape width={32} height={32} />
              <TextLine line={22} width="62%" height={15} />
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * Settings: hero, then the grouped sections in two columns on wide screens
 * (profile, currency, monthly limit dial, data | security, appearance).
 */
export function SettingsSkeleton() {
  return (
    <div className="ios-page ios-page--split ios-skeleton" aria-hidden="true">
      <section className="ios-hero ios-page__wide">
        <TextLine line={20} width={170} height={14} />
        <span className="ios-skeleton__text ios-skeleton__text--hero">
          <Shape width={180} height="78%" />
        </span>
        <div className="ios-hero__caption">
          <TextLine line={18} width={230} height={11} />
          <TextLine line={18} width={150} height={11} phoneOnly />
        </div>
        {/* Currency and current limit. */}
        <div className="ios-hero__pills">
          <span className="ios-hero__pill">
            <TextLine line="1lh" width={84} height={11} />
          </span>
          <span className="ios-hero__pill" data-muted>
            <TextLine line="1lh" width={132} height={11} />
          </span>
        </div>
      </section>
      <div className="ios-page__column">
        <GroupSkeleton titleWidth={80} rows={2} footer phoneFooter={2} />
        <GroupSkeleton titleWidth={70} rows={1} footer />
        <section className="ios-group">
          <div className="ios-group__head">
            <TextLine line={28} width={190} height={18} />
          </div>
          <div className="ios-group__card et-dial">
            <div className="et-dial__row">
              <span className="et-dial__unit" data-field="whole">
                <Shape width="100%" height={64} />
                <TextLine line={16} width={18} height={10} />
              </span>
              <span className="et-dial__sep" />
              <span className="et-dial__unit" data-field="cents">
                <Shape width="100%" height={64} />
                <TextLine line={16} width={34} height={10} />
              </span>
            </div>
          </div>
          <FooterLines lines={1} phone={2} />
        </section>
        <DataSkeleton className="ios-skeleton__split-only" />
      </div>
      <div className="ios-page__column">
        <GroupSkeleton titleWidth={100} rows={1} footer phoneFooter={2} />
        <section className="ios-group">
          <div className="ios-group__head">
            <TextLine line={28} width={110} height={18} />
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
          <FooterLines lines={1} phone={2} />
        </section>
        <DataSkeleton className="ios-skeleton__stack-only" />
      </div>
    </div>
  );
}
