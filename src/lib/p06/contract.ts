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
      shared_id: r.evidence_id,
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

/* ---------- Writes (Phase 3): what the page sends to /api/p06/write after a local change ---------- */

export const SANDBOX_STUDENT = "COOP-Z001";
export const PROTECTED_STUDENTS = [
  "COOP-B001",
  "COOP-B002",
  "COOP-B003",
  "COOP-B004",
  "COOP-B005",
  "COOP-B006",
];
export type WriteScope = "off" | "sandbox" | "all";

/** True when this scope lets P06 write for the student. The demo thread COOP-B001..B006 is never written. */
export function studentInScope(studentId: string, scope: WriteScope): boolean {
  if (scope === "off" || PROTECTED_STUDENTS.includes(studentId)) return false;
  return scope === "all" ? /^COOP-[A-Z]\d{3}$/.test(studentId) : studentId === SANDBOX_STUDENT;
}

export type PendingWrite =
  | { action: "gap_status"; gap_id: string; status: "acknowledged" | "resolved" }
  | {
      action: "evidence";
      local_id: string;
      shared_id: string | null;
      student_id: string;
      skill_id: string;
      gap_id: string | null;
      activity: string;
      review_outcome: Evidence["review_outcome"];
      reviewer: string | null;
      reviewed_at: string | null;
    };

/**
 * The shared-database writes one local change needs, in order: evidence first, then gap status, so a
 * gap is never resolved before its evidence exists. Only gaps read from the database are sent; demo
 * gaps exist only in this browser.
 */
export function pendingWrites(
  before: P06State,
  after: P06State,
  scope: WriteScope,
): PendingWrite[] {
  if (scope === "off") return [];
  const out: PendingWrite[] = [];
  for (const e of after.evidence) {
    if (!studentInScope(e.student_id, scope)) continue;
    const old = before.evidence.find((x) => x.evidence_id === e.evidence_id);
    if (old && old.review_outcome === e.review_outcome) continue;
    const gap = e.gap_id ? after.gaps.find((g) => g.gap_id === e.gap_id) : undefined;
    out.push({
      action: "evidence",
      local_id: e.evidence_id,
      shared_id: e.shared_id ?? null,
      student_id: e.student_id,
      skill_id: e.skill_id,
      gap_id: gap?.origin === "shared" ? gap.gap_id : null,
      activity: e.activity,
      review_outcome: e.review_outcome,
      reviewer: e.reviewer,
      reviewed_at: e.reviewed_at,
    });
  }
  for (const g of after.gaps) {
    if (g.origin !== "shared" || !studentInScope(g.student_id, scope) || g.status === "sent")
      continue;
    const old = before.gaps.find((x) => x.gap_id === g.gap_id);
    if (old?.status === g.status) continue;
    out.push({ action: "gap_status", gap_id: g.gap_id, status: g.status });
  }
  return out;
}

/** Records the database's ID for a local evidence record after it was written. */
export function withSharedId(s: P06State, localId: string, sharedId: string): P06State {
  return {
    ...s,
    evidence: s.evidence.map((e) =>
      e.evidence_id === localId ? { ...e, shared_id: sharedId } : e,
    ),
  };
}

/** Browser side: asks this host whether P06 can write, and sends the writes one by one. */
export async function getWriteStatus(): Promise<{ enabled: boolean; scope: WriteScope }> {
  try {
    const r = await fetch("/api/p06/write", { headers: { Accept: "application/json" } });
    if (!r.ok) return { enabled: false, scope: "off" };
    return (await r.json()) as { enabled: boolean; scope: WriteScope };
  } catch {
    return { enabled: false, scope: "off" };
  }
}

export async function sendWrite(
  w: PendingWrite,
): Promise<{ ok: boolean; message: string; evidence_id?: string }> {
  const body = w.action === "evidence" ? (({ local_id: _local, ...rest }) => rest)(w) : w;
  try {
    const r = await fetch("/api/p06/write", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    const j = (await r.json()) as { message?: string; error?: string; evidence_id?: string };
    return r.ok
      ? {
          ok: true,
          message: j.message ?? "Saved.",
          ...(j.evidence_id ? { evidence_id: j.evidence_id } : {}),
        }
      : { ok: false, message: j.error ?? `HTTP ${r.status}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Network error" };
  }
}
