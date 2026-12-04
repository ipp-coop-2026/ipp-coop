import { afterEach, describe, expect, it } from "vitest";
import {
  mergeShared,
  pendingWrites,
  reviewEvidence,
  seedP06,
  studentInScope,
  submitEvidence,
  withSharedId,
  type P06State,
  type Result,
} from "@/lib/p06";
import {
  apply,
  nextSharedEvidenceId,
  validate,
  writeStatus,
  WriteRefused,
} from "@/lib/p06/shared-write";

const NOW = "2026-12-04T09:00:00.000Z";
const ok = (r: Result): P06State => {
  if (!r.ok) throw new Error(r.msg);
  return r.state;
};
const g = globalThis as { __IPP_ENV?: Record<string, string> };
afterEach(() => {
  delete g.__IPP_ENV;
});

const sandboxGap = {
  gap_id: "GAP-Z0001",
  recommendation_id: "REC-00000999",
  student_id: "COOP-Z001",
  skill_id: "SK-SQL-01",
  opportunity_id: "OP-999",
  requirement: "mandatory" as const,
  status: "sent" as const,
  created_at: NOW,
  updated_at: NOW,
};

describe("P06 write scope", () => {
  it("is off without a key and sandbox by default", () => {
    expect(writeStatus()).toEqual({ enabled: false, scope: "off" });
    g.__IPP_ENV = { P06_TEAM_KEY: "test-key" };
    expect(writeStatus()).toEqual({ enabled: true, scope: "sandbox" });
    g.__IPP_ENV = { P06_TEAM_KEY: "test-key", P06_WRITE_SCOPE: "all" };
    expect(writeStatus().scope).toBe("all");
  });

  it("never writes for the protected demo thread", () => {
    expect(studentInScope("COOP-Z001", "sandbox")).toBe(true);
    expect(studentInScope("COOP-A123", "sandbox")).toBe(false);
    expect(studentInScope("COOP-A123", "all")).toBe(true);
    expect(studentInScope("COOP-B001", "all")).toBe(false);
    expect(studentInScope("COOP-Z001", "off")).toBe(false);
  });
});

describe("P06 write validation", () => {
  const ev = {
    action: "evidence",
    shared_id: null,
    student_id: "COOP-Z001",
    skill_id: "SK-SQL-01",
    gap_id: "GAP-Z0001",
    activity: "SQL practice set",
    review_outcome: "demonstrated",
    reviewer: "Sandbox reviewer",
    reviewed_at: "2026-12-04",
  };

  it("refuses when off, for the demo thread, and outside the sandbox", () => {
    expect(() => validate(ev, "off")).toThrow(WriteRefused);
    expect(() => validate({ ...ev, student_id: "COOP-B001" }, "all")).toThrow(
      /protected demo thread/,
    );
    expect(() => validate({ ...ev, student_id: "COOP-A123" }, "sandbox")).toThrow(
      /sandbox student/,
    );
  });

  it("needs a reviewer and date for a reviewed record, and only forward gap statuses", () => {
    expect(() => validate({ ...ev, reviewer: "" }, "sandbox")).toThrow(/reviewer/);
    expect(() => validate({ ...ev, reviewed_at: null }, "sandbox")).toThrow(/date/);
    expect(
      validate({ ...ev, review_outcome: "pending", reviewer: null, reviewed_at: null }, "sandbox")
        .action,
    ).toBe("evidence");
    expect(() =>
      validate({ action: "gap_status", gap_id: "GAP-Z0001", status: "sent" }, "sandbox"),
    ).toThrow();
    expect(
      validate({ action: "gap_status", gap_id: "GAP-Z0001", status: "resolved" }, "sandbox"),
    ).toEqual({
      action: "gap_status",
      gap_id: "GAP-Z0001",
      status: "resolved",
    });
  });

  it("numbers sandbox evidence from 9001 and class evidence below 9000", () => {
    expect(nextSharedEvidenceId([], "SK-SQL-01", true)).toBe("E-SQL-9001");
    expect(nextSharedEvidenceId(["E-SQL-9001", "E-SQL-15"], "SK-SQL-01", true)).toBe("E-SQL-9002");
    expect(nextSharedEvidenceId(["E-SQL-9001", "E-SQL-15"], "SK-SQL-01", false)).toBe("E-SQL-16");
  });
});

describe("P06 apply (mocked database)", () => {
  type Call = { url: string; method: string; body: unknown; key: string | null };
  const mock = (responses: Record<string, unknown>) => {
    const calls: Call[] = [];
    const f = (async (url: string, init: RequestInit) => {
      const method = init.method ?? "GET";
      calls.push({
        url,
        method,
        body: init.body ? JSON.parse(String(init.body)) : null,
        key: (init.headers as Record<string, string>)["x-team-key"] ?? null,
      });
      const hit = Object.entries(responses).find(([k]) => `${method} ${url}`.includes(k));
      return new Response(hit ? JSON.stringify(hit[1]) : "", { status: 200 });
    }) as unknown as typeof fetch;
    return { f, calls };
  };

  it("moves a gap forward with the team key and never backwards", async () => {
    g.__IPP_ENV = { P06_TEAM_KEY: "test-key" };
    const m = mock({
      "GET https://": [{ gap_id: "GAP-Z0001", student_id: "COOP-Z001", status: "sent" }],
      "PATCH https://": [{}],
    });
    const r = await apply(
      { action: "gap_status", gap_id: "GAP-Z0001", status: "acknowledged" },
      "sandbox",
      m.f,
    );
    expect(r.message).toMatch(/now acknowledged/);
    const patch = m.calls.find((c) => c.method === "PATCH");
    expect(patch).toMatchObject({ body: { status: "acknowledged" }, key: "test-key" });

    const m2 = mock({
      "GET https://": [{ gap_id: "GAP-Z0001", student_id: "COOP-Z001", status: "resolved" }],
    });
    const r2 = await apply(
      { action: "gap_status", gap_id: "GAP-Z0001", status: "acknowledged" },
      "sandbox",
      m2.f,
    );
    expect(r2.message).toMatch(/already resolved/);
    expect(m2.calls.some((c) => c.method === "PATCH")).toBe(false);
  });

  it("refuses a database gap that belongs to the demo thread", async () => {
    g.__IPP_ENV = { P06_TEAM_KEY: "test-key" };
    const m = mock({
      "GET https://": [{ gap_id: "GAP-0001", student_id: "COOP-B001", status: "sent" }],
    });
    await expect(
      apply({ action: "gap_status", gap_id: "GAP-0001", status: "acknowledged" }, "all", m.f),
    ).rejects.toThrow(/protected/);
  });

  it("inserts new evidence with the next sandbox ID and the skill's module", async () => {
    g.__IPP_ENV = { P06_TEAM_KEY: "test-key" };
    const m = mock({
      "skill_evidence?select=evidence_id&evidence_id=like": [
        { evidence_id: "E-SQL-9001" },
        { evidence_id: "E-SQL-15" },
      ],
      "learning_modules?": [{ module_id: "MOD-SQL-01" }],
    });
    const r = await apply(
      {
        action: "evidence",
        shared_id: null,
        student_id: "COOP-Z001",
        skill_id: "SK-SQL-01",
        gap_id: "GAP-Z0001",
        activity: "SQL practice set",
        review_outcome: "pending",
        reviewer: null,
        reviewed_at: null,
      },
      "sandbox",
      m.f,
    );
    expect(r.evidence_id).toBe("E-SQL-9002");
    expect(m.calls.find((c) => c.method === "POST")?.body).toMatchObject({
      evidence_id: "E-SQL-9002",
      module_id: "MOD-SQL-01",
      gap_id: "GAP-Z0001",
      review_outcome: "pending",
    });
  });
});

describe("P06 pending writes", () => {
  it("sends nothing for demo students or demo gaps", () => {
    const s0 = seedP06();
    const s1 = ok(reviewEvidence(s0, "E-JIRA-01", "demonstrated", "Reviewer A", "", NOW));
    expect(pendingWrites(s0, s1, "all")).toEqual([]);
  });

  it("sends evidence before the gap it resolves, then uses the database ID", () => {
    const s0 = mergeShared(seedP06(), [sandboxGap], []).state;
    const s1 = ok(
      submitEvidence(
        s0,
        {
          studentId: "COOP-Z001",
          skillId: "SK-SQL-01",
          activity: "SQL practice set",
          note: "",
          link: "",
          gapId: "GAP-Z0001",
        },
        NOW,
      ),
    );
    const w1 = pendingWrites(s0, s1, "sandbox");
    expect(w1.map((w) => w.action)).toEqual(["evidence", "gap_status"]);
    expect(w1[1]).toEqual({ action: "gap_status", gap_id: "GAP-Z0001", status: "acknowledged" });
    expect(pendingWrites(s0, s1, "off")).toEqual([]);

    const local = s1.evidence[0]!.evidence_id;
    const s2 = withSharedId(s1, local, "E-SQL-9002");
    const s3 = ok(reviewEvidence(s2, local, "demonstrated", "Reviewer A", "", NOW));
    const w3 = pendingWrites(s2, s3, "sandbox");
    expect(w3[0]).toMatchObject({
      action: "evidence",
      shared_id: "E-SQL-9002",
      review_outcome: "demonstrated",
      gap_id: "GAP-Z0001",
    });
    expect(w3[1]).toEqual({ action: "gap_status", gap_id: "GAP-Z0001", status: "resolved" });
  });
});
