import type { jsPDF } from "jspdf";
import type { AnnualSummary, Category, Entry, Subcategory, Summary } from "../types/index.ts";
import { annualMonths } from "./annual.ts";
import { groupByDay } from "./entry-days.util.ts";
import { dateFormatter, numberFormatter } from "./formatters.util.ts";

/**
 * The PDF report of a month or of a year: A4, always light, drawn with jsPDF.
 * No app state in here: the texts, the language and the font come from the
 * caller (ReportPdfButton), so it also runs in the tests.
 */
type TReportBase = {
  categories: Map<string, Category>;
  subcategories: Map<string, Subcategory>;
  currency: string;
};
export type TMonthReport = TReportBase & {
  kind: "month";
  /** YYYY-MM */
  period: string;
  summary: Summary;
  entries: Entry[];
};
export type TYearReport = TReportBase & {
  kind: "year";
  /** YYYY */
  period: string;
  summary: AnnualSummary;
};
export type TReport = TMonthReport | TYearReport;

type TReportTools = {
  JsPdf: typeof jsPDF;
  tr: (message: string, values?: Record<string, unknown>) => string;
  locale: string;
  /** "Dicembre 2026" or "2026". */
  periodName: string;
  /** Base64 TTF files: the built-in PDF fonts miss many characters. */
  fonts: { regular: string; semibold: string };
  /** The app icon: a base64 square PNG. */
  icon: string;
};
type TWeight = "normal" | "bold";
type TColor = string;
type TTextOptions = {
  size?: number;
  weight?: TWeight;
  color?: TColor;
  align?: "left" | "right" | "center";
  /** Longer texts end with an ellipsis. */
  width?: number;
};

/* A sheet of paper has no theme: these are the light colours of the app. The
   greens and reds of the texts are darker than the tint, to be readable. */
const COLOR = {
  tint: "#2eb82e",
  income: "#1c7f1c",
  expense: "#d70015",
  label: "#1d1d1f",
  secondary: "#6e6e73",
  tertiary: "#a1a1a6",
  fill: "#f5f5f7",
  track: "#ececf0",
  line: "#e2e2e7",
  neutral: "#8e8e93",
} as const;

/* Millimetres. */
const PAGE = { width: 210, height: 297, margin: 18, top: 28, bottom: 275 };
const RIGHT = PAGE.width - PAGE.margin;
const WIDTH = PAGE.width - PAGE.margin * 2;
const POINT = 0.3528;
const MAX_YEAR_CATEGORIES = 12;
const FONT = "Inter";

/** The figures of a list of movements, so that totals and rows always agree. */
export function summarize(entries: Entry[]): Summary {
  const byCategory = new Map<string, number>();
  let income = 0;
  let expense = 0;
  for (const { kind, amountCents, category } of entries) {
    if (kind === "income") income += amountCents;
    else {
      expense += amountCents;
      byCategory.set(category, (byCategory.get(category) ?? 0) + amountCents);
    }
  }
  return {
    income,
    expense,
    balance: income - expense,
    count: entries.length,
    byCategory: [...byCategory].map(([_id, total]) => ({ _id, total })),
    daily: [],
  };
}

const capitalize = (text: string, locale: string) =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
const atNoon = (date: string) => new Date(`${date}T12:00:00Z`);

export function renderReport(report: TReport, tools: TReportTools): jsPDF {
  const { tr, locale } = tools;
  const doc = new tools.JsPdf({ unit: "mm", format: "a4", compress: true });
  for (const [style, data] of [
    ["normal", tools.fonts.regular],
    ["bold", tools.fonts.semibold],
  ]) {
    doc.addFileToVFS(`${FONT}-${style}.ttf`, data);
    doc.addFont(`${FONT}-${style}.ttf`, FONT, style);
  }

  // ---------- Texts ----------
  const money = (cents: number) =>
    numberFormatter(locale, { style: "currency", currency: report.currency }).format(cents / 100);
  const signed = (cents: number) =>
    `${cents > 0 ? "+" : cents < 0 ? "−" : ""}${money(Math.abs(cents))}`;
  const percent = (ratio: number) =>
    numberFormatter(locale, { style: "percent", maximumFractionDigits: 0 }).format(ratio);
  const share = (value: number, total: number) => {
    const ratio = total > 0 ? value / total : 0;
    return ratio > 0 && ratio < 0.01 ? `< ${percent(0.01)}` : percent(ratio);
  };
  const date = (value: string, options: Intl.DateTimeFormatOptions) =>
    dateFormatter(locale, options).format(atNoon(value));
  const monthName = (month: string) => date(`${month}-01`, { month: "long" });
  const { periodName } = tools;
  const title =
    report.kind === "year"
      ? tr("Resoconto {{year}}", { year: periodName })
      : tr("Resoconto di {{month}}", { month: periodName });

  /** Characters the font does not have (emoji) would print as empty boxes. */
  const printable = (text: string) => {
    const { metadata } = doc.getFont() as unknown as {
      metadata: { characterToGlyph: (code: number) => number };
    };
    return [...text.normalize("NFC").replace(/[\u202f\u2009]/g, "\u00a0")]
      .filter((char) => {
        const code = char.codePointAt(0)!;
        return code <= 0xffff && metadata.characterToGlyph(code) > 0;
      })
      .join("")
      .trim();
  };
  const setFont = (size: number, weight: TWeight) => {
    doc.setFont(FONT, weight);
    doc.setFontSize(size);
  };
  const fit = (text: string, width: number) => {
    if (doc.getTextWidth(text) <= width) return text;
    let short = text;
    while (short && doc.getTextWidth(`${short.trimEnd()}…`) > width) short = short.slice(0, -1);
    return `${short.trimEnd()}…`;
  };
  /** Writes on a baseline and returns the width of the text. */
  const write = (text: string, x: number, y: number, options: TTextOptions = {}) => {
    const { size = 9.5, weight = "normal", color = COLOR.label, align = "left", width } = options;
    setFont(size, weight);
    doc.setTextColor(color);
    const clean = printable(text);
    const shown = width ? fit(clean, width) : clean;
    doc.text(shown, x, y, { align });
    return doc.getTextWidth(shown);
  };
  const line = (y: number, color: TColor = COLOR.line) => {
    doc.setDrawColor(color);
    doc.setLineWidth(0.2);
    doc.line(PAGE.margin, y, RIGHT, y);
  };
  const box = (x: number, y: number, w: number, h: number, radius: number, color: TColor) => {
    doc.setFillColor(color);
    const r = Math.min(radius, w / 2, h / 2);
    doc.roundedRect(x, y, w, h, r, r, "F");
  };
  const bar = (
    x: number,
    y: number,
    w: number,
    h: number,
    ratio: number,
    color: TColor,
    track = true,
  ) => {
    if (track) box(x, y, w, h, h / 2, COLOR.track);
    if (ratio > 0) box(x, y, Math.max(h, w * Math.min(1, ratio)), h, h / 2, color);
  };

  // ---------- Page flow ----------
  let y = 0;
  /** Starts a new page when the next block does not fit; true when it did. */
  const ensure = (height: number) => {
    if (y + height <= PAGE.bottom) return false;
    doc.addPage();
    y = PAGE.top;
    return true;
  };
  const sectionTitle = (text: string, detail?: string) => {
    write(text, PAGE.margin, y, { size: 14, weight: "bold" });
    if (detail) write(detail, RIGHT, y, { size: 9, color: COLOR.secondary, align: "right" });
    y += 4;
  };

  // ---------- Header ----------
  /** The app icon with the rounded corners of iOS. */
  const icon = (x: number, top: number, size: number) => {
    doc.saveGraphicsState();
    doc.roundedRect(x, top, size, size, size * 0.225, size * 0.225, null);
    doc.clip();
    doc.discardPath();
    doc.addImage(tools.icon, "PNG", x, top, size, size, "app-icon");
    doc.restoreGraphicsState();
    // The icon is white like the paper: a hairline gives it its shape.
    doc.setDrawColor(COLOR.line);
    doc.setLineWidth(0.2);
    doc.roundedRect(x, top, size, size, size * 0.225, size * 0.225, "S");
  };
  icon(PAGE.margin, 18, 15);
  write("Expenses Traker", PAGE.margin + 19.5, 22.4, { size: 9.5, color: COLOR.secondary });
  write(title, PAGE.margin + 19.5, 31.4, { size: 23, weight: "bold", width: WIDTH - 19.5 });

  // ---------- Figures ----------
  type TTile = { label: string; value: string; color?: TColor; note: string };
  const tiles = (items: TTile[], top: number) => {
    const gap = 4;
    const width = (WIDTH - gap * (items.length - 1)) / items.length;
    const inner = width - 9;
    // One size for the whole row: the longest figure decides.
    let size = 15;
    setFont(size, "bold");
    const longest = Math.max(...items.map((item) => doc.getTextWidth(printable(item.value))));
    if (longest > inner) size = Math.max(8, (size * inner) / longest);
    items.forEach((item, index) => {
      const x = PAGE.margin + index * (width + gap);
      box(x, top, width, 26, 4, COLOR.fill);
      write(item.label, x + 4.5, top + 7.2, { size: 9, color: COLOR.secondary, width: inner });
      write(item.value, x + 4.5, top + 14.8, { size, weight: "bold", color: item.color });
      write(item.note, x + 4.5, top + 21, { size: 8, color: COLOR.secondary, width: inner });
    });
  };
  const { summary } = report;
  const balanceTile: TTile = {
    label: tr("Bilancio"),
    value: signed(summary.balance),
    color: summary.balance < 0 ? COLOR.expense : COLOR.label,
    note: tr("{{count}} movimenti", { count: summary.count }),
  };

  // ---------- Spending by category ----------
  const categorySection = (heading: string, max: number) => {
    const all = summary.byCategory
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total)
      .map((item) => {
        const category = report.categories.get(item._id);
        const color = category?.color ?? "";
        return {
          name: category?.name ?? tr("Categoria"),
          color: /^#[0-9a-f]{6}$/i.test(color) ? color : COLOR.neutral,
          total: item.total,
        };
      });
    const items = all.length > max ? all.slice(0, max - 1) : all;
    const rest = all.slice(items.length).reduce((sum, item) => sum + item.total, 0);
    if (rest > 0) items.push({ name: tr("Altre categorie"), color: COLOR.neutral, total: rest });
    const total = summary.expense;
    ensure(34);
    sectionTitle(heading);
    if (!items.length) {
      write(tr("Nessuna spesa nel periodo."), PAGE.margin, y + 4, { color: COLOR.secondary });
      y += 16;
      return;
    }
    const largest = Math.max(...items.map((item) => item.total));
    for (const item of items) {
      if (ensure(9)) sectionTitle(heading, tr("continua"));
      const base = y + 5.6;
      box(PAGE.margin, base - 2.7, 3, 3, 1.5, item.color);
      write(item.name, PAGE.margin + 5.5, base, { width: 47 });
      bar(PAGE.margin + 55, base - 2.6, 72, 2.8, item.total / largest, item.color);
      write(money(item.total), RIGHT - 13, base, { weight: "bold", align: "right" });
      write(share(item.total, total), RIGHT, base, {
        size: 8.5,
        color: COLOR.secondary,
        align: "right",
      });
      y += 8.4;
    }
    y += 13;
  };

  if (report.kind === "month") {
    const count = (kind: Entry["kind"]) =>
      tr("{{count}} movimenti", {
        count: report.entries.filter((entry) => entry.kind === kind).length,
      });
    const row: TTile[] = [
      {
        label: tr("Entrate"),
        value: money(summary.income),
        color: COLOR.income,
        note: count("income"),
      },
      {
        label: tr("Uscite"),
        value: money(summary.expense),
        color: COLOR.expense,
        note: count("expense"),
      },
      balanceTile,
    ];
    tiles(row, 42);
    y = 82;
    categorySection(tr("Spese per categoria"), Infinity);

    // ---------- Movements by day ----------
    ensure(34);
    sectionTitle(tr("Movimenti"), balanceTile.note);
    for (const day of groupByDay(report.entries)) {
      const name = capitalize(
        date(day.date, { weekday: "long", day: "numeric", month: "long" }),
        locale,
      );
      const total = day.items.reduce(
        (sum, entry) => sum + (entry.kind === "income" ? entry.amountCents : -entry.amountCents),
        0,
      );
      const dayTitle = (continued: boolean) => {
        const width = write(name, PAGE.margin, y + 6, { size: 9, weight: "bold" });
        if (continued)
          write(tr("continua"), PAGE.margin + width + 2, y + 6, {
            size: 8.5,
            color: COLOR.secondary,
          });
        else
          write(signed(total), RIGHT, y + 6, {
            size: 8.5,
            color: COLOR.secondary,
            align: "right",
          });
        y += 8.4;
        line(y);
      };
      // The day never stays alone at the bottom of a page.
      ensure(17);
      dayTitle(false);
      day.items.forEach((entry, index) => {
        if (ensure(8.2)) dayTitle(true);
        else if (index) line(y, COLOR.track);
        const base = y + 5.4;
        const income = entry.kind === "income";
        const category = report.categories.get(entry.category);
        const color = category?.color ?? "";
        const sub = entry.subcategory ? report.subcategories.get(entry.subcategory) : undefined;
        const { conversion } = entry;
        box(
          PAGE.margin,
          base - 2.4,
          2.4,
          2.4,
          1.2,
          /^#[0-9a-f]{6}$/i.test(color) ? color : COLOR.neutral,
        );
        const width = write(category?.name ?? tr("Categoria"), PAGE.margin + 5.5, base, {
          width: 55,
        });
        if (sub)
          write(`›  ${sub.name}`, PAGE.margin + 5.5 + width + 2, base, {
            color: COLOR.secondary,
            width: conversion ? 40 : 65,
          });
        const amount = write(`${income ? "+" : "−"}${money(entry.amountCents)}`, RIGHT, base, {
          weight: "bold",
          color: income ? COLOR.income : COLOR.expense,
          align: "right",
        });
        if (conversion)
          write(
            numberFormatter(locale, { style: "currency", currency: conversion.from }).format(
              conversion.originalCents / 100,
            ),
            RIGHT - amount - 3,
            base,
            { size: 8, color: COLOR.tertiary, align: "right" },
          );
        y += 8.2;
      });
      y += 3;
    }
  } else {
    const months = annualMonths(report.period, report.summary.monthly).map((month) => ({
      ...month,
      balance: month.income - month.expense,
      active: month.income > 0 || month.expense > 0,
    }));
    const active = months.filter((month) => month.active);
    const average = (total: number) =>
      tr("{{amount}} al mese", { amount: money(Math.round(total / Math.max(1, active.length))) });
    tiles(
      [
        {
          label: tr("Entrate"),
          value: money(summary.income),
          color: COLOR.income,
          note: average(summary.income),
        },
        {
          label: tr("Uscite"),
          value: money(summary.expense),
          color: COLOR.expense,
          note: average(summary.expense),
        },
        balanceTile,
      ],
      42,
    );
    y = 82;
    if (active.length > 1) {
      const ranked = [...active].sort((a, b) => b.balance - a.balance);
      const best = ranked[0];
      const worst = ranked[ranked.length - 1];
      const half = (WIDTH - 4) / 2;
      [
        { label: tr("Mese migliore"), month: best, color: COLOR.tint },
        { label: tr("Mese peggiore"), month: worst, color: COLOR.expense },
      ].forEach(({ label, month, color }, index) => {
        const x = PAGE.margin + index * (half + 4);
        box(x, 72, half, 16, 4, COLOR.fill);
        box(x + 4.5, 76, 1.2, 8, 0.6, color);
        write(label, x + 8.5, 78.4, { size: 8, color: COLOR.secondary });
        write(monthName(month.month), x + 8.5, 83.8, { size: 11, weight: "bold" });
        write(signed(month.balance), x + half - 4.5, 81.8, {
          size: 11,
          weight: "bold",
          color: month.balance < 0 ? COLOR.expense : COLOR.income,
          align: "right",
        });
      });
      y = 102;
    }

    // ---------- Month by month ----------
    const columns = { bars: PAGE.margin + 28, income: 128, expense: 160, balance: RIGHT };
    const tableHead = () => {
      for (const [text, x, align] of [
        [tr("Mese"), PAGE.margin, "left"],
        [tr("Entrate"), columns.income, "right"],
        [tr("Uscite"), columns.expense, "right"],
        [tr("Bilancio"), columns.balance, "right"],
      ] as const)
        write(text, x, y + 5, { size: 8.5, color: COLOR.secondary, align });
      y += 7.4;
      line(y);
    };
    sectionTitle(tr("Mese per mese"));
    tableHead();
    const largest = Math.max(1, ...months.flatMap((month) => [month.income, month.expense]));
    months.forEach((month, index) => {
      if (ensure(9.4)) tableHead();
      else if (index) line(y, COLOR.track);
      const base = y + 6;
      write(monthName(month.month), PAGE.margin, base, {
        color: month.active ? COLOR.label : COLOR.tertiary,
      });
      if (month.active) {
        bar(columns.bars, base - 3.6, 48, 1.8, month.income / largest, COLOR.tint, false);
        bar(columns.bars, base - 1.2, 48, 1.8, month.expense / largest, COLOR.expense, false);
      }
      for (const [text, x, color, weight] of [
        [money(month.income), columns.income, COLOR.income, "normal"],
        [money(month.expense), columns.expense, COLOR.expense, "normal"],
        [
          signed(month.balance),
          columns.balance,
          month.balance < 0 ? COLOR.expense : COLOR.label,
          "bold",
        ],
      ] as const)
        write(month.active ? text : "–", x, base, {
          size: 9,
          weight: month.active ? weight : "normal",
          color: month.active ? color : COLOR.tertiary,
          align: "right",
        });
      y += 9.4;
    });
    if (ensure(10)) tableHead();
    line(y, COLOR.tertiary);
    for (const [text, x, color, align] of [
      [tr("Totale"), PAGE.margin, COLOR.label, "left"],
      [money(summary.income), columns.income, COLOR.income, "right"],
      [money(summary.expense), columns.expense, COLOR.expense, "right"],
      [signed(summary.balance), columns.balance, balanceTile.color!, "right"],
    ] as const)
      write(text, x, y + 6.4, { size: 9, weight: "bold", color, align });
    y += 23;
    categorySection(tr("Categorie principali dell’anno"), MAX_YEAR_CATEGORIES);
  }

  // ---------- Running header and footer ----------
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    if (page > 1) {
      icon(PAGE.margin, 12, 5);
      write(title, PAGE.margin + 7, 15.4, { size: 8.5, color: COLOR.secondary });
    }
    line(PAGE.height - 15);
    const base = PAGE.height - 15 + 5 + 8 * POINT * 0.5;
    write("Expenses Traker", PAGE.margin, base, { size: 8, color: COLOR.secondary });
    write(tr("Pagina {{page}} di {{pages}}", { page, pages }), RIGHT, base, {
      size: 8,
      color: COLOR.secondary,
      align: "right",
    });
  }
  doc.setProperties({ title: `Expenses Traker – ${title}`, creator: "Expenses Traker" });
  doc.setLanguage(locale.startsWith("it") ? "it" : "en-US");
  return doc;
}
