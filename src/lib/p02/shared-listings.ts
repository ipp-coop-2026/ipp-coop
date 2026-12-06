/**
 * How Opportunities reads open listings from the shared database.
 * Browser listings stay the ones students search and apply to.
 */
import type { OpportunityRow } from "@/lib/db";

export const LISTING_PREVIEW = 12;

export interface ListingRead {
  status: "ready" | "empty" | "unavailable";
  rows: OpportunityRow[];
  note: string;
}

export function listingRead(rows: OpportunityRow[] | null): ListingRead {
  if (!rows) {
    return {
      status: "unavailable",
      rows: [],
      note: "Shared listings are unavailable. The placements on this page are the ones saved in this browser.",
    };
  }
  if (!rows.length) {
    return {
      status: "empty",
      rows: [],
      note: "The shared database has no open listings. The placements on this page are the ones saved in this browser.",
    };
  }
  return {
    status: "ready",
    rows,
    note: `${rows.length} open ${rows.length === 1 ? "listing is" : "listings are"} in the shared database. Search and apply still use the placements in this browser.`,
  };
}
