/**
 * P06 (Internship preparation LMS / skills training, Team 6) public API. Other teams import from "@/lib/p06" only.
 *
 *   import { readinessSummary, forP01, getP06 } from "@/lib/p06";
 *
 * Students take short courses and a CV quiz, and send evidence for skill gaps that P05 handed over.
 * A named P06 reviewer records each outcome; demonstrated evidence resolves the gap and goes to P01.
 */
export { P06_KEY, getP06, resetP06, runP06, saveP06, useP06 } from "./store";
export { P06_REVIEWER_SEED, STUDENTS, seedP06, studentName } from "./seed";
export { COURSES, QUIZ, SKILL_LABELS, TASKS, skillLabel, taskFor } from "./content";
export {
  ACTIVITY_MIN,
  COMMENT_MIN,
  DEMO_STUDENT_IDS,
  READINESS_NOTE,
  TOTAL_LESSONS,
  acknowledgeGap,
  allLessons,
  courseProgress,
  evidenceOf,
  gapQueue,
  gapsOf,
  isDemoStudent,
  learnerOf,
  learningPct,
  nextEvidenceId,
  nextStep,
  readinessSummary,
  reviewEvidence,
  reviewQueue,
  submitEvidence,
  submitQuiz,
  toggleLesson,
  validateEvidence,
  type EvidenceErrors,
  type EvidenceInput,
} from "./rules";
export {
  PROTECTED_STUDENTS,
  SANDBOX_STUDENT,
  forP01,
  getWriteStatus,
  mergeShared,
  pendingWrites,
  readShared,
  sendWrite,
  studentInScope,
  toEvidenceRow,
  toGapRow,
  withSharedId,
  type PendingWrite,
  type WriteScope,
} from "./contract";
export type * from "./types";
