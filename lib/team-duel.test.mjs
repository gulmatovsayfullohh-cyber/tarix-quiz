import assert from "node:assert/strict";
import test from "node:test";
import {
  getTeamAnswerIndex,
  getTeamKeyLabel,
  scoreTeamAnswers,
} from "./team-duel.ts";

test("maps physical answer keys for both teams", () => {
  assert.deepEqual(
    ["KeyA", "KeyS", "KeyD", "KeyF"].map((code) =>
      getTeamAnswerIndex("A", code)
    ),
    [0, 1, 2, 3]
  );
  assert.deepEqual(
    ["KeyJ", "KeyK", "KeyL", "Semicolon"].map((code) =>
      getTeamAnswerIndex("B", code)
    ),
    [0, 1, 2, 3]
  );
  assert.equal(getTeamAnswerIndex("A", "KeyJ"), null);
  assert.equal(getTeamKeyLabel("B", 3), ";");
});

test("gives the faster jointly-correct team two points", () => {
  assert.deepEqual(
    scoreTeamAnswers(1, { originalIndex: 1, answeredAt: 20 }, { originalIndex: 1, answeredAt: 50 }),
    { deltaA: 2, deltaB: 1 }
  );
});

test("wrong answers lose one point even when faster", () => {
  assert.deepEqual(
    scoreTeamAnswers(1, { originalIndex: 0, answeredAt: 10 }, { originalIndex: 1, answeredAt: 50 }),
    { deltaA: -1, deltaB: 1 }
  );
});

test("timed-out answers lose one point", () => {
  assert.deepEqual(
    scoreTeamAnswers(1, null, null),
    { deltaA: -1, deltaB: -1 }
  );
});

test("simultaneously correct answers each earn one point", () => {
  assert.deepEqual(
    scoreTeamAnswers(1, { originalIndex: 1, answeredAt: 20 }, { originalIndex: 1, answeredAt: 20 }),
    { deltaA: 1, deltaB: 1 }
  );
});
