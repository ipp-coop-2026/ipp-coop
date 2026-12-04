import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Download, FileCheck2, Target } from "lucide-react";
import { useCallback, useState } from "react";
import {
  Field,
  FlashBar,
  Loading,
  P06Header,
  P06Status,
  Panel,
  ProgressBar,
  StudentSelect,
  Tabs,
  downloadJson,
  errProps,
  fmtDay,
  gapLabel,
  inputCls,
  outcomeLabel,
  primaryBtn,
  quietBtn,
  type Flash,
} from "@/components/p06/ui";
import {
  COURSES,
  QUIZ,
  SKILL_LABELS,
  TOTAL_LESSONS,
  courseProgress,
  evidenceOf,
  gapsOf,
  learnerOf,
  learningPct,
  nextStep,
  readinessSummary,
  runP06,
  skillLabel,
  studentName,
  submitEvidence,
  submitQuiz,
  taskFor,
  toggleLesson,
  useP06,
  validateEvidence,
  type P06State,
  type Result,
} from "@/lib/p06";
import { AppShell } from "@/components/AppShell";
import { useSharedWrites } from "@/components/p06/useSharedWrites";

export const Route = createFileRoute("/p06/")({
  head: () => ({ meta: [{ title: "Skills training · Internship preparation · IPP" }] }),
  component: StudentPage,
});

type Tab = "overview" | "courses" | "quiz" | "evidence" | "readiness";
const nowIso = () => new Date().toISOString();

function StudentPage() {
  const s = useP06();
  const [student, setStudent] = useState("COOP-B001");
  const [tab, setTab] = useState<Tab>("overview");
  const [course, setCourse] = useState<{ courseId: string; lessonId: string | null }>({
    courseId: "cv",
    lessonId: null,
  });
  const [flash, setFlash] = useState<Flash>(null);
  const show = useCallback(
    (r: { ok: boolean; msg: string }) => setFlash({ ok: r.ok, msg: r.msg }),
    [],
  );
  const { run } = useSharedWrites(show);
  const openCourse = (courseId: string, lessonId: string | null = null) => {
    setCourse({ courseId, lessonId });
    setTab("courses");
    setFlash(null);
  };

  return (
    <AppShell wide>
      <P06Header
        title="Skills training"
        subtitle="Short courses, a CV quiz and practice tasks for the skills your matches ask for. A P06 reviewer checks your work before a skill counts as demonstrated."
        actions={
          <StudentSelect
            value={student}
            onChange={(id) => {
              setStudent(id);
              setFlash(null);
            }}
          />
        }
      />
      {!s ? (
        <Loading />
      ) : (
        <>
          <Tabs<Tab>
            label="Skills training sections"
            value={tab}
            onChange={(t) => {
              setTab(t);
              setFlash(null);
            }}
            tabs={[
              ["overview", "Overview"],
              ["courses", "Learning paths"],
              ["quiz", "CV quiz"],
              ["evidence", "Skill gaps and evidence"],
              ["readiness", "Readiness report"],
            ]}
          />
          <FlashBar flash={flash} />
          {tab === "overview" && (
            <Overview s={s} student={student} openCourse={openCourse} go={setTab} />
          )}
          {tab === "courses" && (
            <Courses
              s={s}
              student={student}
              course={course}
              openCourse={openCourse}
              show={show}
              goQuiz={() => setTab("quiz")}
            />
          )}
          {tab === "quiz" && <Quiz key={student} s={s} student={student} show={show} />}
          {tab === "evidence" && (
            <EvidenceTab key={student} s={s} student={student} run={run} openCourse={openCourse} />
          )}
          {tab === "readiness" && <Readiness s={s} student={student} />}
        </>
      )}
    </AppShell>
  );
}

function Overview({
  s,
  student,
  openCourse,
  go,
}: {
  s: P06State;
  student: string;
  openCourse: (c: string, l?: string | null) => void;
  go: (t: Tab) => void;
}) {
  const l = learnerOf(s, student);
  const pct = learningPct(l);
  const done = COURSES.flatMap((c) => c.lessons).filter((x) => l.completed.includes(x.id)).length;
  const open = gapsOf(s, student).filter((g) => g.status !== "resolved");
  const ev = evidenceOf(s, student);
  const next = nextStep(s, student);
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Panel className="lg:col-span-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Your internship preparation
        </p>
        <h2 className="mt-1 text-2xl font-bold text-heading">
          Good to see you, {studentName(student).split(" ")[0]}.
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Small steps, real readiness. Learning progress counts the 13 lessons and the CV quiz.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <ProgressBar pct={pct} label="Learning progress" />
          <span className="text-sm font-semibold text-heading">{pct}%</span>
        </div>
        <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
          {[
            [BookOpen, `${done} / ${TOTAL_LESSONS}`, "Lessons completed"],
            [Target, String(open.length), "Open skill gaps"],
            [
              FileCheck2,
              String(ev.filter((e) => e.review_outcome === "demonstrated").length),
              "Skills demonstrated",
            ],
          ].map(([Icon, v, k]) => {
            const I = Icon as typeof BookOpen;
            return (
              <div key={k as string} className="rounded-xl border border-border p-3">
                <I aria-hidden="true" className="mx-auto mb-1 h-5 w-5 text-primary" />
                <dd className="text-xl font-bold text-heading">{v as string}</dd>
                <dt className="text-xs text-muted-foreground">{k as string}</dt>
              </div>
            );
          })}
        </dl>
      </Panel>
      <Panel>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Recommended next step · Rules-based
        </p>
        <h3 className="mt-1 text-lg font-bold text-heading">{next.text}</h3>
        {next.kind === "gap" && next.task && (
          <p className="mt-1 text-sm text-muted-foreground">{next.task.brief}</p>
        )}
        <div className="mt-4">
          {next.kind === "gap" && (
            <button type="button" className={primaryBtn} onClick={() => go("evidence")}>
              Open the practice task
            </button>
          )}
          {next.kind === "lesson" && (
            <button
              type="button"
              className={primaryBtn}
              onClick={() => openCourse(next.courseId!, next.lessonId)}
            >
              Open lesson
            </button>
          )}
          {next.kind === "quiz" && (
            <button type="button" className={primaryBtn} onClick={() => go("quiz")}>
              Take the quiz
            </button>
          )}
          {next.kind === "done" && (
            <button type="button" className={quietBtn} onClick={() => go("readiness")}>
              See readiness report
            </button>
          )}
        </div>
      </Panel>
      <Panel className="lg:col-span-3">
        <h2 className="mb-3 text-lg font-bold text-heading">Your learning paths</h2>
        <ul className="divide-y divide-border">
          {courseProgress(l).map((c) => (
            <li key={c.course_id} className="flex flex-wrap items-center gap-4 py-3">
              <div className="min-w-48 flex-1">
                <p className="font-semibold text-heading">{c.title}</p>
                <p className="text-xs text-muted-foreground">
                  {c.completed}/{c.total} lessons ·{" "}
                  {COURSES.find((x) => x.id === c.course_id)?.duration}
                </p>
              </div>
              <div className="w-40">
                <ProgressBar
                  pct={Math.round((c.completed / c.total) * 100)}
                  label={`${c.title} progress`}
                />
              </div>
              <button type="button" className={quietBtn} onClick={() => openCourse(c.course_id)}>
                Open
              </button>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function Courses({
  s,
  student,
  course,
  openCourse,
  show,
  goQuiz,
}: {
  s: P06State;
  student: string;
  course: { courseId: string; lessonId: string | null };
  openCourse: (c: string, l?: string | null) => void;
  show: (r: Result) => void;
  goQuiz: () => void;
}) {
  const l = learnerOf(s, student);
  const c = COURSES.find((x) => x.id === course.courseId) ?? COURSES[0]!;
  const lesson =
    c.lessons.find((x) => x.id === course.lessonId) ??
    c.lessons.find((x) => !l.completed.includes(x.id)) ??
    c.lessons[0]!;
  const idx = c.lessons.indexOf(lesson);
  const done = l.completed.includes(lesson.id);
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Courses">
        {COURSES.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === c.id}
            onClick={() => openCourse(x.id)}
            className={x.id === c.id ? primaryBtn : quietBtn}
          >
            {x.title}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
        <Panel className="p-3">
          <p className="px-2 pb-2 text-xs text-muted-foreground">{c.description}</p>
          <ol className="space-y-1">
            {c.lessons.map((x, i) => {
              const ok = l.completed.includes(x.id);
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    aria-current={x.id === lesson.id ? "step" : undefined}
                    onClick={() => openCourse(c.id, x.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${x.id === lesson.id ? "bg-accent text-accent-foreground" : "hover:bg-muted"}`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${ok ? "bg-status text-status-foreground" : "bg-muted text-muted-foreground"}`}
                    >
                      {ok ? "✓" : String(i + 1).padStart(2, "0")}
                    </span>
                    {x.title}
                  </button>
                </li>
              );
            })}
          </ol>
        </Panel>
        <Panel>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Lesson {idx + 1} of {c.lessons.length} · {done ? "Completed" : "In progress"}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-heading">{lesson.title}</h2>
          {lesson.content.map((p) => (
            <p key={p} className="mt-3 text-card-foreground">
              {p}
            </p>
          ))}
          <p className="mt-4 rounded-lg bg-muted p-3 text-sm">
            <b>Practice tip:</b> apply this lesson to an internship you are interested in, or to one
            of your own projects.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className={done ? quietBtn : primaryBtn}
              onClick={() => show(runP06((st) => toggleLesson(st, student, lesson.id, nowIso())))}
            >
              {done ? "Mark incomplete" : "Mark lesson complete"}
            </button>
            {idx < c.lessons.length - 1 ? (
              <button
                type="button"
                className={quietBtn}
                onClick={() => openCourse(c.id, c.lessons[idx + 1]!.id)}
              >
                Next lesson
              </button>
            ) : (
              <button type="button" className={quietBtn} onClick={goQuiz}>
                Open the CV quiz
              </button>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}

function Quiz({ s, student, show }: { s: P06State; student: string; show: (r: Result) => void }) {
  const [answers, setAnswers] = useState<(number | undefined)[]>(QUIZ.map(() => undefined));
  const last = learnerOf(s, student).quiz.at(-1);
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_18rem]">
      <Panel>
        <h2 className="mb-4 text-lg font-bold text-heading">CV writing · knowledge check</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            show(runP06((st) => submitQuiz(st, student, answers, nowIso())));
          }}
        >
          {QUIZ.map((q, i) => (
            <fieldset key={q.q} className="mb-4">
              <legend className="mb-2 font-semibold text-heading">
                {i + 1}. {q.q}
              </legend>
              {q.options.map((o, j) => (
                <label
                  key={o}
                  className="mb-1 flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
                >
                  <input
                    type="radio"
                    name={`q-${i}`}
                    checked={answers[i] === j}
                    onChange={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))}
                  />
                  {o}
                </label>
              ))}
            </fieldset>
          ))}
          <button type="submit" className={primaryBtn}>
            Submit
          </button>
        </form>
      </Panel>
      <Panel>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Your last result
        </p>
        {last ? (
          <p className="mt-2">
            <span className="text-3xl font-bold text-heading">
              {last.score}/{last.total}
            </span>
            <br />
            <span className="text-sm text-muted-foreground">
              Recorded {fmtDay(last.submitted_at)}. You can retry to improve it.
            </span>
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Not attempted yet.</p>
        )}
        <p className="mt-4 text-sm text-muted-foreground">
          Practice only: the score goes into your readiness report and is not a university grade.
        </p>
      </Panel>
    </div>
  );
}

function EvidenceTab({
  s,
  student,
  run,
  openCourse,
}: {
  s: P06State;
  student: string;
  run: (a: (s: P06State) => Result) => Result;
  openCourse: (c: string) => void;
}) {
  const gaps = gapsOf(s, student);
  const ev = evidenceOf(s, student);
  const firstOpen = gaps.find((g) => g.status !== "resolved");
  const [form, setForm] = useState({
    skillId: firstOpen?.skill_id ?? "",
    gapId: firstOpen?.gap_id ?? "",
    activity: "",
    note: "",
    link: "",
  });
  const [tried, setTried] = useState(false);
  const input = {
    studentId: student,
    skillId: form.skillId,
    gapId: form.gapId || null,
    activity: form.activity,
    note: form.note,
    link: form.link,
  };
  const errors = tried ? validateEvidence(s, input) : {};
  const pickGap = (gapId: string) => {
    const g = gaps.find((x) => x.gap_id === gapId);
    setForm((f) => ({ ...f, gapId, skillId: g?.skill_id ?? f.skillId }));
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel>
        <h2 className="mb-1 text-lg font-bold text-heading">Skill gaps from your matches</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Matching (P05) sends a skill an internship asks for and your profile cannot show yet. Do
          the practice task, then send your work.
        </p>
        {gaps.length === 0 ? (
          <p className="text-sm text-muted-foreground">No skill gaps for you right now.</p>
        ) : (
          <ul className="space-y-3">
            {gaps.map((g) => {
              const t = taskFor(g.skill_id);
              return (
                <li key={g.gap_id} className="rounded-xl border border-border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-heading">{skillLabel(g.skill_id)}</span>
                    <P06Status>{g.requirement}</P06Status>
                    <P06Status>{gapLabel(g.status)}</P06Status>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {g.gap_id} · for {g.opportunity_id}
                    {g.evidence_id ? ` · resolved by ${g.evidence_id}` : ""}
                  </p>
                  {g.status !== "resolved" && (
                    <>
                      <p className="mt-2 text-sm">
                        <b>{t.title}.</b> {t.brief}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        The reviewer checks: {t.checks.join("; ")}.
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          className={quietBtn}
                          onClick={() => pickGap(g.gap_id)}
                        >
                          Send work for this gap
                        </button>
                        {t.course_id && (
                          <button
                            type="button"
                            className={quietBtn}
                            onClick={() => openCourse(t.course_id!)}
                          >
                            Open the course
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel>
        <h2 className="mb-3 text-lg font-bold text-heading">Send evidence</h2>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            const r = run((st) => submitEvidence(st, input, nowIso()));
            if (r.ok) {
              setForm({ skillId: "", gapId: "", activity: "", note: "", link: "" });
              setTried(false);
            }
          }}
        >
          <Field id="p06-gap" label="For a skill gap (optional)" error={errors.gap}>
            <select
              id="p06-gap"
              className={inputCls}
              value={form.gapId}
              onChange={(e) => pickGap(e.target.value)}
              {...errProps("p06-gap", errors.gap)}
            >
              <option value="">No gap, my own practice</option>
              {gaps
                .filter((g) => g.status !== "resolved")
                .map((g) => (
                  <option key={g.gap_id} value={g.gap_id}>
                    {g.gap_id} · {skillLabel(g.skill_id)}
                  </option>
                ))}
            </select>
          </Field>
          <Field id="p06-skill" label="Skill" error={errors.skill}>
            <select
              id="p06-skill"
              className={inputCls}
              value={form.skillId}
              onChange={(e) => setForm((f) => ({ ...f, skillId: e.target.value }))}
              {...errProps("p06-skill", errors.skill)}
            >
              <option value="">Choose a skill</option>
              {Object.entries(SKILL_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label} ({id})
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="p06-activity"
            label="Activity"
            error={errors.activity}
            hint="What you did, for example “SQL practice set: freight delays”."
          >
            <input
              id="p06-activity"
              className={inputCls}
              value={form.activity}
              onChange={(e) => setForm((f) => ({ ...f, activity: e.target.value }))}
              {...errProps("p06-activity", errors.activity)}
            />
          </Field>
          <Field id="p06-note" label="Note for the reviewer (optional)">
            <textarea
              id="p06-note"
              rows={3}
              className={inputCls}
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            />
          </Field>
          <Field
            id="p06-link"
            label="Link to your work (optional)"
            error={errors.link}
            hint="A shared drive or GitHub link. Files are not uploaded in this demo."
          >
            <input
              id="p06-link"
              className={inputCls}
              placeholder="https://…"
              value={form.link}
              onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
              {...errProps("p06-link", errors.link)}
            />
          </Field>
          <button type="submit" className={primaryBtn}>
            Send for review
          </button>
        </form>
      </Panel>
      <Panel className="lg:col-span-2">
        <h2 className="mb-3 text-lg font-bold text-heading">My evidence</h2>
        {ev.length === 0 ? (
          <p className="text-sm text-muted-foreground">No evidence yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {ev.map((e) => (
              <li key={e.evidence_id} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-heading">{e.evidence_id}</span>
                  <span className="text-sm">{skillLabel(e.skill_id)}</span>
                  <P06Status>{outcomeLabel(e.review_outcome)}</P06Status>
                </div>
                <p className="text-sm text-muted-foreground">
                  {e.activity}
                  {e.reviewer
                    ? ` · ${e.reviewer}, ${fmtDay(e.reviewed_at)}`
                    : ` · sent ${fmtDay(e.submitted_at)}`}
                </p>
                {e.review_comment && (
                  <p className="mt-1 text-sm">
                    <b>Reviewer:</b> {e.review_comment}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Readiness({ s, student }: { s: P06State; student: string }) {
  const r = readinessSummary(s, student, nowIso());
  const status = (x: string) =>
    ({ not_started: "Not started", in_progress: "In progress", completed: "Completed" })[x] ?? x;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-heading">
              Readiness snapshot · {studentName(student)}
            </h2>
            <p className="text-sm text-muted-foreground">{r.note}</p>
          </div>
          <span className="text-3xl font-bold text-heading">{r.learning_progress_pct}%</span>
        </div>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-muted-foreground">
              <th className="py-1">Learning path</th>
              <th>Lessons</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {r.courses.map((c) => (
              <tr key={c.course_id} className="border-t border-border">
                <td className="py-2 font-medium">{c.title}</td>
                <td>
                  {c.completed} / {c.total}
                </td>
                <td>
                  <P06Status>{status(c.status)}</P06Status>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="mt-4 space-y-1 text-sm">
          <li>
            CV quiz:{" "}
            {r.cv_quiz.latest_score === null
              ? "not attempted"
              : `${r.cv_quiz.latest_score}/${r.cv_quiz.total} (${r.cv_quiz.attempts} attempt${r.cv_quiz.attempts > 1 ? "s" : ""})`}
          </li>
          <li>
            Skills demonstrated:{" "}
            {r.demonstrated_skills.length
              ? r.demonstrated_skills
                  .map((d) => `${skillLabel(d.skill_id)} (${d.evidence_id})`)
                  .join(", ")
              : "none yet"}
          </li>
          <li>Evidence waiting for review: {r.pending_evidence}</li>
          <li>
            Open skill gaps:{" "}
            {r.open_gaps.length
              ? r.open_gaps.map((g) => skillLabel(g.skill_id)).join(", ")
              : "none"}
          </li>
        </ul>
      </Panel>
      <Panel>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-heading">Hand-off to P07</h2>
          <button
            type="button"
            className={quietBtn}
            onClick={() => downloadJson(r, `p06-readiness-${student}.json`)}
          >
            <Download aria-hidden="true" className="h-4 w-4" /> Export JSON
          </button>
        </div>
        <p className="mb-2 text-sm text-muted-foreground">
          Contract <code>p06-readiness/1</code>. Co-op learning (P07) can read this summary; nothing
          is sent automatically.
        </p>
        <pre className="max-h-96 overflow-auto rounded-lg bg-muted p-3 text-xs">
          {JSON.stringify(r, null, 2)}
        </pre>
      </Panel>
    </div>
  );
}
