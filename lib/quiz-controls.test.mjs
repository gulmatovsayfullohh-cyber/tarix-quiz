import assert from "node:assert/strict";
import test from "node:test";
import { getQuizAnswerIndex } from "./quiz-controls.ts";

test("maps physical A-D key codes to answer positions", () => {
  assert.deepEqual(
    ["KeyA", "KeyB", "KeyC", "KeyD"].map(getQuizAnswerIndex),
    [0, 1, 2, 3]
  );
});

test("ignores other physical keys regardless of keyboard layout", () => {
  assert.equal(getQuizAnswerIndex("KeyF"), null);
  assert.equal(getQuizAnswerIndex("А"), null);
});
