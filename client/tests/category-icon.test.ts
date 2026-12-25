import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Car,
  Dumbbell,
  Fuel,
  Gamepad2,
  HeartPulse,
  House,
  KeyRound,
  PawPrint,
  Receipt,
  Repeat,
  Shield,
  ShoppingCart,
  Wallet,
} from "lucide-react";
import { iconForName } from "../src/utils/category-icon.util.ts";

test("common names in both languages get their icon", () => {
  const expected = [
    ["Casa", House],
    ["Home", House],
    ["Trasporti", Car],
    ["AUTO", Car],
    ["Spesa alimentare", ShoppingCart],
    ["🛒 Groceries", ShoppingCart],
    ["Salute", HeartPulse],
    ["Svago", Gamepad2],
    ["Bollette", Receipt],
    ["Abbonamenti", Repeat],
    ["Stipendio", Wallet],
    ["Salary", Wallet],
    ["Animali", PawPrint],
  ] as const;
  for (const [name, icon] of expected) assert.equal(iconForName(name), icon, name);
});

test("the specific word wins over the generic one", () => {
  assert.equal(iconForName("Assicurazione auto"), Shield);
  assert.equal(iconForName("Spesa medica"), HeartPulse);
  assert.equal(iconForName("Abbonamento palestra"), Dumbbell);
});

test("a subcategory uses its own name first, then its category", () => {
  assert.equal(iconForName("Affitto", "Casa"), KeyRound);
  assert.equal(iconForName("Benzina", "Auto"), Fuel);
  assert.equal(iconForName("Zia Pina", "Casa"), House);
});

test("whole words do not match inside longer ones, unknown names have no icon", () => {
  assert.equal(iconForName("Barca"), undefined);
  assert.equal(iconForName("Cartoleria"), undefined);
  assert.equal(iconForName("Xyz", undefined), undefined);
  assert.equal(iconForName(""), undefined);
});
