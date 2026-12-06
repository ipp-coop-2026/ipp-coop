import { describe, expect, it } from "vitest";
import type { EvidenceRow } from "@/lib/db";
import { absorbEvidence } from "@/lib/p01/evidence-in";
import { makeP01Seed } from "@/lib/p01/seed";

const row = (evidence_id: string, student_id = "COOP-B001"): EvidenceRow => ({
  evidence_id,
  student_id,
  skill_id: "SK-GIT-01",
  activity: "Synthetic practice",
  review_outcome: "demonstrated",
  reviewer: "P06 reviewer (synthetic)",
  reviewed_at: "2026-12-01",
});

describe("P01 reads P06 evidence", () => {
  it("adds a new demonstrated record and leaves the demo records alone", () => {
    const seed = makeP01Seed();
    const jira = seed.evidence.find((e) => e.evidence_id === "E-JIRA-01");
    const next = absorbEvidence(seed, [
      row("E-SQL-07"),
      row("E-SQL-07"),
      { ...row("E-JIRA-01"), review_outcome: "demonstrated" },
      row("E-NEW-01"),
      row("E-OTHER-01", "COOP-B002"),
    ]);
    expect(next.added).toBe(1);
    expect(next.already).toBe(2);
    expect(next.state.evidence.find((e) => e.evidence_id === "E-JIRA-01")).toEqual(jira);
    expect(next.state.evidence.find((e) => e.evidence_id === "E-NEW-01")?.accepted_in).toBeNull();
    expect(next.state.evidence.some((e) => e.evidence_id === "E-OTHER-01")).toBe(false);
  });

  it("returns the same state when there is nothing new", () => {
    const seed = makeP01Seed();
    const next = absorbEvidence(seed, [row("E-SQL-07")]);
    expect(next.added).toBe(0);
    expect(next.state).toBe(seed);
  });
});
