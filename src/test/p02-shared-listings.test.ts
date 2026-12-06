import { describe, expect, it } from "vitest";
import type { OpportunityRow } from "@/lib/db";
import { listingRead } from "@/lib/p02/shared-listings";

const row = (opportunity_id: string): OpportunityRow => ({
  opportunity_id,
  version: 1,
  employer_id: "EMP-999",
  employer: "Synthetic Co",
  title: "Sandbox intern",
  sector: null,
  role_family: null,
  city: "Dubai",
  work_arrangement: "on-site",
  start_date: null,
  end_date: null,
  description: null,
  tasks: [],
  submission_status: "approved",
  approved_version: 1,
  listing_status: "open",
  published_at: null,
  closed_on: null,
  mandatory: [],
  desirable: [],
});

describe("shared open listings", () => {
  it("falls back to the browser when the database is empty or down", () => {
    expect(listingRead(null).status).toBe("unavailable");
    expect(listingRead(null).note).toMatch(/this browser/);
    expect(listingRead([]).status).toBe("empty");
  });
  it("keeps the shared rows for a read-only list", () => {
    const read = listingRead([row("OP-999")]);
    expect(read.status).toBe("ready");
    expect(read.rows[0]!.opportunity_id).toBe("OP-999");
    expect(read.note).toMatch(/not added|still use the placements/i);
  });
});
