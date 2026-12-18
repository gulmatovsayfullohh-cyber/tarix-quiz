import assert from "node:assert/strict";
import { test } from "node:test";
import { AdminQuestionSchema } from "./question-validation.ts";

const validQuestion = {
  fan: "O'zbekiston tarixi",
  mavzu: "Temuriylar davri",
  savol: "Amir Temur qaysi yili tug'ilgan?",
  variantlar: ["1320", "1336", "1370", "1405"],
  javob: 1,
  izoh: "",
  sinf: 8,
  language: "uz",
  status: "draft",
  idempotencyKey: "9b608f4b-33e7-49b6-9492-796b93fa7631",
};

test("trims valid question fields without changing the correct answer index", () => {
  const parsed = AdminQuestionSchema.parse({
    ...validQuestion,
    savol: `  ${validQuestion.savol}  `,
    variantlar: validQuestion.variantlar.map((answer) => ` ${answer} `),
  });

  assert.equal(parsed.savol, validQuestion.savol);
  assert.deepEqual(parsed.variantlar, validQuestion.variantlar);
  assert.equal(parsed.javob, 1);
});

test("rejects short questions, blank answers, and duplicate answers", () => {
  for (const invalid of [
    { ...validQuestion, savol: "Too short" },
    { ...validQuestion, variantlar: ["", "1336", "1370", "1405"] },
    { ...validQuestion, variantlar: [" same ", "same", "other", "last"] },
  ]) {
    assert.equal(AdminQuestionSchema.safeParse(invalid).success, false);
  }
});

test("rejects an incorrect answer index", () => {
  assert.equal(AdminQuestionSchema.safeParse({ ...validQuestion, javob: 4 }).success, false);
});
