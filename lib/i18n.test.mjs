import assert from "node:assert/strict";
import test from "node:test";
import { en } from "./i18n/en.ts";
import { ru } from "./i18n/ru.ts";
import { uz } from "./i18n/uz.ts";

function translationKeys(value, prefix = "") {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === "object" && !Array.isArray(child)) {
      return translationKeys(child, path);
    }
    return [path];
  });
}

test("English, Russian, and Uzbek dictionaries have matching keys", () => {
  const expected = translationKeys(en).sort();
  assert.deepEqual(translationKeys(ru).sort(), expected, "Russian key mismatch");
  assert.deepEqual(translationKeys(uz).sort(), expected, "Uzbek key mismatch");
});
