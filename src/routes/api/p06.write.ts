import { createFileRoute } from "@tanstack/react-router";
import { apply, validate, whoami, writeStatus, WriteRefused } from "@/lib/p06/shared-write";

// P06 writes to the shared database (skill_evidence, skill_gap_events.status).
//   GET  /api/p06/write   { enabled, scope }          whether this host can write, and for whom
//   GET  /api/p06/write?check=1                       also asks the database which team the key writes as
//   POST /api/p06/write   { action: "gap_status" | "evidence", ... }
// Off unless P06_TEAM_KEY is set on the host; sandbox only (COOP-Z001) unless P06_WRITE_SCOPE=all.

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

/** Refuses POSTs sent from another site (same check as the P03 routes). */
function crossSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== new URL(request.url).host;
  } catch {
    return true;
  }
}

export const Route = createFileRoute("/api/p06/write")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const status = writeStatus();
        if (!status.enabled || !new URL(request.url).searchParams.has("check")) return json(status);
        try {
          return json({ ...status, team: await whoami() });
        } catch (e) {
          return json({
            ...status,
            team: null,
            error: e instanceof Error ? e.message : "Check failed.",
          });
        }
      },
      POST: async ({ request }) => {
        if (crossSite(request)) return json({ error: "Cross-site requests are not allowed." }, 403);
        const text = await request.text();
        if (text.length > 4000) return json({ error: "Request too large." }, 413);
        try {
          const scope = writeStatus().scope;
          const action = validate(JSON.parse(text || "{}"), scope);
          return json(await apply(action, scope));
        } catch (e) {
          if (e instanceof WriteRefused) return json({ error: e.message }, e.status);
          if (e instanceof SyntaxError) return json({ error: "Send a JSON body." }, 400);
          return json({ error: e instanceof Error ? e.message : "The change failed." }, 500);
        }
      },
    },
  },
});
