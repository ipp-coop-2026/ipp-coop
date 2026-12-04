/**
 * Browser side of P05's writes. The key stays on the server: these call /api/p05/challenge on the same site.
 */
import type { ChallengeRow } from "@/lib/db";
import type { WriteStatus } from "./shared-write";

const PATH = "/api/p05/challenge";
const OFF: WriteStatus = { enabled: false, scope: "off", sandbox: "COOP-Z001" };

/** Whether this site can save replies, and for which questions. Any failure counts as "off". */
export async function getWriteStatus(f: typeof fetch = fetch): Promise<WriteStatus> {
  try {
    const r = await f(PATH, { headers: { Accept: "application/json" } });
    if (!r.ok) return OFF;
    const s = (await r.json()) as Partial<WriteStatus>;
    return s.scope === "sandbox" || s.scope === "all"
      ? { enabled: Boolean(s.enabled), scope: s.scope, sandbox: String(s.sandbox ?? OFF.sandbox) }
      : OFF;
  } catch {
    return OFF;
  }
}

/** True when this site may save a reply to a question raised by this student. */
export function canSend(status: WriteStatus | undefined, raisedBy: string): boolean {
  if (!status?.enabled) return false;
  return status.scope === "all" || (status.scope === "sandbox" && raisedBy === status.sandbox);
}

/** Saves a reply. Throws an Error with the server's message when it is refused. */
export async function postReply(challengeId: string, resolution: string, f: typeof fetch = fetch): Promise<ChallengeRow> {
  const r = await f(PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ challenge_id: challengeId, resolution }),
  });
  const body = (await r.json().catch(() => ({}))) as { error?: string } & Partial<ChallengeRow>;
  if (!r.ok) throw new Error(body.error ?? `The reply could not be saved (HTTP ${r.status}).`);
  return body as ChallengeRow;
}
