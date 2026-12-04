/**
 * P06 demo seed. Evidence IDs and outcomes match P01's copies (src/lib/p01/seed.ts) and the class
 * database (E-SQL-07, E-PY-02, E-PBI-03). Gaps marked "demo" are stand-ins for P05 hand-offs; the
 * review page adds the class database's real `skill_gap_events` when it can read them.
 * All people are synthetic (the class's COOP-B… thread).
 */
import type { Evidence, Gap, P06State } from "./types";

export const P06_REVIEWER_SEED = "P06 reviewer (synthetic)";

/** Students shown in P06, from the class's synthetic thread (names as in P05's demo slice). */
export const STUDENTS: { student_id: string; name: string }[] = [
  { student_id: "COOP-B001", name: "Layla Hassan" },
  { student_id: "COOP-B002", name: "Omar Al-Farsi" },
  { student_id: "COOP-B003", name: "Mariam Al-Suwaidi" },
  { student_id: "COOP-B004", name: "Arjun Mehta" },
  { student_id: "COOP-B005", name: "Noura Al-Hammadi" },
  { student_id: "COOP-B006", name: "Daniel Okafor" },
  { student_id: "COOP-Z001", name: "Sandbox student" },
];

export const studentName = (id: string): string =>
  STUDENTS.find((s) => s.student_id === id)?.name ?? id;

const gap = (
  g: Omit<Gap, "origin" | "recommendation_id"> & { recommendation_id?: string | null },
): Gap => ({
  recommendation_id: null,
  ...g,
  origin: "demo",
});

const ev = (
  e: Omit<Evidence, "origin" | "note" | "link" | "review_comment" | "gap_id"> &
    Partial<Pick<Evidence, "note" | "link" | "review_comment" | "gap_id">>,
): Evidence => ({
  note: "",
  link: null,
  review_comment: null,
  gap_id: null,
  ...e,
  origin: "demo",
});

export function seedP06(): P06State {
  return {
    version: 1,
    learners: [
      {
        student_id: "COOP-B001",
        completed: [
          "cv-purpose",
          "cv-achievements",
          "interview-research",
          "interview-intro",
          "workplace-listening",
        ],
        quiz: [],
      },
      {
        student_id: "COOP-B002",
        completed: [
          "cv-purpose",
          "cv-achievements",
          "cv-structure",
          "cv-tailoring",
          "interview-research",
        ],
        quiz: [{ score: 3, total: 3, submitted_at: "2026-11-20T10:00:00.000Z" }],
      },
    ],
    gaps: [
      gap({
        gap_id: "GAP-D001",
        student_id: "COOP-B001",
        skill_id: "SK-JIRA-01",
        opportunity_id: "OP-026",
        requirement: "desirable",
        status: "acknowledged",
        created_at: "2026-11-24T08:00:00.000Z",
        updated_at: "2026-11-25T09:00:00.000Z",
        evidence_id: null,
      }),
      gap({
        gap_id: "GAP-D002",
        student_id: "COOP-B004",
        skill_id: "SK-SQL-01",
        opportunity_id: "OP-027",
        requirement: "mandatory",
        status: "sent",
        created_at: "2026-11-26T08:00:00.000Z",
        updated_at: "2026-11-26T08:00:00.000Z",
        evidence_id: null,
      }),
      gap({
        gap_id: "GAP-D003",
        student_id: "COOP-B006",
        skill_id: "SK-COM-01",
        opportunity_id: "OP-029",
        requirement: "mandatory",
        status: "sent",
        created_at: "2026-11-27T08:00:00.000Z",
        updated_at: "2026-11-27T08:00:00.000Z",
        evidence_id: null,
      }),
      gap({
        gap_id: "GAP-D004",
        student_id: "COOP-B002",
        skill_id: "SK-PBI-01",
        opportunity_id: "OP-027",
        requirement: "mandatory",
        status: "resolved",
        created_at: "2026-11-10T08:00:00.000Z",
        updated_at: "2026-11-18T12:00:00.000Z",
        evidence_id: "E-PBI-11",
      }),
    ],
    evidence: [
      ev({
        evidence_id: "E-SQL-07",
        student_id: "COOP-B001",
        skill_id: "SK-SQL-01",
        activity: "SQL practice set: flight delays",
        review_outcome: "demonstrated",
        reviewer: P06_REVIEWER_SEED,
        reviewed_at: "2026-10-12",
        submitted_at: "2026-10-10T09:00:00.000Z",
      }),
      ev({
        evidence_id: "E-PY-02",
        student_id: "COOP-B001",
        skill_id: "SK-PY-01",
        activity: "pandas notebook: on-time performance",
        review_outcome: "demonstrated",
        reviewer: P06_REVIEWER_SEED,
        reviewed_at: "2026-10-15",
        submitted_at: "2026-10-13T09:00:00.000Z",
      }),
      ev({
        evidence_id: "E-JIRA-01",
        student_id: "COOP-B001",
        skill_id: "SK-JIRA-01",
        activity: "Jira practice board: create, assign and update work items",
        review_outcome: "pending",
        reviewer: null,
        reviewed_at: null,
        submitted_at: "2026-11-28T09:00:00.000Z",
        gap_id: "GAP-D001",
        note: "Five work items moved from To do to Done over a one-week practice sprint.",
      }),
      ev({
        evidence_id: "E-PBI-11",
        student_id: "COOP-B002",
        skill_id: "SK-PBI-01",
        activity: "Power BI dashboard: freight delays",
        review_outcome: "demonstrated",
        reviewer: P06_REVIEWER_SEED,
        reviewed_at: "2026-11-18",
        submitted_at: "2026-11-15T09:00:00.000Z",
        gap_id: "GAP-D004",
      }),
      ev({
        evidence_id: "E-PBI-03",
        student_id: "COOP-B005",
        skill_id: "SK-PBI-01",
        activity: "Power BI capacity dashboard",
        review_outcome: "demonstrated",
        reviewer: P06_REVIEWER_SEED,
        reviewed_at: "2026-10-05",
        submitted_at: "2026-10-03T09:00:00.000Z",
      }),
    ],
    history: [],
  };
}
