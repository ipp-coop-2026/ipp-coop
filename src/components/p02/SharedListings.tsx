import { useEffect, useState } from "react";
import { getOpenListings, type OpportunityRow } from "@/lib/db";
import { listingRead, LISTING_PREVIEW } from "@/lib/p02/shared-listings";

/** Open listings from the shared database. They are read-only and do not join the apply list. */
export function SharedListings() {
  const [rows, setRows] = useState<OpportunityRow[] | null>(null);
  const [phase, setPhase] = useState<"loading" | "done">("loading");

  useEffect(() => {
    let cancel = false;
    getOpenListings()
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
      <p className="mt-8 text-sm text-muted-foreground" role="status">
        Checking the shared database for open listings…
      </p>
    );
  }

  const read = listingRead(rows);
  const preview = read.rows.slice(0, LISTING_PREVIEW);

  return (
    <details className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-heading">
        Shared database
        {read.status === "ready" ? ` · ${read.rows.length} open listings` : ""}
      </summary>
      <p className="mt-2 text-sm text-muted-foreground">{read.note}</p>
      {preview.length > 0 && (
        <ul className="mt-3 divide-y divide-border text-sm">
          {preview.map((row) => (
            <li key={`${row.opportunity_id}@${row.version}`} className="py-2">
              <span className="font-medium">{row.title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {row.opportunity_id} · {row.employer}
                {row.city ? ` · ${row.city}` : ""}
                {row.work_arrangement ? ` · ${row.work_arrangement}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      {read.rows.length > preview.length && (
        <p className="mt-2 text-xs text-muted-foreground">
          Showing {preview.length} of {read.rows.length}. These are not added to Apply.
        </p>
      )}
    </details>
  );
}
