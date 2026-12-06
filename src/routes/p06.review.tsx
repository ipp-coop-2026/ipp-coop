import { createFileRoute } from "@tanstack/react-router";
import { Database, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useSharedWrites, writeLine, type WriteState } from "@/components/p06/useSharedWrites";
import {
  Field,
  FlashBar,
  Loading,
  P06Header,
  P06Status,
  Panel,
  Tabs,
  fmtDay,
  gapLabel,
  inputCls,
  outcomeLabel,
  primaryBtn,
  quietBtn,
  type Flash,
} from "@/components/p06/ui";
import {
  COMMENT_MIN,
  STUDENTS,
  acknowledgeGap,
  forP01,
  gapQueue,
  getP06,
  mergeShared,
  readShared,
  readinessSummary,
  reviewEvidence,
  reviewQueue,
  saveP06,
  skillLabel,
  studentName,
  taskFor,
  toGapRow,
  useP06,
  type Evidence,
  type EvidenceOutcome,
  type GapStatus,
  type P06State,
  type Result,
} from "@/lib/p06";

export const Route = createFileRoute("/p06/review")({
  head: () => ({ meta: [{ title: "P06 reviewer · Skills training · IPP" }] }),
  component: ReviewPage,
});

type Tab = "gaps" | "evidence" | "handoffs" | "history";
type Source =
  | { state: "loading" }
  | { state: "ok"; gaps: number; added: number }
  | { state: "offline"; msg: string };
const nowIso = () => new Date().toISOString();

function ReviewPage() {
  const s = useP06();
  const [tab, setTab] = useState<Tab>("gaps");
  const [reviewer, setReviewer] = useState("");
  const [flash, setFlash] = useState<Flash>(null);
  const [source, setSource] = useState<Source>({ state: "loading" });
  const show = useCallback(
    (r: { ok: boolean; msg: string }) => setFlash({ ok: r.ok, msg: r.msg }),
    [],
  );
  const { status: writes, run } = useSharedWrites(show);

  const load = useCallback(async () => {
    setSource({ state: "loading" });
    try {
      const rows = await readShared({ timeoutMs: 8000 });
      const { state, added } = mergeShared(getP06(), rows.gaps, rows.evidence);
      if (state !== getP06()) saveP06(state);
      setSource({ state: "ok", gaps: rows.gaps.length, added });
    } catch (e) {
      setSource({ state: "offline", msg: e instanceof Error ? e.message : "Network error" });
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const pending = s ? reviewQueue(s).length : 0;
  const newGaps = s ? gapQueue(s, "demo").filter((g) => g.status === "sent").length : 0;

  return (
    <AppShell wide>
      <P06Header
        title="Skill gaps and evidence review"
        subtitle="Pick up the skill gaps matching (P05) sends, give each student a practice task, and record whether their work demonstrates the skill. You decide; nothing here is automatic."
      />
      <Panel className="mb-4 flex flex-wrap items-end justify-between gap-4 p-4">
        <Field
          id="p06-reviewer"
          label="Your name (P06 reviewer)"
          hint="Recorded with every decision."
        >
          <input
            id="p06-reviewer"
            className={`${inputCls} max-w-xs`}
            value={reviewer}
            onChange={(e) => setReviewer(e.target.value)}
            placeholder="e.g. P06 reviewer A"
          />
        </Field>
        <div className="flex items-center gap-2 text-sm">
          <Database aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
          <span role="status">
            {source.state === "loading" && "Reading the class database…"}
            {source.state === "ok" &&
              `Class database: ${source.gaps} skill gap${source.gaps === 1 ? "" : "s"} read, ${source.added} new record${source.added === 1 ? "" : "s"} added.`}
            {source.state === "offline" &&
              `Class database not reachable (${source.msg}). Showing this browser's demo records.`}
          </span>
          <button
            type="button"
            className={quietBtn}
            onClick={() => void load()}
            aria-label="Read the class database again"
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <WriteNote s={writes} />
      </Panel>
      {!s ? (
        <Loading />
      ) : (
        <>
          <Tabs<Tab>
            label="Reviewer sections"
            value={tab}
            onChange={(t) => {
              setTab(t);
              setFlash(null);
            }}
            tabs={[
              ["gaps", `Skill gaps (${newGaps} new)`],
              ["evidence", `Evidence to review (${pending})`],
              ["handoffs", "Hand-offs"],
              ["history", "History"],
            ]}
          />
          <FlashBar flash={flash} />
          {tab === "gaps" && <Gaps s={s} reviewer={reviewer} run={run} />}
          {tab === "evidence" && <EvidenceReview s={s} reviewer={reviewer} run={run} />}
          {tab === "handoffs" && <Handoffs s={s} />}
          {tab === "history" && <History s={s} />}
        </>
      )}
    </AppShell>
  );
}

function Gaps({
  s,
  reviewer,
  run,
}: {
  s: P06State;
  reviewer: string;
  run: (a: (s: P06State) => Result) => Result;
}) {
  const [filter, setFilter] = useState<GapStatus | "all">("all");
  const [scope, setScope] = useState<"demo" | "all">("demo");
  const total = s.gaps.length;
  const demo = gapQueue(s, "demo").length;
  const rows = gapQueue(s, scope).filter((g) => filter === "all" || g.status === filter);
  return (
    <Panel>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Which students">
        <button
          type="button"
          aria-pressed={scope === "demo"}
          className={scope === "demo" ? primaryBtn : quietBtn}
          onClick={() => setScope("demo")}
        >
          Demo students and sandbox ({demo})
        </button>
        <button
          type="button"
          aria-pressed={scope === "all"}
          className={scope === "all" ? primaryBtn : quietBtn}
          onClick={() => setScope("all")}
        >
          All class gaps ({total})
        </button>
      </div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {(["all", "sent", "acknowledged", "resolved"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            className={filter === f ? primaryBtn : quietBtn}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "All" : gapLabel(f)}
          </button>
        ))}
      </div>
      <p className="mb-3 text-sm text-muted-foreground">
        P05 writes a hand-off; only P06 moves its status: new → training started → resolved (when a
        reviewer records evidence as demonstrated).
      </p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No skill gaps here.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-muted-foreground">
                <th className="py-2">Gap</th>
                <th>Student</th>
                <th>Skill</th>
                <th>Requirement</th>
                <th>Status</th>
                <th>Practice task</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((g) => (
                <tr key={g.gap_id} className="border-t border-border align-top">
                  <td className="py-2 font-medium">
                    {g.gap_id}
                    <br />
                    <span className="text-xs text-muted-foreground">
                      {g.opportunity_id} · {g.origin === "shared" ? "class database" : "demo"}
                    </span>
                  </td>
                  <td>
                    {studentName(g.student_id)}
                    <br />
                    <span className="text-xs text-muted-foreground">{g.student_id}</span>
                  </td>
                  <td>{skillLabel(g.skill_id)}</td>
                  <td>
                    <P06Status>{g.requirement}</P06Status>
                  </td>
                  <td>
                    <P06Status>{gapLabel(g.status)}</P06Status>
                    {g.evidence_id && (
                      <span className="block text-xs text-muted-foreground">
                        by {g.evidence_id}
                      </span>
                    )}
                  </td>
                  <td className="max-w-xs text-xs">{taskFor(g.skill_id).title}</td>
                  <td>
                    {g.status === "sent" && (
                      <button
                        type="button"
                        className={primaryBtn}
                        onClick={() =>
                          run((st) => acknowledgeGap(st, g.gap_id, reviewer, nowIso()))
                        }
                      >
                        Start training
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function EvidenceReview({
  s,
  reviewer,
  run,
}: {
  s: P06State;
  reviewer: string;
  run: (a: (s: P06State) => Result) => Result;
}) {
  const queue = reviewQueue(s);
  const done = s.evidence.filter(
    (e) =>
      e.review_outcome !== "pending" &&
      e.origin === "demo" &&
      e.reviewer &&
      !e.reviewer.includes("synthetic"),
  );
  return (
    <div className="space-y-4">
      {queue.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">No evidence is waiting for review.</p>
        </Panel>
      ) : (
        queue.map((e) => <ReviewCard key={e.evidence_id} e={e} reviewer={reviewer} run={run} />)
      )}
      {done.length > 0 && (
        <Panel>
          <h2 className="mb-2 text-lg font-bold text-heading">Reviewed in this browser</h2>
          <ul className="divide-y divide-border text-sm">
            {done.map((e) => (
              <li key={e.evidence_id} className="py-2">
                <b>{e.evidence_id}</b> · {studentName(e.student_id)} · {skillLabel(e.skill_id)} ·{" "}
                <P06Status>{outcomeLabel(e.review_outcome)}</P06Status> · {e.reviewer},{" "}
                {fmtDay(e.reviewed_at)}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

function ReviewCard({
  e,
  reviewer,
  run,
}: {
  e: Evidence;
  reviewer: string;
  run: (a: (s: P06State) => Result) => Result;
}) {
  const [comment, setComment] = useState("");
  const t = taskFor(e.skill_id);
  const decide = (o: Exclude<EvidenceOutcome, "pending">) =>
    run((st) => reviewEvidence(st, e.evidence_id, o, reviewer, comment, nowIso()));
  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-bold text-heading">{e.evidence_id}</h2>
        <P06Status>{outcomeLabel(e.review_outcome)}</P06Status>
      </div>
      <p className="text-sm text-muted-foreground">
        {studentName(e.student_id)} ({e.student_id}) · {skillLabel(e.skill_id)} · sent{" "}
        {fmtDay(e.submitted_at)}
        {e.gap_id ? ` · for ${e.gap_id}` : ""}
      </p>
      <p className="mt-2">
        <b>Activity:</b> {e.activity}
      </p>
      {e.note && (
        <p className="text-sm">
          <b>Student's note:</b> {e.note}
        </p>
      )}
      {e.link && (
        <p className="text-sm">
          <b>Link:</b>{" "}
          <a
            className="text-primary underline"
            href={e.link}
            target="_blank"
            rel="noreferrer noopener"
          >
            {e.link}
          </a>
        </p>
      )}
      <div className="mt-3 rounded-lg bg-muted p-3 text-sm">
        <b>Check before "Demonstrated":</b>
        <ul className="ml-5 list-disc">
          {t.checks.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
      <Field
        id={`c-${e.evidence_id}`}
        label="Comment for the student"
        hint={`Needed for "Revision requested" and "Not demonstrated" (at least ${COMMENT_MIN} characters).`}
      >
        <textarea
          id={`c-${e.evidence_id}`}
          rows={2}
          className={inputCls}
          value={comment}
          onChange={(x) => setComment(x.target.value)}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primaryBtn} onClick={() => decide("demonstrated")}>
          Demonstrated
        </button>
        <button type="button" className={quietBtn} onClick={() => decide("revision_requested")}>
          Request revision
        </button>
        <button type="button" className={quietBtn} onClick={() => decide("not_demonstrated")}>
          Not demonstrated
        </button>
      </div>
    </Panel>
  );
}

function Handoffs({ s }: { s: P06State }) {
  const [student, setStudent] = useState("COOP-B001");
  const p01 = forP01(s);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel>
        <h2 className="text-lg font-bold text-heading">To P01: demonstrated evidence</h2>
        <p className="mb-2 text-sm text-muted-foreground">
          <code>skill_evidence</code> rows ({p01.length}). P01's coordinator accepts each one into a
          new reviewed profile version.
        </p>
        <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs">
          {JSON.stringify(p01, null, 2)}
        </pre>
      </Panel>
      <Panel>
        <h2 className="text-lg font-bold text-heading">To P05: gap status</h2>
        <p className="mb-2 text-sm text-muted-foreground">
          <code>skill_gap_events</code> rows as P06 would update them.
        </p>
        <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs">
          {JSON.stringify(s.gaps.map(toGapRow), null, 2)}
        </pre>
      </Panel>
      <Panel className="lg:col-span-2">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-heading">To P07: readiness summary</h2>
          <select
            aria-label="Student"
            className={`${inputCls} max-w-xs`}
            value={student}
            onChange={(e) => setStudent(e.target.value)}
          >
            {STUDENTS.map((x) => (
              <option key={x.student_id} value={x.student_id}>
                {x.name} ({x.student_id})
              </option>
            ))}
          </select>
        </div>
        <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs">
          {JSON.stringify(readinessSummary(s, student, nowIso()), null, 2)}
        </pre>
      </Panel>
    </div>
  );
}

function History({ s }: { s: P06State }) {
  if (!s.history.length)
    return (
      <Panel>
        <p className="text-sm text-muted-foreground">Nothing has happened in this browser yet.</p>
      </Panel>
    );
  return (
    <Panel>
      <ol className="space-y-2 text-sm">
        {s.history.map((h, i) => (
          <li key={i} className="border-l-2 border-border pl-3">
            <span className="font-medium text-heading">{h.action}</span> · {h.ref}
            <span className="text-muted-foreground">
              {" "}
              · {h.actor} · {new Date(h.at).toLocaleString("en-GB")}
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function WriteNote({ s }: { s: WriteState }) {
  return <p className="w-full text-xs text-muted-foreground">{writeLine(s)}</p>;
}
