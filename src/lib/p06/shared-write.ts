// P06 writes to the shared database. Server only: used by src/routes/api/p06.write.ts.
//
// Environment (set on the host, never in git):
//   P06_TEAM_KEY     P06's write key from Team 5. Without it, writes are off and P06 stays in the browser.
//   P06_WRITE_SCOPE  "sandbox" (default): only the sandbox student COOP-Z001 can be changed.
//                    "all": any student except the protected demo thread COOP-B001..COOP-B006.
//
// P06 owns skill_evidence (insert and update) and may update skill_gap_events.status only
// (SUPABASE_GUIDE.md, section 3). The database itself refuses writes to other teams' tables.
import { dbConfig } from "@/lib/db";
import { PROTECTED_STUDENTS, SANDBOX_STUDENT, studentInScope, type WriteScope } from "./contract";

export { PROTECTED_STUDENTS, SANDBOX_STUDENT, studentInScope, type WriteScope } from "./contract";

const env = (k: string): string | undefined => {
  // Cohesivity deploys put server secrets on globalThis.__IPP_ENV (deploy/cohesivity.mjs); other hosts use process.env.
  const injected = (globalThis as { __IPP_ENV?: Record<string, string> }).__IPP_ENV?.[k];
  if (injected) return injected;
  try {
    return typeof process !== "undefined" ? process.env?.[k]?.trim() || undefined : undefined;
  } catch {
    return undefined;
  }
};

export function writeStatus(): { enabled: boolean; scope: WriteScope } {
  const key = env("P06_TEAM_KEY");
  return {
    enabled: Boolean(key),
    scope: !key ? "off" : env("P06_WRITE_SCOPE") === "all" ? "all" : "sandbox",
  };
}

export class WriteRefused extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

const OUTCOMES = ["pending", "revision_requested", "demonstrated", "not_demonstrated"] as const;
type Outcome = (typeof OUTCOMES)[number];

export type P06WriteAction =
  | { action: "gap_status"; gap_id: string; status: "acknowledged" | "resolved" }
  | {
      action: "evidence";
      /** The database's ID when the record is already there; null to insert a new row. */
      shared_id: string | null;
      student_id: string;
      skill_id: string;
      gap_id: string | null;
      activity: string;
      review_outcome: Outcome;
      reviewer: string | null;
      reviewed_at: string | null;
    };

function checkStudent(id: string, scope: WriteScope) {
  if (!/^COOP-[A-Z]\d{3}$/.test(id)) throw new WriteRefused("Unknown student ID.");
  if (PROTECTED_STUDENTS.includes(id))
    throw new WriteRefused(
      `${id} is part of the protected demo thread. Use the sandbox student ${SANDBOX_STUDENT}.`,
      403,
    );
  if (!studentInScope(id, scope))
    throw new WriteRefused(
      `This site only writes for the sandbox student ${SANDBOX_STUDENT}.`,
      403,
    );
}

const clean = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** Checks a request body. Pure, so it is unit tested. Throws WriteRefused with a message the page shows. */
export function validate(body: unknown, scope: WriteScope): P06WriteAction {
  if (scope === "off")
    throw new WriteRefused("P06 writes to the shared database are switched off on this site.", 503);
  const b = (body ?? {}) as Partial<
    Record<
      | "action"
      | "gap_id"
      | "status"
      | "student_id"
      | "skill_id"
      | "shared_id"
      | "activity"
      | "review_outcome"
      | "reviewer"
      | "reviewed_at",
      unknown
    >
  >;
  if (b.action === "gap_status") {
    const gap_id = String(b.gap_id ?? "");
    if (!/^GAP-[A-Z0-9]{4,8}$/.test(gap_id)) throw new WriteRefused("Unknown gap ID.");
    if (b.status !== "acknowledged" && b.status !== "resolved")
      throw new WriteRefused("P06 can only set a gap to acknowledged or resolved.");
    return { action: "gap_status", gap_id, status: b.status };
  }
  if (b.action === "evidence") {
    const student_id = String(b.student_id ?? "");
    checkStudent(student_id, scope);
    const skill_id = String(b.skill_id ?? "");
    if (!/^SK-[A-Z]+-\d{2}$/.test(skill_id)) throw new WriteRefused("Unknown skill ID.");
    const shared_id = b.shared_id ? String(b.shared_id) : null;
    if (shared_id && !/^E-[A-Z]+-\d{2,4}$/.test(shared_id))
      throw new WriteRefused("Unknown evidence ID.");
    const gap_id = b.gap_id ? String(b.gap_id) : null;
    if (gap_id && !/^GAP-[A-Z0-9]{4,8}$/.test(gap_id)) throw new WriteRefused("Unknown gap ID.");
    const activity = clean(b.activity, 300);
    if (activity.length < 8) throw new WriteRefused("Name the activity in at least 8 characters.");
    const review_outcome = String(b.review_outcome ?? "") as Outcome;
    if (!OUTCOMES.includes(review_outcome)) throw new WriteRefused("Unknown review outcome.");
    const reviewer = clean(b.reviewer, 120) || null;
    const reviewed_at = b.reviewed_at ? String(b.reviewed_at).slice(0, 10) : null;
    if (review_outcome !== "pending") {
      if (!reviewer) throw new WriteRefused("A reviewed record needs the reviewer's name.");
      if (!reviewed_at || !/^\d{4}-\d{2}-\d{2}$/.test(reviewed_at))
        throw new WriteRefused("A reviewed record needs a review date.");
    }
    return {
      action: "evidence",
      shared_id,
      student_id,
      skill_id,
      gap_id,
      activity,
      review_outcome,
      reviewer,
      reviewed_at,
    };
  }
  throw new WriteRefused("Unknown action.");
}

/**
 * Next evidence ID for a skill code in the shared format. Sandbox writes use 9001 and up (as in the
 * guide's E-SQL-9001); other writes continue the class numbering below 9000. Pure.
 */
export function nextSharedEvidenceId(ids: string[], skillId: string, sandbox: boolean): string {
  const code = /^SK-([A-Z]+)-\d+$/.exec(skillId)?.[1] ?? "GEN";
  const nums = ids
    .map((id) => Number(new RegExp(`^E-${code}-(\\d+)$`).exec(id)?.[1] ?? NaN))
    .filter((n) => Number.isFinite(n));
  const max = nums
    .filter((n) => (sandbox ? n >= 9000 : n < 9000))
    .reduce((m, n) => Math.max(m, n), sandbox ? 9000 : 0);
  return `E-${code}-${String(max + 1).padStart(2, "0")}`;
}

const ORDER = { sent: 0, acknowledged: 1, resolved: 2 } as const;

type Fetch = typeof fetch;

// The class database's public URL and publishable key (also in src/lib/db/client.ts). Used when
// dbConfig() cannot read import.meta.env, as in the dev server's module runner.
const PUBLIC_DB = {
  url: "https://zbcgneyhwuswyxeaufjh.supabase.co",
  key: "sb_publishable_YFs2qxwH6YU7-F-_8_ppoQ_-hW861yy",
};

function db(): { url: string; key: string } {
  try {
    return dbConfig();
  } catch {
    return {
      url: (env("VITE_SHARED_DB_URL") ?? PUBLIC_DB.url).replace(/\/+$/, ""),
      key: env("VITE_SHARED_DB_KEY") ?? PUBLIC_DB.key,
    };
  }
}

async function call(path: string, init: RequestInit, f: Fetch): Promise<unknown> {
  const { url, key } = db();
  const r = await f(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      "x-team-key": env("P06_TEAM_KEY") ?? "",
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  const text = await r.text();
  let body: unknown = null;
  try {
    body = text ? (JSON.parse(text) as unknown) : null;
  } catch {
    body = text;
  }
  if (!r.ok) {
    const msg =
      body && typeof body === "object" && "message" in body
        ? String((body as { message: unknown }).message)
        : `HTTP ${r.status}`;
    throw new WriteRefused(`Shared database: ${msg}`, r.status === 401 ? 403 : 502);
  }
  return body;
}

/** Which team the configured key writes as ("P06"), or null when the key is wrong. */
export async function whoami(f: Fetch = fetch): Promise<string | null> {
  return (await call("rpc/whoami", { method: "POST", body: "{}" }, f)) as string | null;
}

/** Applies one validated action. Re-reads the current row first so a stale page cannot move a gap backwards. */
export async function apply(
  a: P06WriteAction,
  scope: WriteScope,
  f: Fetch = fetch,
): Promise<{ message: string; evidence_id?: string }> {
  if (a.action === "gap_status") {
    const gap = (
      (await call(
        `skill_gap_events?select=gap_id,student_id,status&gap_id=eq.${a.gap_id}`,
        { method: "GET" },
        f,
      )) as {
        gap_id: string;
        student_id: string;
        status: keyof typeof ORDER;
      }[]
    )[0];
    if (!gap) throw new WriteRefused(`${a.gap_id} was not found in the shared database.`, 404);
    checkStudent(gap.student_id, scope);
    if (ORDER[gap.status] >= ORDER[a.status])
      return { message: `${a.gap_id} is already ${gap.status} in the shared database.` };
    const rows = (await call(
      `skill_gap_events?gap_id=eq.${a.gap_id}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ status: a.status }),
      },
      f,
    )) as unknown[];
    if (!rows?.length)
      throw new WriteRefused(
        `The shared database did not change ${a.gap_id}. Check that the key is P06's.`,
        403,
      );
    return { message: `${a.gap_id} is now ${a.status} in the shared database.` };
  }

  const fields = {
    review_outcome: a.review_outcome,
    reviewer: a.reviewer,
    reviewed_at: a.reviewed_at,
  };
  if (a.shared_id) {
    const row = (
      (await call(
        `skill_evidence?select=evidence_id,student_id,skill_id&evidence_id=eq.${a.shared_id}`,
        { method: "GET" },
        f,
      )) as {
        student_id: string;
        skill_id: string;
      }[]
    )[0];
    if (!row) throw new WriteRefused(`${a.shared_id} was not found in the shared database.`, 404);
    if (row.student_id !== a.student_id || row.skill_id !== a.skill_id)
      throw new WriteRefused(`${a.shared_id} belongs to another student or skill.`, 409);
    const rows = (await call(
      `skill_evidence?evidence_id=eq.${a.shared_id}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(fields),
      },
      f,
    )) as unknown[];
    if (!rows?.length)
      throw new WriteRefused(
        `The shared database did not change ${a.shared_id}. Check that the key is P06's.`,
        403,
      );
    return { message: `${a.shared_id} updated in the shared database.`, evidence_id: a.shared_id };
  }

  const code = /^SK-([A-Z]+)-\d+$/.exec(a.skill_id)?.[1] ?? "GEN";
  const [existing, modules] = (await Promise.all([
    call(`skill_evidence?select=evidence_id&evidence_id=like.E-${code}-*`, { method: "GET" }, f),
    call(
      `learning_modules?select=module_id&skill_id=eq.${a.skill_id}&limit=1`,
      { method: "GET" },
      f,
    ),
  ])) as [{ evidence_id: string }[], { module_id: string }[]];
  const ids = existing.map((r) => r.evidence_id);
  let evidence_id = nextSharedEvidenceId(ids, a.skill_id, a.student_id === SANDBOX_STUDENT);
  const row = {
    student_id: a.student_id,
    skill_id: a.skill_id,
    module_id: modules[0]?.module_id ?? null,
    gap_id: a.gap_id,
    activity: a.activity,
    ...fields,
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await call(
        "skill_evidence",
        {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ evidence_id, ...row }),
        },
        f,
      );
      return { message: `${evidence_id} saved in the shared database.`, evidence_id };
    } catch (e) {
      // Someone took the ID between the read and the insert: try the next one once.
      if (
        attempt === 0 &&
        e instanceof WriteRefused &&
        /duplicate|conflict|already exists/i.test(e.message)
      ) {
        evidence_id = nextSharedEvidenceId(
          [...ids, evidence_id],
          a.skill_id,
          a.student_id === SANDBOX_STUDENT,
        );
        continue;
      }
      throw e;
    }
  }
  throw new WriteRefused("Could not find a free evidence ID. Try again.", 409);
}
