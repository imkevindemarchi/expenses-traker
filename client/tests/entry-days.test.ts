import assert from "node:assert/strict";
import { test } from "node:test";
import { daysLeftInMonth, groupByDay, previousDay } from "../src/utils/entry-days.util.ts";
import { shiftPeriod } from "../src/utils/date-limits.ts";
import type { Entry } from "../src/types/index.ts";

const entry = (_id: string, date: string) => ({ _id, date }) as Entry;

test("i movimenti dello stesso giorno finiscono nello stesso gruppo, in ordine", () => {
  const days = groupByDay([
    entry("a", "2026-12-25"),
    entry("b", "2026-12-25"),
    entry("c", "2026-12-24"),
  ]);
  assert.deepEqual(
    days.map((day) => [day.date, day.items.map((item) => item._id)]),
    [
      ["2026-12-25", ["a", "b"]],
      ["2026-12-24", ["c"]],
    ],
  );
  assert.deepEqual(groupByDay([]), []);
});
test("ieri e i giorni rimasti superano cambi di mese, anno e anni bisestili", () => {
  assert.equal(previousDay("2027-01-01"), "2026-12-31");
  assert.equal(previousDay("2028-03-01"), "2028-02-29");
  assert.equal(daysLeftInMonth("2026-12-25"), 7);
  assert.equal(daysLeftInMonth("2028-02-29"), 1);
});
test("le frecce del periodo spostano di un mese o di un anno", () => {
  assert.equal(shiftPeriod("2026-12", 1), "2027-01");
  assert.equal(shiftPeriod("2026-01", -1), "2025-12");
  assert.equal(shiftPeriod("2026", -1), "2025");
});
