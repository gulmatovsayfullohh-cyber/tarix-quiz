export type DuelTeam = "A" | "B";

export interface TeamPick {
  originalIndex: number;
  answeredAt: number;
}

const TEAM_KEY_CODES: Record<DuelTeam, readonly string[]> = {
  A: ["KeyA", "KeyS", "KeyD", "KeyF"],
  B: ["KeyJ", "KeyK", "KeyL", "Semicolon"],
};

export function getTeamAnswerIndex(
  team: DuelTeam,
  code: string
): number | null {
  const index = TEAM_KEY_CODES[team].indexOf(code);
  return index < 0 ? null : index;
}

export function getTeamKeyLabel(team: DuelTeam, index: number): string {
  return team === "A"
    ? ["A", "S", "D", "F"][index]
    : ["J", "K", "L", ";"][index];
}

export function scoreTeamAnswers(
  correctIndex: number,
  pickA: TeamPick | null,
  pickB: TeamPick | null
) {
  const aCorrect = pickA?.originalIndex === correctIndex;
  const bCorrect = pickB?.originalIndex === correctIndex;

  let deltaA = aCorrect ? 1 : -1;
  let deltaB = bCorrect ? 1 : -1;

  if (aCorrect && bCorrect) {
    if (pickA.answeredAt < pickB.answeredAt) deltaA = 2;
    else if (pickB.answeredAt < pickA.answeredAt) deltaB = 2;
  }

  return { deltaA, deltaB };
}
