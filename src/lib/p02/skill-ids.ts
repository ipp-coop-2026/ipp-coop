/**
 * Launchpad's 18 standard skill names, mapped to the shared vocabulary (44 SK- IDs).
 * Names stay as employers type them. The IDs are what P05 and P06 match on.
 * Linux has no shared term yet, so it stays a name without an ID.
 * "Data Visualization" uses SK-TAB-01 because that term's synonym is "data visualisation".
 * OpenCV is a synonym of computer vision (SK-CV-01), so both names share that ID.
 */
export const SKILL_IDS: Record<string, string> = {
  Python: "SK-PY-01",
  SQL: "SK-SQL-01",
  Excel: "SK-XLS-01",
  "Power BI": "SK-PBI-01",
  Statistics: "SK-STAT-01",
  "Data Visualization": "SK-TAB-01",
  "Machine Learning": "SK-ML-01",
  "Computer Vision": "SK-CV-01",
  OpenCV: "SK-CV-01",
  PyTorch: "SK-DL-01",
  JavaScript: "SK-JS-01",
  React: "SK-REACT-01",
  Git: "SK-GIT-01",
  Figma: "SK-FIG-01",
  "UX Research": "SK-UX-01",
  Communication: "SK-COM-01",
  "Project Planning": "SK-PMP-01",
};

export function skillIdFor(name: string): string | null {
  return SKILL_IDS[name] ?? null;
}

/** IDs for a list of standard names, in the same order, skipping names with no shared term. Duplicates of one ID are kept once. */
export function skillIdsFor(names: string[]): string[] {
  const ids: string[] = [];
  for (const name of names) {
    const id = skillIdFor(name);
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

export interface NamedSkillId {
  name: string;
  id: string | null;
}

export function namedSkillIds(names: string[]): NamedSkillId[] {
  return names.map((name) => ({ name, id: skillIdFor(name) }));
}

/** One line a page can show under the skill chips. Empty when there are no skills. */
export function skillIdLine(names: string[]): string {
  if (!names.length) return "";
  return namedSkillIds(names)
    .map((p) => (p.id ? `${p.name} (${p.id})` : `${p.name} (no shared ID yet)`))
    .join(", ");
}
