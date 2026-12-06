/**
 * P06 rules. Pure functions: each takes the state and returns a new one (or a reason it cannot),
 * so pages, tests and a future server route share one set of rules.
 *
 * Who decides: a named P06 reviewer records every evidence outcome. Nothing here marks a skill as
 * reviewed in a profile (P01's coordinator accepts it) or says a student is eligible (P05, P03).
 */
import { COURSES, QUIZ, taskFor } from "./content";
import type {
  CourseProgress,
  Evidence,
  EvidenceOutcome,
  Gap,
  Learner,
  P06State,
  PracticeTask,
  ReadinessSummary,
  Result,
} from "./types";

export const allLessons = () => COURSES.flatMap((c) => c.lessons);
export const TOTAL_LESSONS = allLessons().length;
export const ACTIVITY_MIN = 8;
export const COMMENT_MIN = 10;
export const READINESS_NOTE =
  "Preparation summary from P06 skills training. It is not an eligibility or placement decision.";

const log = (
  s: P06State,
  actor: string,
  action: string,
  ref: string,
  now: string,
): P06State["history"] => [{ at: now, actor, action, ref }, ...s.history].slice(0, 200);

export function learnerOf(s: P06State, studentId: string): Learner {
  return (
    s.learners.find((l) => l.student_id === studentId) ?? {
      student_id: studentId,
      completed: [],
      quiz: [],
    }
  );
}

function withLearner(s: P06State, l: Learner): P06State {
  const others = s.learners.filter((x) => x.student_id !== l.student_id);
  return { ...s, learners: [...others, l] };
}

export function courseProgress(l: Learner): CourseProgress[] {
  return COURSES.map((c) => {
    const done = c.lessons.filter((x) => l.completed.includes(x.id)).length;
    return {
      course_id: c.id,
      title: c.title,
      completed: done,
      total: c.lessons.length,
      status: done === 0 ? "not_started" : done === c.lessons.length ? "completed" : "in_progress",
    };
  });
}

/** Lessons plus the quiz, as in the MVP: 13 lessons and one quiz attempt make 100%. */
export function learningPct(l: Learner): number {
  const lessons = allLessons().filter((x) => l.completed.includes(x.id)).length;
  return Math.round(((lessons + (l.quiz.length ? 1 : 0)) / (TOTAL_LESSONS + 1)) * 100);
}

export function toggleLesson(
  s: P06State,
  studentId: string,
  lessonId: string,
  now: string,
): Result {
  if (!allLessons().some((x) => x.id === lessonId))
    return { ok: false, msg: "That lesson does not exist." };
  const l = learnerOf(s, studentId);
  const done = l.completed.includes(lessonId);
  const next = {
    ...l,
    completed: done ? l.completed.filter((x) => x !== lessonId) : [...l.completed, lessonId],
  };
  const state = {
    ...withLearner(s, next),
    history: log(
      s,
      studentId,
      done ? "Lesson marked incomplete" : "Lesson completed",
      lessonId,
      now,
    ),
  };
  return {
    ok: true,
    state,
    msg: done ? "Lesson marked incomplete." : "Lesson completed. Progress saved.",
  };
}

export function submitQuiz(
  s: P06State,
  studentId: string,
  answers: (number | undefined)[],
  now: string,
): Result {
  if (answers.length !== QUIZ.length || answers.some((a) => a === undefined)) {
    return { ok: false, msg: `Answer all ${QUIZ.length} questions, then submit.` };
  }
  const score = QUIZ.reduce((n, q, i) => n + (q.answer === answers[i] ? 1 : 0), 0);
  const l = learnerOf(s, studentId);
  const next = { ...l, quiz: [...l.quiz, { score, total: QUIZ.length, submitted_at: now }] };
  return {
    ok: true,
    state: {
      ...withLearner(s, next),
      history: log(s, studentId, `CV quiz: ${score}/${QUIZ.length}`, "quiz", now),
    },
    msg: `Quiz recorded: ${score} out of ${QUIZ.length}.`,
  };
}

export const gapsOf = (s: P06State, studentId: string): Gap[] =>
  s.gaps
    .filter((g) => g.student_id === studentId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

export const evidenceOf = (s: P06State, studentId: string): Evidence[] =>
  s.evidence
    .filter((e) => e.student_id === studentId)
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));

/** The demo thread (COOP-B001..B006) and the sandbox student (COOP-Z001): the reviewer's default view. */
export const DEMO_STUDENT_IDS = [
  "COOP-B001",
  "COOP-B002",
  "COOP-B003",
  "COOP-B004",
  "COOP-B005",
  "COOP-B006",
  "COOP-Z001",
];
export const isDemoStudent = (studentId: string): boolean => DEMO_STUDENT_IDS.includes(studentId);

/**
 * Gaps waiting for P06: new ones first (mandatory before desirable), then those in training.
 * `scope: "demo"` keeps only the demo thread and the sandbox, so they are not buried under the class's gaps.
 */
export function gapQueue(s: P06State, scope: "demo" | "all" = "all"): Gap[] {
  const rank = (g: Gap) =>
    (g.status === "sent" ? 0 : g.status === "acknowledged" ? 1 : 2) * 2 +
    (g.requirement === "mandatory" ? 0 : 1);
  return s.gaps
    .filter((g) => scope === "all" || isDemoStudent(g.student_id))
    .sort((a, b) => rank(a) - rank(b) || a.created_at.localeCompare(b.created_at));
}

export const reviewQueue = (s: P06State): Evidence[] =>
  s.evidence
    .filter((e) => e.review_outcome === "pending")
    .sort((a, b) => a.submitted_at.localeCompare(b.submitted_at));

/** P06 accepts a P05 hand-off and gives the student a practice task: sent → acknowledged. */
export function acknowledgeGap(s: P06State, gapId: string, reviewer: string, now: string): Result {
  const g = s.gaps.find((x) => x.gap_id === gapId);
  if (!g) return { ok: false, msg: `Gap ${gapId} was not found.` };
  if (!reviewer.trim()) return { ok: false, msg: "Enter your name as the P06 reviewer." };
  if (g.status !== "sent") return { ok: false, msg: `Gap ${gapId} is already ${g.status}.` };
  const gaps = s.gaps.map((x) =>
    x.gap_id === gapId ? { ...x, status: "acknowledged" as const, updated_at: now } : x,
  );
  return {
    ok: true,
    state: {
      ...s,
      gaps,
      history: log(
        s,
        reviewer.trim(),
        `Training started: ${taskFor(g.skill_id).title}`,
        gapId,
        now,
      ),
    },
    msg: `Training started for ${gapId}. The student now sees the practice task.`,
  };
}

/** Next evidence number for a skill: E-SQL-07 exists, so the next SQL record is E-SQL-08. */
export function nextEvidenceId(s: P06State, skillId: string): string {
  const code = /^SK-([A-Z]+)-\d+$/.exec(skillId)?.[1] ?? "GEN";
  const used = s.evidence
    .map((e) => new RegExp(`^E-${code}-(\\d+)$`).exec(e.evidence_id)?.[1])
    .filter((n): n is string => !!n)
    .map(Number);
  const n = (used.length ? Math.max(...used) : 0) + 1;
  return `E-${code}-${String(n).padStart(2, "0")}`;
}

export interface EvidenceInput {
  studentId: string;
  skillId: string;
  activity: string;
  note: string;
  link: string;
  gapId: string | null;
}

export type EvidenceErrors = Partial<Record<"skill" | "activity" | "link" | "gap", string>>;

export function validateEvidence(s: P06State, i: EvidenceInput): EvidenceErrors {
  const errors: EvidenceErrors = {};
  if (!/^SK-[A-Z]+-\d+$/.test(i.skillId)) errors.skill = "Choose a skill.";
  if (i.activity.trim().length < ACTIVITY_MIN)
    errors.activity = `Name the activity in at least ${ACTIVITY_MIN} characters.`;
  if (i.link.trim() && !/^https:\/\/\S+$/i.test(i.link.trim()))
    errors.link = "Use a full https:// link, or leave it empty.";
  if (i.gapId) {
    const g = s.gaps.find((x) => x.gap_id === i.gapId);
    if (!g || g.student_id !== i.studentId) errors.gap = "That gap is not this student's.";
    else if (g.status === "resolved") errors.gap = "That gap is already resolved.";
    else if (g.skill_id !== i.skillId) errors.gap = "The gap is for another skill.";
  }
  const pending = s.evidence.find(
    (e) =>
      e.student_id === i.studentId && e.skill_id === i.skillId && e.review_outcome === "pending",
  );
  if (pending) errors.skill = `${pending.evidence_id} for this skill is still waiting for review.`;
  return errors;
}

/** The student submits work for one skill. It waits for a P06 reviewer ("pending"). */
export function submitEvidence(s: P06State, i: EvidenceInput, now: string): Result {
  const errors = validateEvidence(s, i);
  const first = Object.values(errors)[0];
  if (first) return { ok: false, msg: first };
  const id = nextEvidenceId(s, i.skillId);
  const e: Evidence = {
    evidence_id: id,
    student_id: i.studentId,
    skill_id: i.skillId,
    activity: i.activity.trim(),
    review_outcome: "pending",
    reviewer: null,
    reviewed_at: null,
    submitted_at: now,
    gap_id: i.gapId,
    note: i.note.trim(),
    link: i.link.trim() || null,
    review_comment: null,
    origin: "demo",
  };
  // Submitting work for a gap that P06 has not picked up yet starts its training too.
  const gaps = s.gaps.map((g) =>
    g.gap_id === i.gapId && g.status === "sent"
      ? { ...g, status: "acknowledged" as const, updated_at: now }
      : g,
  );
  return {
    ok: true,
    state: {
      ...s,
      gaps,
      evidence: [e, ...s.evidence],
      history: log(s, i.studentId, "Evidence submitted", id, now),
    },
    msg: `${id} submitted. A P06 reviewer will check it.`,
  };
}

/**
 * A named reviewer records the outcome. "Demonstrated" resolves the linked gap (and any other open gap
 * for the same student and skill); the other outcomes need a comment the student can act on.
 */
export function reviewEvidence(
  s: P06State,
  evidenceId: string,
  outcome: Exclude<EvidenceOutcome, "pending">,
  reviewer: string,
  comment: string,
  now: string,
): Result {
  const e = s.evidence.find((x) => x.evidence_id === evidenceId);
  if (!e) return { ok: false, msg: `Evidence ${evidenceId} was not found.` };
  if (e.review_outcome !== "pending")
    return {
      ok: false,
      msg: `${evidenceId} was already reviewed (${e.review_outcome.replace("_", " ")}).`,
    };
  if (!reviewer.trim()) return { ok: false, msg: "Enter your name as the P06 reviewer." };
  if (outcome !== "demonstrated" && comment.trim().length < COMMENT_MIN) {
    return {
      ok: false,
      msg: `Tell the student what to change (at least ${COMMENT_MIN} characters).`,
    };
  }
  const day = now.slice(0, 10);
  const evidence = s.evidence.map((x) =>
    x.evidence_id === evidenceId
      ? {
          ...x,
          review_outcome: outcome,
          reviewer: reviewer.trim(),
          reviewed_at: day,
          review_comment: comment.trim() || null,
        }
      : x,
  );
  const resolves = (g: Gap) =>
    outcome === "demonstrated" &&
    g.status !== "resolved" &&
    g.student_id === e.student_id &&
    g.skill_id === e.skill_id;
  const gaps = s.gaps.map((g) =>
    resolves(g)
      ? { ...g, status: "resolved" as const, updated_at: now, evidence_id: evidenceId }
      : g,
  );
  const resolved = s.gaps.filter(resolves).length;
  const label = outcome.replace("_", " ");
  return {
    ok: true,
    state: {
      ...s,
      evidence,
      gaps,
      history: log(s, reviewer.trim(), `Evidence ${label}`, evidenceId, now),
    },
    msg: `${evidenceId} recorded as ${label}.${resolved ? ` ${resolved} skill gap${resolved > 1 ? "s" : ""} resolved; P01 can now accept it.` : ""}`,
  };
}

/** Rules-based next step for one student (no model). An open gap comes before the next lesson. */
export function nextStep(
  s: P06State,
  studentId: string,
): {
  kind: "gap" | "lesson" | "quiz" | "done";
  text: string;
  task?: PracticeTask;
  courseId?: string | undefined;
  lessonId?: string;
} {
  const l = learnerOf(s, studentId);
  const open = gapsOf(s, studentId).filter((g) => g.status !== "resolved");
  const waiting = (g: Gap) =>
    s.evidence.some(
      (e) =>
        e.student_id === studentId && e.skill_id === g.skill_id && e.review_outcome === "pending",
    );
  const gap =
    open.find((g) => g.requirement === "mandatory" && !waiting(g)) ?? open.find((g) => !waiting(g));
  if (gap) {
    const t = taskFor(gap.skill_id);
    return {
      kind: "gap",
      text: `${t.title}: a ${gap.requirement} skill for ${gap.opportunity_id}.`,
      task: t,
      courseId: t.course_id ?? undefined,
    };
  }
  for (const c of COURSES) {
    const lesson = c.lessons.find((x) => !l.completed.includes(x.id));
    if (lesson)
      return {
        kind: "lesson",
        text: `${c.title}: ${lesson.title}`,
        courseId: c.id,
        lessonId: lesson.id,
      };
  }
  if (!l.quiz.length) return { kind: "quiz", text: "Take the CV quiz." };
  return {
    kind: "done",
    text: "All lessons and the quiz are done. Keep adding evidence of your work.",
  };
}

/** P06 → P07 hand-off (`p06-readiness/1`). */
export function readinessSummary(s: P06State, studentId: string, now: string): ReadinessSummary {
  const l = learnerOf(s, studentId);
  const ev = evidenceOf(s, studentId);
  const last = l.quiz.at(-1) ?? null;
  return {
    contract: "p06-readiness/1",
    source_module: "P06",
    student_id: studentId,
    generated_at: now,
    learning_progress_pct: learningPct(l),
    courses: courseProgress(l),
    cv_quiz: { latest_score: last?.score ?? null, total: QUIZ.length, attempts: l.quiz.length },
    demonstrated_skills: ev
      .filter((e) => e.review_outcome === "demonstrated")
      .map((e) => ({
        skill_id: e.skill_id,
        evidence_id: e.evidence_id,
        reviewed_at: e.reviewed_at,
      })),
    pending_evidence: ev.filter((e) => e.review_outcome === "pending").length,
    open_gaps: gapsOf(s, studentId)
      .filter((g) => g.status !== "resolved")
      .map((g) => ({
        gap_id: g.gap_id,
        skill_id: g.skill_id,
        requirement: g.requirement,
        status: g.status,
      })),
    note: READINESS_NOTE,
  };
}
