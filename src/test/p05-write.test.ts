/**
 * P05 writes: answering a student's question in the shared database (recommendation_challenges).
 * The key comes from the host's environment; here it is injected the same way P03's tests do.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { answer, COORDINATOR, crossSite, validateReply, writeStatus, WriteRefused } from "@/lib/p05/shared-write";
import { canSend, getWriteStatus, postReply } from "@/lib/p05/write-client";

const g = globalThis as { __IPP_ENV?: Record<string, string> };
afterEach(() => {
  delete g.__IPP_ENV;
});

function fakeDb(rows: unknown[], patched: unknown[] = []) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const body = init?.method === "PATCH" ? patched : rows;
    return { ok: true, status: 200, text: async () => JSON.stringify(body) } as Response;
  });
  return { fn: fn as unknown as typeof fetch, calls };
}

const refused = async (p: Promise<unknown>, status: number) => {
  const e = await p.then(() => null, (x: unknown) => x);
  expect(e).toBeInstanceOf(WriteRefused);
  expect((e as WriteRefused).status).toBe(status);
};

describe("P05 writes: switch and scope", () => {
  it("is off without the team key, sandbox by default, all only when asked", () => {
    expect(writeStatus()).toEqual({ enabled: false, scope: "off", sandbox: "COOP-Z001" });
    g.__IPP_ENV = { P05_TEAM_KEY: "k" };
    expect(writeStatus().scope).toBe("sandbox");
    g.__IPP_ENV = { P05_TEAM_KEY: "k", P05_WRITE_SCOPE: "all" };
    expect(writeStatus().scope).toBe("all");
  });

  it("refuses requests from another site", () => {
    const req = (origin?: string) => new Request("https://ipp.example/api/p05/challenge", { method: "POST", headers: origin ? { origin } : {} });
    expect(crossSite(req("https://evil.example"))).toBe(true);
    expect(crossSite(req("https://ipp.example"))).toBe(false);
    expect(crossSite(req())).toBe(false);
  });
});

describe("P05 writes: checking a reply", () => {
  it("cleans a valid reply", () => {
    expect(validateReply({ challenge_id: "CH-Z001", resolution: "  SQL is self-declared,\n so it needs review.  " }, "sandbox"))
      .toEqual({ challenge_id: "CH-Z001", resolution: "SQL is self-declared, so it needs review." });
  });

  it("refuses when writes are off, the ID is unknown, or the reply is empty or too long", () => {
    const err = (body: unknown, scope: "off" | "sandbox" = "sandbox") => {
      try { validateReply(body, scope); return null; } catch (e) { return e as WriteRefused; }
    };
    expect(err({ challenge_id: "CH-001", resolution: "fine reply" }, "off")?.status).toBe(503);
    expect(err({ challenge_id: "x; drop", resolution: "fine reply" })?.message).toMatch(/Unknown question/);
    expect(err({ challenge_id: "CH-001", resolution: " ok " })?.message).toMatch(/Write a reply/);
    expect(err({ challenge_id: "CH-001", resolution: "x".repeat(1001) })?.status).toBe(413);
  });
});

describe("P05 writes: answering", () => {
  it("answers an open sandbox question with the team key and only if still open", async () => {
    g.__IPP_ENV = { P05_TEAM_KEY: "team-key" };
    const saved = { challenge_id: "CH-Z001", status: "reviewed" };
    const { fn, calls } = fakeDb([{ challenge_id: "CH-Z001", raised_by: "COOP-Z001", status: "open" }], [saved]);
    const row = await answer({ challenge_id: "CH-Z001", resolution: "Get SQL reviewed by P06." }, "sandbox", fn, () => "2026-12-04T10:00:00Z");
    expect(row).toEqual(saved);
    const patch = calls[1]!;
    expect(patch.url).toContain("challenge_id=eq.CH-Z001&status=eq.open");
    expect(patch.init.method).toBe("PATCH");
    expect((patch.init.headers as Record<string, string>)["x-team-key"]).toBe("team-key");
    expect(JSON.parse(String(patch.init.body))).toEqual({ status: "reviewed", resolution: "Get SQL reviewed by P06.", resolved_by: COORDINATOR, resolved_at: "2026-12-04T10:00:00Z" });
  });

  it("refuses a real student's question in sandbox scope, an unknown one, and one already answered", async () => {
    await refused(answer({ challenge_id: "CH-001", resolution: "reply" }, "sandbox", fakeDb([{ challenge_id: "CH-001", raised_by: "COOP-B007", status: "open" }]).fn), 403);
    await refused(answer({ challenge_id: "CH-404", resolution: "reply" }, "all", fakeDb([]).fn), 404);
    await refused(answer({ challenge_id: "CH-002", resolution: "reply" }, "all", fakeDb([{ challenge_id: "CH-002", raised_by: "COOP-B009", status: "reviewed" }]).fn), 409);
  });

  it("refuses when someone else answered between the read and the write", async () => {
    await refused(answer({ challenge_id: "CH-003", resolution: "reply" }, "all", fakeDb([{ challenge_id: "CH-003", raised_by: "COOP-B014", status: "open" }], []).fn), 409);
  });
});

describe("P05 writes: browser side", () => {
  const res = (status: number, body: unknown) => ({ ok: status < 300, status, json: async () => body }) as Response;

  it("treats any failure to read the switch as off", async () => {
    expect((await getWriteStatus((async () => { throw new Error("offline"); }) as unknown as typeof fetch)).enabled).toBe(false);
    expect((await getWriteStatus((async () => res(500, {})) as unknown as typeof fetch)).enabled).toBe(false);
    expect(await getWriteStatus((async () => res(200, { enabled: true, scope: "sandbox", sandbox: "COOP-Z001" })) as unknown as typeof fetch))
      .toEqual({ enabled: true, scope: "sandbox", sandbox: "COOP-Z001" });
  });

  it("only offers sending for questions in scope", () => {
    const sandbox = { enabled: true, scope: "sandbox" as const, sandbox: "COOP-Z001" };
    expect(canSend(sandbox, "COOP-Z001")).toBe(true);
    expect(canSend(sandbox, "COOP-B007")).toBe(false);
    expect(canSend({ ...sandbox, scope: "all" }, "COOP-B007")).toBe(true);
    expect(canSend(undefined, "COOP-Z001")).toBe(false);
  });

  it("passes the server's reason on when a reply is refused", async () => {
    const f = (async () => res(409, { error: "This question has already been answered." })) as unknown as typeof fetch;
    await expect(postReply("CH-002", "reply", f)).rejects.toThrow("already been answered");
  });
});
