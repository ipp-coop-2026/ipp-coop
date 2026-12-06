import { createFileRoute } from "@tanstack/react-router";
import {
  answer,
  crossSite,
  validateReply,
  whoami,
  writeStatus,
  WriteRefused,
} from "@/lib/p05/shared-write";

// P05 answers students' questions in the shared database (recommendation_challenges).
//   GET  /api/p05/challenge   { enabled, scope, sandbox }   whether this host can write, and where
//   GET  ...?check=1   also asks the database which team the key writes as (writes nothing)
//   POST /api/p05/challenge   { challenge_id, resolution }
// Off unless P05_TEAM_KEY is set on the host; only the practice student COOP-Z001 unless P05_WRITE_SCOPE=all.

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export const Route = createFileRoute("/api/p05/challenge")({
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
          const { scope } = writeStatus();
          const reply = validateReply(JSON.parse(text || "{}"), scope);
          return json(await answer(reply, scope));
        } catch (e) {
          if (e instanceof WriteRefused) return json({ error: e.message }, e.status);
          if (e instanceof SyntaxError) return json({ error: "Send a JSON body." }, 400);
          return json(
            { error: e instanceof Error ? e.message : "The reply could not be saved." },
            500,
          );
        }
      },
    },
  },
});
