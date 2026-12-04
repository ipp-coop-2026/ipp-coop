/**
 * Runs a P06 rules action in the browser, then sends the matching writes to the shared database
 * through /api/p06/write when this host has P06's key. The browser copy is always kept, so the page
 * works the same with writes off.
 */
import { useCallback, useEffect, useState } from "react";
import {
  getP06,
  getWriteStatus,
  pendingWrites,
  runP06,
  saveP06,
  sendWrite,
  withSharedId,
  type P06State,
  type Result,
  type WriteScope,
} from "@/lib/p06";

export type WriteState = { enabled: boolean; scope: WriteScope } | null;

export function useSharedWrites(show: (r: { ok: boolean; msg: string }) => void) {
  const [status, setStatus] = useState<WriteState>(null);
  useEffect(() => {
    void getWriteStatus().then(setStatus);
  }, []);

  const run = useCallback(
    (action: (s: P06State) => Result): Result => {
      const before = getP06();
      const r = runP06(action);
      show(r);
      if (!r.ok || !status?.enabled) return r;
      const writes = pendingWrites(before, r.state, status.scope);
      if (!writes.length) return r;
      void (async () => {
        const notes: string[] = [];
        let ok = true;
        for (const w of writes) {
          const res = await sendWrite(w);
          notes.push(res.message);
          if (!res.ok) {
            ok = false;
            break;
          }
          if (w.action === "evidence" && res.evidence_id && res.evidence_id !== w.shared_id) {
            saveP06(withSharedId(getP06(), w.local_id, res.evidence_id));
          }
        }
        show({
          ok,
          msg: `${r.msg} ${ok ? "" : "Not saved to the shared database: "}${notes.join(" ")}`,
        });
      })();
      return r;
    },
    [show, status],
  );

  return { status, run };
}

export function writeLine(s: WriteState): string {
  if (!s) return "Checking whether this site can write to the class database…";
  if (!s.enabled)
    return "Writes are off on this site (no P06 key), so changes stay in this browser.";
  return s.scope === "sandbox"
    ? "Writes are on for the sandbox student COOP-Z001 only; other students stay in this browser."
    : "Writes are on for every student except the protected demo thread COOP-B001 to B006.";
}
