/**
 * P06 hand-offs with the shared database and other teams.
 *
 *   P05 → P06  skill_gap_events (read; P06 moves status sent → acknowledged → resolved)
 *   P06 → P01  skill_evidence rows (P01's EvidenceItem uses the same fields)
 *   P06 → P07  readiness summary, contract p06-readiness/1 (see rules.readinessSummary)
 *
 * Writes to the database wait for Phase 3: a server route `api/p06.*` with P06_TEAM_KEY.
 */
import {
  getDemonstratedEvidence,
  getGapEvents,
  type DbOptions,
  type EvidenceRow,
  type GapEventRow,
} from "@/lib/db";
import type { Evidence, Gap, GapStatus, P06State } from "./types";

/** One evidence record as a `skill_evidence` row, the shape P01 and P05 read. */
export function toEvidenceRow(e: Evidence): EvidenceRow {
  return {
    evidence_id: e.evidence_id,
    student_id: e.student_id,
    skill_id: e.skill_id,
    activity: e.activity,
    review_outcome: e.review_outcome,
    reviewer: e.reviewer,
    reviewed_at: e.reviewed_at,
  };
}

/** Evidence P01's coordinator can accept: demonstrated, newest first. */
export const forP01 = (s: P06State): EvidenceRow[] =>
  s.evidence
    .filter((e) => e.review_outcome === "demonstrated")
    .sort((a, b) => (b.reviewed_at ?? "").localeCompare(a.reviewed_at ?? ""))
    .map(toEvidenceRow);

/** One gap as the `skill_gap_events` row P06 would update. */
export function toGapRow(g: Gap): GapEventRow {
  return {
    gap_id: g.gap_id,
    recommendation_id: g.recommendation_id ?? "",
    student_id: g.student_id,
    skill_id: g.skill_id,
    opportunity_id: g.opportunity_id,
    requirement: g.requirement,
    status: g.status,
    created_at: g.created_at,
    updated_at: g.updated_at,
  };
}

const ORDER: Record<GapStatus, number> = { sent: 0, acknowledged: 1, resolved: 2 };

/**
 * Adds the class database's gaps and demonstrated evidence to this browser's records. A record already
 * here keeps the further-along status, so local review work is never undone by a read.
 */
export function mergeShared(
  s: P06State,
  gapRows: GapEventRow[],
  evidenceRows: EvidenceRow[],
): { state: P06State; added: number } {
  let added = 0;
  const gaps = [...s.gaps];
  for (const r of gapRows) {
    const i = gaps.findIndex((g) => g.gap_id === r.gap_id);
    if (i === -1) {
      gaps.push({
        ...r,
        recommendation_id: r.recommendation_id || null,
        origin: "shared",
        evidence_id: null,
      });
      added++;
    } else {
      const g = gaps[i]!;
      if (ORDER[r.status] > ORDER[g.status])
        gaps[i] = { ...g, status: r.status, updated_at: r.updated_at };
    }
  }
  const evidence = [...s.evidence];
  for (const r of evidenceRows) {
    if (evidence.some((e) => e.evidence_id === r.evidence_id)) continue;
    evidence.push({
      ...r,
      submitted_at: r.reviewed_at ? `${r.reviewed_at}T00:00:00.000Z` : new Date(0).toISOString(),
      gap_id: null,
      note: "",
      link: null,
      review_comment: null,
      origin: "shared",
    });
    added++;
  }
  return {
    state: added || gaps.some((g, i) => g !== s.gaps[i]) ? { ...s, gaps, evidence } : s,
    added,
  };
}

/** Reads P05's hand-offs and P06's demonstrated evidence from the class database (read-only key). */
export async function readShared(
  opts?: DbOptions,
): Promise<{ gaps: GapEventRow[]; evidence: EvidenceRow[] }> {
  const [gaps, evidence] = await Promise.all([
    getGapEvents(undefined, opts),
    getDemonstratedEvidence(undefined, opts),
  ]);
  return { gaps, evidence };
}
