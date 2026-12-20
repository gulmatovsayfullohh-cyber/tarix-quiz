import assert from "node:assert/strict";
import test from "node:test";
import { repairSqlText, repairText } from "./mojibake.mjs";

test("repairs Windows-1251 mojibake and normalizes apostrophes", () => {
  const brokenDash = String.fromCodePoint(0x0432, 0x0402, 0x201d);
  const brokenCyrillic = String.fromCodePoint(0x00d0, 0x00b0);
  assert.equal(repairText(brokenDash), "—");
  assert.equal(repairText(brokenCyrillic), "а");
  assert.equal(repairText("O\u2018zbekiston"), "O'zbekiston");
});

test("repairs SQL literals without breaking escaped apostrophes", () => {
  const brokenDash = String.fromCodePoint(0x0432, 0x0402, 0x201d);
  const source = `insert into topics(title) values ('O''zbekiston ${brokenDash} test');`;
  const repaired = repairSqlText(source);
  assert.equal(repaired, "insert into topics(title) values ('O''zbekiston — test');");
});
