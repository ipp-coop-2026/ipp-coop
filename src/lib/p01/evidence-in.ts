/**
 * P06 evidence arriving at P01. Existing records are left alone, including a pending demo
 * record such as E-JIRA-01, so the coordinator's test buttons keep working.
 */
import type { EvidenceRow } from "@/lib/db";
import type { EvidenceItem, P01State } from "./types";

export interface AbsorbResult {
  state: P01State;
  added: number;
  already: number;
}

export function absorbEvidence(state: P01State, rows: EvidenceRow[]): AbsorbResult {
  const known = new Set(state.evidence.map((e) => e.evidence_id));
  const seen = new Set<string>();
  const alreadyIds = new Set<string>();
  const add: EvidenceItem[] = [];
  for (const row of rows) {
    if (row.student_id !== state.student_id || row.review_outcome !== "demonstrated") continue;
    if (known.has(row.evidence_id)) {
      alreadyIds.add(row.evidence_id);
      continue;
    }
    if (seen.has(row.evidence_id)) continue;
    seen.add(row.evidence_id);
    add.push({
      evidence_id: row.evidence_id,
      student_id: row.student_id,
      skill_id: row.skill_id,
      activity: row.activity,
      review_outcome: "demonstrated",
      reviewer: row.reviewer,
      reviewed_at: row.reviewed_at,
      accepted_in: null,
    });
  }
  if (!add.length) return { state, added: 0, already: alreadyIds.size };
  return {
    state: { ...state, evidence: [...state.evidence, ...add] },
    added: add.length,
    already: alreadyIds.size,
  };
}
