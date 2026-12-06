/**
 * How the faculty dashboard reads `placements` from the shared database.
 * The browser internships stay the demo. These rows are shown beside them, never instead of them.
 */
import type { PlacementRow } from "@/lib/db";

export const PLACEMENT_PREVIEW = 8;

export interface PlacementRead {
  status: "ready" | "empty" | "unavailable";
  rows: PlacementRow[];
  note: string;
}

export function placementRead(rows: PlacementRow[] | null): PlacementRead {
  if (!rows) {
    return {
      status: "unavailable",
      rows: [],
      note: "The shared database could not be reached. Internships on this page stay the ones saved in this browser.",
    };
  }
  if (!rows.length) {
    return {
      status: "empty",
      rows: [],
      note: "The shared database has no placements. Internships on this page stay the ones saved in this browser.",
    };
  }
  return {
    status: "ready",
    rows,
    note: `${rows.length} ${rows.length === 1 ? "placement is" : "placements are"} confirmed in the shared database. The internship table above is still this browser's demo, so reports and grades stay as rehearsed if the database is paused.`,
  };
}
