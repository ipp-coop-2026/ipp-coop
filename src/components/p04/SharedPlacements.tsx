import { useEffect, useState } from "react";
import { getPlacements, type PlacementRow } from "@/lib/db";
import { placementRead, PLACEMENT_PREVIEW } from "@/lib/p04/shared-placements";
import { Panel } from "./ui";

/** Confirmed placements from the shared database. Browser internships are the fallback and are not replaced. */
export function SharedPlacements() {
  const [rows, setRows] = useState<PlacementRow[] | null>(null);
  const [phase, setPhase] = useState<"loading" | "done">("loading");

  useEffect(() => {
    let cancel = false;
    getPlacements()
      .then((next) => {
        if (!cancel) setRows(next);
      })
      .catch(() => {
        if (!cancel) setRows(null);
      })
      .finally(() => {
        if (!cancel) setPhase("done");
      });
    return () => {
      cancel = true;
    };
  }, []);

  if (phase === "loading") {
    return (
      <p className="mb-6 text-sm text-muted-foreground" role="status">
        Checking the shared database for placements…
      </p>
    );
  }

  const read = placementRead(rows);
  const preview = read.rows.slice(0, PLACEMENT_PREVIEW);

  return (
    <Panel className="mb-6">
      <h2 className="text-base font-bold">Placements in the shared database</h2>
      <p className="mt-1 text-sm text-muted-foreground">{read.note}</p>
      {preview.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Shared placements</caption>
            <thead className="text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Placement
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Student
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Opportunity
                </th>
                <th scope="col" className="py-2 font-semibold">
                  Confirmed by
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {preview.map((row) => (
                <tr key={row.placement_id}>
                  <td className="py-2 pr-3 font-mono text-xs">{row.placement_id}</td>
                  <td className="py-2 pr-3">{row.student_id}</td>
                  <td className="py-2 pr-3 font-mono text-xs">{row.opportunity_id}</td>
                  <td className="py-2">{row.confirmed_by}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {read.rows.length > preview.length && (
            <p className="mt-2 text-xs text-muted-foreground">
              Showing {preview.length} of {read.rows.length}.
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}
