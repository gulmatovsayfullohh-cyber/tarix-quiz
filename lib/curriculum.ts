export const GRADES = [5, 6, 7, 8, 9, 10, 11] as const;
export type Grade = (typeof GRADES)[number];

/**
 * Curriculum config flag:
 * In Uzbekistan's school curriculum, grades 5 ("Tarixdan hikoyalar") and 6 ("Qadimgi dunyo tarixi")
 * have a single combined History subject ("Tarix"), whereas grades 7-11 split into
 * "O'zbekiston tarixi" and "Jahon tarixi".
 */
export const SINGLE_SUBJECT_GRADES: readonly number[] = [5, 6];

export const COMBINED_SUBJECT = "Tarix";
export const SPLIT_SUBJECTS = ["O'zbekiston tarixi", "Jahon tarixi"] as const;

export function isSingleSubjectGrade(grade: number): boolean {
  return SINGLE_SUBJECT_GRADES.includes(grade);
}

export function getSubjectsForGrade(grade: number): string[] {
  return isSingleSubjectGrade(grade) ? [COMBINED_SUBJECT] : [...SPLIT_SUBJECTS];
}

export function normalizeKey(value: string): string {
  return (value || "")
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[ʻʼ`´’‘]/g, "'")
    .replace(/\s+/g, " ");
}

export function isSameText(a: string, b: string): boolean {
  return normalizeKey(a) === normalizeKey(b);
}
