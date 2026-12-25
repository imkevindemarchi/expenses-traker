import test from "node:test";
import assert from "node:assert/strict";
import {
  limitDays,
  parseLayouts,
  recallLayout,
  rememberLayout,
} from "../src/utils/layout-memory.util.ts";

test("skeletons recall the last shape of a page, also without storage", () => {
  assert.deepEqual(recallLayout("home"), {});
  rememberLayout("home", { days: [2, 1], spending: 4 });
  assert.deepEqual(recallLayout("home"), { days: [2, 1], spending: 4 });
});

test("broken or unexpected stored shapes fall back to the default skeleton", () => {
  for (const raw of [null, "", "not json", "[]", "null", "3"])
    assert.deepEqual(parseLayouts(raw), {});
  const { home, annual } = parseLayouts(
    '{"home":{"days":[2,-1],"cards":"9","hero":{"width":390}},"annual":null}',
  );
  for (const layout of [home, annual])
    assert.deepEqual(Object.values(layout ?? {}).filter(Boolean), []);
});

test("long lists only show their first rows in the skeleton", () => {
  assert.deepEqual(limitDays([2, 3, 4], 4), [2, 2]);
  assert.deepEqual(limitDays([1, 1], 20), [1, 1]);
});
