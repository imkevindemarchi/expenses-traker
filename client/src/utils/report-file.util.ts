import { api } from "../api";
import { locale, tr } from "../i18n";
import regularFont from "../assets/fonts/Inter-Regular.ttf?url";
import semiboldFont from "../assets/fonts/Inter-SemiBold.ttf?url";
import { dateFormatter } from "./formatters.util";
import type { Entry } from "../types";
import type { TMonthReport, TYearReport } from "./report-pdf.util";

/** What a page knows of its report: the movements of the month are read on demand. */
export type TReportSource = Omit<TMonthReport, "entries"> | TYearReport;

const PDF_TYPE = "application/pdf";
/** Largest page the server allows. */
const PAGE_SIZE = 50;

/** "Dicembre 2026" for 2026-12, "2026" for a year. */
const periodName = (period: string) =>
  period.length === 4
    ? period
    : dateFormatter(locale(), { month: "long", year: "numeric" }).format(
        new Date(`${period}-01T12:00:00Z`),
      );

/** Name of the file, in the language of the app: "report spese Dicembre 2026". */
export const reportName = (period: string) =>
  tr("report spese {{period}}", { period: periodName(period) });

/** A font or an image, in base64 as jsPDF wants it. */
async function loadAsset(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Impossibile creare il PDF. Riprova.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Every movement of a month, page by page. */
async function loadEntries(month: string): Promise<Entry[]> {
  const load = (page: number) =>
    api<{ entries: Entry[]; totalPages: number }>(
      `/entries?${new URLSearchParams({ month, page: String(page), limit: String(PAGE_SIZE) })}`,
    );
  const first = await load(1);
  const others = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) => load(index + 2)),
  );
  return [first, ...others].flatMap((page) => page.entries);
}

/** The PDF code, the fonts and the icon are only loaded here. */
export async function createReportFile(source: TReportSource): Promise<File> {
  const [{ jsPDF }, { renderReport, summarize }, regular, semibold, icon, entries] =
    await Promise.all([
      import("jspdf"),
      import("./report-pdf.util"),
      loadAsset(regularFont),
      loadAsset(semiboldFont),
      loadAsset("/apple-touch-icon.png?v=15"),
      source.kind === "month" ? loadEntries(source.period) : [],
    ]);
  const doc = renderReport(
    source.kind === "month" ? { ...source, entries, summary: summarize(entries) } : source,
    {
      JsPdf: jsPDF,
      tr,
      locale: locale(),
      periodName: periodName(source.period),
      fonts: { regular, semibold },
      icon,
    },
  );
  return new File([doc.output("blob")], `${reportName(source.period)}.pdf`, { type: PDF_TYPE });
}

export function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari reads the file after the click.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Can this device send a PDF to its share sheet? */
export const canSharePdf = () =>
  Boolean(navigator.canShare?.({ files: [new File([], "report.pdf", { type: PDF_TYPE })] }));
