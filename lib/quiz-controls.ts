const ANSWER_CODES = ["KeyA", "KeyB", "KeyC", "KeyD"];

export function getQuizAnswerIndex(code: string): number | null {
  const index = ANSWER_CODES.indexOf(code);
  return index < 0 ? null : index;
}
