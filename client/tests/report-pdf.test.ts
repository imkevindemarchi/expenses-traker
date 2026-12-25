import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { jsPDF } from "jspdf";
import { renderReport, summarize } from "../src/utils/report-pdf.util.ts";
import type { AnnualSummary, Entry } from "../src/types/index.ts";

const file = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)));
const fonts = {
  regular: file("../src/assets/fonts/Inter-Regular.ttf").toString("base64"),
  semibold: file("../src/assets/fonts/Inter-SemiBold.ttf").toString("base64"),
};
const icon = file("../public/apple-touch-icon.png").toString("base64");
const messages = JSON.parse(file("../src/i18n/locales/messages.it.json").toString("utf8"));
const tr = (message: string, values: Record<string, unknown> = {}) =>
  String(messages[message]).replace(/{{(\w+)}}/g, (_, name) => String(values[name]));
const tools = { JsPdf: jsPDF, tr, locale: "it-IT", periodName: "2026", fonts, icon };
const categories = new Map([
  ["c1", { _id: "c1", name: "Caffè 🍕 e perché no, città più società", color: "#0a84ff" }],
]);
const base = { categories, subcategories: new Map(), currency: "EUR" };
const entries = (count: number): Entry[] =>
  Array.from({ length: count }, (_, index) => ({
    _id: String(index),
    kind: index % 4 ? "expense" : "income",
    amountCents: 1000 + index,
    date: `2026-12-${String(28 - Math.floor(index / 5)).padStart(2, "0")}`,
    category: index % 3 ? "c1" : "deleted",
    subcategory: null,
  }));

test("The figures of a month come from its movements", () => {
  const summary = summarize(entries(4));
  assert.deepEqual(
    [summary.income, summary.expense, summary.balance, summary.count],
    [1000, 3006, -2006, 4],
  );
  assert.deepEqual(summary.byCategory, [
    { _id: "c1", total: 2003 },
    { _id: "deleted", total: 1003 },
  ]);
});

test("The month report flows over more pages, also without movements", () => {
  const month = (count: number) =>
    renderReport(
      {
        ...base,
        kind: "month",
        period: "2026-12",
        entries: entries(count),
        summary: summarize(entries(count)),
      },
      tools,
    ).getNumberOfPages();
  assert.equal(month(0), 1);
  assert.ok(month(130) >= 4);
});

test("The year report renders with a single active month", () => {
  const summary: AnnualSummary = {
    ...summarize(entries(8)),
    year: "2026",
    entries: [],
    monthly: [{ _id: { month: "2026-12", kind: "income" }, total: 2004 }],
  };
  const doc = renderReport({ ...base, kind: "year", period: "2026", summary }, tools);
  assert.ok(doc.output().startsWith("%PDF-"));
});
