import test from "node:test";
import assert from "node:assert/strict";

function nextPowerOfTwo(value) {
  return value <= 1 ? 1 : 2 ** Math.ceil(Math.log2(value));
}

function buildRounds(count) {
  const slots = nextPowerOfTwo(count);
  const roundCount = Math.ceil(Math.log2(slots));
  return Array.from({ length: roundCount }, (_, round) =>
    slots / 2 ** (round + 1)
  );
}

for (const count of [3, 17, 24, 42]) {
  test(`Ruchnoy bracket supports ${count} participants`, () => {
    const slots = nextPowerOfTwo(count);
    assert.equal(slots >= count, true);
    assert.equal(slots & (slots - 1), 0);
    const rounds = buildRounds(count);
    assert.equal(rounds.length, Math.ceil(Math.log2(count)));
    assert.equal(rounds[0], slots / 2);
  });
}
