// P05 writes to the shared database. Server only: used by src/routes/api/p05.challenge.ts.
//
// Environment (set on the host, never in git):
//   P05_TEAM_KEY     P05's write key (Team 5 hosts the database). Without it, writes are off.
//   P05_WRITE_SCOPE  "sandbox" (default): only questions raised by the practice student COOP-Z001.
//                    "all": any open question.
//
// P05 owns recommendation_challenges. Answering a question sets its status, resolution, resolved_by
// and resolved_at. The stored result the question is about is never changed.
import { dbConfig, type ChallengeRow } from "@/lib/db";
import { REPLY_MAX } from "./drafts";

export const COORDINATOR = "Sara Al-Marzouqi (coordinator, synthetic)";
export const SANDBOX_STUDENT = "COOP-Z001";
export const REPLY_MIN = 5;

export type Scope = "off" | "sandbox" | "all";

export interface WriteStatus {
  enabled: boolean;
  scope: Scope;
  sandbox: string;
}

export interface ReplyAction {
  challenge_id: string;
  resolution: string;
}

const env = (k: string): string | undefined => {
  const injected = (globalThis as { __IPP_ENV?: Record<string, string> }).__IPP_ENV?.[k];
  if (injected) return injected;
  try {
    return typeof process !== "undefined" ? process.env?.[k]?.trim() || undefined : undefined;
  } catch {
    return undefined;
  }
};

export function writeStatus(): WriteStatus {
  const key = env("P05_TEAM_KEY");
  const scope: Scope = !key ? "off" : env("P05_WRITE_SCOPE") === "all" ? "all" : "sandbox";
  return { enabled: Boolean(key), scope, sandbox: SANDBOX_STUDENT };
}

export class WriteRefused extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

/** A request from another site is refused, so a page elsewhere cannot answer questions in our name. */
export function crossSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== new URL(request.url).host;
  } catch {
    return true;
  }
}

/** Checks a request body. Pure, so it is unit tested. Throws WriteRefused with a message the page shows. */
export function validateReply(body: unknown, scope: Scope): ReplyAction {
  if (scope === "off")
    throw new WriteRefused("Shared-database writes are switched off on this site.", 503);
  const b = (body ?? {}) as { challenge_id?: unknown; resolution?: unknown };
  const id = String(b.challenge_id ?? "").trim();
  if (!/^CH-[0-9A-Z]{3,}$/.test(id)) throw new WriteRefused("Unknown question ID.");
  const resolution = String(b.resolution ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (resolution.length < REPLY_MIN)
    throw new WriteRefused("Write a reply the student can act on.");
  if (resolution.length > REPLY_MAX)
    throw new WriteRefused(`Keep the reply under ${REPLY_MAX} characters.`, 413);
  return { challenge_id: id, resolution };
}

type Fetch = typeof fetch;

async function call(path: string, init: RequestInit, f: Fetch): Promise<unknown> {
  const { url, key } = dbConfig();
  const r = await f(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      "x-team-key": env("P05_TEAM_KEY") ?? "",
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  const text = await r.text();
  const body: unknown = text ? JSON.parse(text) : null;
  if (!r.ok) {
    const msg =
      body && typeof body === "object" && "message" in body
        ? String((body as { message: unknown }).message)
        : `HTTP ${r.status}`;
    throw new WriteRefused(`Shared database: ${msg}`, r.status === 401 ? 403 : 502);
  }
  return body;
}

/**
 * Answers one open question. Re-reads it first, so a question outside this site's scope, or one that was
 * already answered, is refused. The update itself only matches an open question, so two coordinators
 * answering at once cannot overwrite each other.
 */
export async function answer(
  a: ReplyAction,
  scope: Scope,
  f: Fetch = fetch,
  now: () => string = () => new Date().toISOString(),
): Promise<ChallengeRow> {
  const id = encodeURIComponent(a.challenge_id);
  const rows = (await call(
    `recommendation_challenges?select=challenge_id,raised_by,status&challenge_id=eq.${id}`,
    { method: "GET" },
    f,
  )) as Pick<ChallengeRow, "challenge_id" | "raised_by" | "status">[];
  const row = rows[0];
  if (!row) throw new WriteRefused("No such question.", 404);
  if (scope === "sandbox" && row.raised_by !== SANDBOX_STUDENT)
    throw new WriteRefused(
      `This site only answers the practice questions of ${SANDBOX_STUDENT}.`,
      403,
    );
  if (row.status !== "open")
    throw new WriteRefused("This question has already been answered.", 409);
  const patched = (await call(
    `recommendation_challenges?challenge_id=eq.${id}&status=eq.open`,
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        status: "reviewed",
        resolution: a.resolution,
        resolved_by: COORDINATOR,
        resolved_at: now(),
      }),
    },
    f,
  )) as ChallengeRow[];
  const done = patched[0];
  if (!done) throw new WriteRefused("This question was answered a moment ago.", 409);
  return done;
}

/** Asks the database which team this host's key writes as (rpc/whoami). Writes nothing. */
export async function whoami(f: Fetch = fetch): Promise<string | null> {
  return (await call("rpc/whoami", { method: "POST", body: "{}" }, f)) as string | null;
}
