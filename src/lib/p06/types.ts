/**
 * P06 (Internship preparation LMS / skills training, Team 6) record types.
 * Field names for gaps and evidence follow the shared database (`skill_gap_events`, `skill_evidence`).
 */

export interface Lesson {
  id: string;
  title: string;
  content: string[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  duration: string;
  /** Shared-vocabulary skills this course supports (SK-…), if any. */
  skill_ids: string[];
  lessons: Lesson[];
}

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
}

/** A short practice task P06 gives for one skill gap. The student's result becomes evidence. */
export interface PracticeTask {
  skill_id: string;
  title: string;
  brief: string;
  /** What the reviewer checks before recording "demonstrated". */
  checks: string[];
  /** Course a student can take first, if one fits. */
  course_id: string | null;
}

export type GapStatus = "sent" | "acknowledged" | "resolved";
export type Requirement = "mandatory" | "desirable";

/** A skill gap P05 handed to P06 (`skill_gap_events`). Only P06 moves its status. */
export interface Gap {
  gap_id: string;
  recommendation_id: string | null;
  student_id: string;
  skill_id: string;
  opportunity_id: string;
  requirement: Requirement;
  status: GapStatus;
  created_at: string;
  updated_at: string;
  /** "shared" when read from the class database, "demo" for this browser's seed. */
  origin: "shared" | "demo";
  /** Evidence that resolved the gap, once a reviewer records it as demonstrated. */
  evidence_id: string | null;
}

export type EvidenceOutcome =
  "pending" | "revision_requested" | "demonstrated" | "not_demonstrated";

/** A piece of work a student submitted for one skill (`skill_evidence`, plus P06's own fields). */
export interface Evidence {
  evidence_id: string;
  student_id: string;
  skill_id: string;
  activity: string;
  review_outcome: EvidenceOutcome;
  reviewer: string | null;
  reviewed_at: string | null;
  /** P06 fields, kept in this module only. */
  submitted_at: string;
  gap_id: string | null;
  note: string;
  link: string | null;
  review_comment: string | null;
  origin: "shared" | "demo";
  /** The shared database's ID once P06 has written the record there (can differ from the local ID). */
  shared_id?: string | null;
}

export interface QuizAttempt {
  score: number;
  total: number;
  submitted_at: string;
}

export interface Learner {
  student_id: string;
  completed: string[];
  quiz: QuizAttempt[];
}

export interface HistoryEntry {
  at: string;
  actor: string;
  action: string;
  ref: string;
}

export interface P06State {
  version: 1;
  learners: Learner[];
  gaps: Gap[];
  evidence: Evidence[];
  history: HistoryEntry[];
}

export type Result = { ok: true; state: P06State; msg: string } | { ok: false; msg: string };

export interface CourseProgress {
  course_id: string;
  title: string;
  completed: number;
  total: number;
  status: "not_started" | "in_progress" | "completed";
}

/** P06 → P07 hand-off: one student's preparation summary. Contract `p06-readiness/1`. */
export interface ReadinessSummary {
  contract: "p06-readiness/1";
  source_module: "P06";
  student_id: string;
  generated_at: string;
  learning_progress_pct: number;
  courses: CourseProgress[];
  cv_quiz: { latest_score: number | null; total: number; attempts: number };
  demonstrated_skills: { skill_id: string; evidence_id: string; reviewed_at: string | null }[];
  pending_evidence: number;
  open_gaps: { gap_id: string; skill_id: string; requirement: Requirement; status: GapStatus }[];
  /** Always the same sentence: this is preparation, never eligibility. */
  note: string;
}
