import { describe, expect, it } from "vitest";
import { waitingApplications } from "@/lib/p04/waiting";

describe("applications that are not placements yet", () => {
  it("keeps submitted and shortlisted rows and skips approved ones", () => {
    const rows = waitingApplications(
      [
        { id: "app-14", studentId: "me", listingId: "sandbox", status: "Submitted" },
        { id: "app-02", studentId: "latifa", listingId: "ux-hikma", status: "Approved" },
        { id: "app-03", studentId: "hamad", listingId: "bi-intern-gulf", status: "Shortlisted" },
      ],
      ["app-02"],
    );
    expect(rows.map((r) => r.id)).toEqual(["app-14", "app-03"]);
  });
});
