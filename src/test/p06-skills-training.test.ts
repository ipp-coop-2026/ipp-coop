import { describe, expect, it } from "vitest";
import {
  QUIZ,
  TOTAL_LESSONS,
  acknowledgeGap,
  forP01,
  gapQueue,
  learnerOf,
  learningPct,
  mergeShared,
  nextEvidenceId,
  nextStep,
  readinessSummary,
  reviewEvidence,
  reviewQueue,
  seedP06,
  submitEvidence,
  submitQuiz,
  taskFor,
  toggleLesson,
  type P06State,
  type Result,
} from "@/lib/p06";
import { SEED_EVIDENCE } from "@/lib/p01/seed";

const NOW = "2026-12-03T09:00:00.000Z";
const ok = (r: Result): P06State => {
  if (!r.ok) throw new Error(r.msg);
  return r.state;
};

describe("P06 learning", () => {
  it("has the MVP's 13 lessons and 3 quiz questions", () => {
    expect(TOTAL_LESSONS).toBe(13);
    expect(QUIZ).toHaveLength(3);
  });

  it("toggles a lesson and counts progress with the quiz as one step", () => {
    const s0 = seedP06();
    expect(learningPct(learnerOf(s0, "COOP-B001"))).toBe(Math.round((5 / 14) * 100));
    const s1 = ok(toggleLesson(s0, "COOP-B001", "cv-structure", NOW));
    expect(learnerOf(s1, "COOP-B001").completed).toContain("cv-structure");
    const s2 = ok(toggleLesson(s1, "COOP-B001", "cv-structure", NOW));
    expect(learnerOf(s2, "COOP-B001").completed).not.toContain("cv-structure");
    expect(toggleLesson(s0, "COOP-B001", "nope", NOW).ok).toBe(false);
  });

  it("scores the quiz and refuses missing answers", () => {
    const s0 = seedP06();
    expect(submitQuiz(s0, "COOP-B003", [0, 1], NOW).ok).toBe(false);
    const s1 = ok(submitQuiz(s0, "COOP-B003", [0, 1, 0], NOW));
    expect(learnerOf(s1, "COOP-B003").quiz.at(-1)?.score).toBe(2);
  });
});

describe("P06 gaps and evidence", () => {
  it("lists new mandatory gaps first and only P06 moves sent → acknowledged", () => {
    const s0 = seedP06();
    const q = gapQueue(s0);
    expect(q[0]?.status).toBe("sent");
    expect(q[0]?.requirement).toBe("mandatory");
    expect(acknowledgeGap(s0, "GAP-D002", " ", NOW).ok).toBe(false);
    const s1 = ok(acknowledgeGap(s0, "GAP-D002", "Reviewer A", NOW));
    expect(s1.gaps.find((g) => g.gap_id === "GAP-D002")?.status).toBe("acknowledged");
    expect(acknowledgeGap(s1, "GAP-D002", "Reviewer A", NOW).ok).toBe(false);
  });

  it("shows only the demo thread and the sandbox by default", () => {
    const row = {
      gap_id: "GAP-0101",
      recommendation_id: "REC-1",
      student_id: "COOP-A123",
      skill_id: "SK-GIS-01",
      opportunity_id: "OP-030",
      requirement: "mandatory" as const,
      status: "sent" as const,
      created_at: NOW,
      updated_at: NOW,
    };
    const sandbox = { ...row, gap_id: "GAP-Z001", student_id: "COOP-Z001" };
    const s = mergeShared(seedP06(), [row, sandbox], []).state;
    const demo = gapQueue(s, "demo").map((g) => g.gap_id);
    expect(demo).toContain("GAP-D001");
    expect(demo).toContain("GAP-Z001");
    expect(demo).not.toContain("GAP-0101");
    expect(gapQueue(s).map((g) => g.gap_id)).toContain("GAP-0101");
  });

  it("numbers evidence after the existing records", () => {
    const s0 = seedP06();
    expect(nextEvidenceId(s0, "SK-SQL-01")).toBe("E-SQL-08");
    expect(nextEvidenceId(s0, "SK-GIS-01")).toBe("E-GIS-01");
  });

  it("validates a submission and blocks a second pending one for the same skill", () => {
    const s0 = seedP06();
    const base = {
      studentId: "COOP-B004",
      skillId: "SK-SQL-01",
      activity: "SQL practice set: freight",
      note: "",
      link: "",
      gapId: "GAP-D002",
    };
    expect(submitEvidence(s0, { ...base, activity: "short" }, NOW).ok).toBe(false);
    expect(submitEvidence(s0, { ...base, link: "http://x" }, NOW).ok).toBe(false);
    expect(submitEvidence(s0, { ...base, gapId: "GAP-D001" }, NOW).ok).toBe(false);
    const s1 = ok(submitEvidence(s0, base, NOW));
    expect(s1.evidence[0]).toMatchObject({
      evidence_id: "E-SQL-08",
      review_outcome: "pending",
      gap_id: "GAP-D002",
    });
    expect(s1.gaps.find((g) => g.gap_id === "GAP-D002")?.status).toBe("acknowledged");
    expect(submitEvidence(s1, base, NOW).ok).toBe(false);
  });

  it("needs a reviewer and, unless demonstrated, a comment", () => {
    const s0 = seedP06();
    expect(reviewQueue(s0).map((e) => e.evidence_id)).toEqual(["E-JIRA-01"]);
    expect(reviewEvidence(s0, "E-JIRA-01", "demonstrated", "", "", NOW).ok).toBe(false);
    expect(reviewEvidence(s0, "E-JIRA-01", "revision_requested", "Reviewer A", "fix", NOW).ok).toBe(
      false,
    );
    const s1 = ok(
      reviewEvidence(
        s0,
        "E-JIRA-01",
        "revision_requested",
        "Reviewer A",
        "Add a screenshot of the board.",
        NOW,
      ),
    );
    expect(s1.gaps.find((g) => g.gap_id === "GAP-D001")?.status).toBe("acknowledged");
    expect(reviewEvidence(s1, "E-JIRA-01", "demonstrated", "Reviewer A", "", NOW).ok).toBe(false);
  });

  it("demonstrated evidence resolves the gap and reaches P01 in skill_evidence shape", () => {
    const s1 = ok(reviewEvidence(seedP06(), "E-JIRA-01", "demonstrated", "Reviewer A", "", NOW));
    const g = s1.gaps.find((x) => x.gap_id === "GAP-D001");
    expect(g).toMatchObject({ status: "resolved", evidence_id: "E-JIRA-01" });
    const row = forP01(s1).find((r) => r.evidence_id === "E-JIRA-01");
    expect(row).toEqual({
      evidence_id: "E-JIRA-01",
      student_id: "COOP-B001",
      skill_id: "SK-JIRA-01",
      activity: "Jira practice board: create, assign and update work items",
      review_outcome: "demonstrated",
      reviewer: "Reviewer A",
      reviewed_at: "2026-12-03",
    });
  });

  it("seed evidence agrees with P01's copies", () => {
    const s = seedP06();
    for (const p01 of SEED_EVIDENCE) {
      const mine = s.evidence.find((e) => e.evidence_id === p01.evidence_id);
      expect(mine, p01.evidence_id).toBeDefined();
      expect(mine).toMatchObject({
        student_id: p01.student_id,
        skill_id: p01.skill_id,
        review_outcome: p01.review_outcome,
      });
    }
  });
});

describe("P06 hand-offs", () => {
  it("merges shared gaps and evidence without undoing local progress", () => {
    const s0 = seedP06();
    const row = {
      gap_id: "GAP-0101",
      recommendation_id: "REC-1",
      student_id: "COOP-B003",
      skill_id: "SK-GIS-01",
      opportunity_id: "OP-030",
      requirement: "desirable" as const,
      status: "sent" as const,
      created_at: NOW,
      updated_at: NOW,
    };
    const older = { ...row, gap_id: "GAP-D001", status: "sent" as const };
    const ev = {
      evidence_id: "E-STAT-04",
      student_id: "COOP-B004",
      skill_id: "SK-STAT-01",
      activity: "Stats",
      review_outcome: "demonstrated" as const,
      reviewer: "R",
      reviewed_at: "2026-10-01",
    };
    const { state, added } = mergeShared(
      s0,
      [row, older],
      [ev, { ...ev, evidence_id: "E-SQL-07" }],
    );
    expect(added).toBe(2);
    expect(state.gaps.find((g) => g.gap_id === "GAP-0101")?.origin).toBe("shared");
    expect(state.gaps.find((g) => g.gap_id === "GAP-D001")?.status).toBe("acknowledged");
    expect(mergeShared(state, [row], [ev]).state).toBe(state);
  });

  it("gives P07 a readiness summary that never claims eligibility", () => {
    const r = readinessSummary(seedP06(), "COOP-B001", NOW);
    expect(r.contract).toBe("p06-readiness/1");
    expect(r.courses).toHaveLength(3);
    expect(r.demonstrated_skills.map((d) => d.evidence_id).sort()).toEqual(["E-PY-02", "E-SQL-07"]);
    expect(r.pending_evidence).toBe(1);
    expect(r.open_gaps.map((g) => g.gap_id)).toEqual(["GAP-D001"]);
    expect(r.note).toMatch(/not an eligibility/);
  });

  it("suggests a practice task for an open gap before the next lesson", () => {
    const s = seedP06();
    expect(nextStep(s, "COOP-B004")).toMatchObject({
      kind: "gap",
      task: { skill_id: "SK-SQL-01" },
    });
    // Layla's only gap already has evidence waiting, so the next lesson comes first.
    expect(nextStep(s, "COOP-B001")).toMatchObject({ kind: "lesson", lessonId: "cv-structure" });
    expect(taskFor("SK-NEW-01").checks.length).toBeGreaterThan(0);
  });
});
