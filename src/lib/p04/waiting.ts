/** Applications that are not a confirmed placement yet. They are listed, not turned into internships. */

export interface WaitingApplication {
  id: string;
  studentId: string;
  listingId: string;
  status: string;
}

export function waitingApplications(
  apps: WaitingApplication[],
  placedApplicationIds: string[],
): WaitingApplication[] {
  const placed = new Set(placedApplicationIds);
  return apps.filter((a) => a.status !== "Approved" && !placed.has(a.id));
}
