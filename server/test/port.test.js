import { test } from "node:test";
import assert from "node:assert/strict";
import { serverPort, DEV_PORT } from "../src/port.js";

test("in sviluppo la porta resta fissa anche se PORT è impostata", () => {
  assert.equal(serverPort({ PORT: "5001" }), DEV_PORT);
  assert.equal(serverPort({}), DEV_PORT);
});

test("in produzione usa PORT assegnata dall'host", () => {
  assert.equal(serverPort({ NODE_ENV: "production", PORT: "10000" }), 10000);
});

test("in produzione senza PORT usa la porta di default", () => {
  assert.equal(serverPort({ NODE_ENV: "production" }), DEV_PORT);
});

test("in produzione rifiuta una PORT non valida", () => {
  assert.throws(() => serverPort({ NODE_ENV: "production", PORT: "abc" }), /PORT non valida/);
});
