import { describe, expect, it } from "vitest";
import { SKILLS } from "@/lib/p02/data";
import { skillIdFor, skillIdLine, skillIdsFor } from "@/lib/p02/skill-ids";
import { EMPTY_PROFILE, postListing, saveProfile, seed } from "@/lib/p02/store";

describe("Launchpad skill IDs", () => {
  it("maps the standard names onto shared IDs and leaves Linux unmapped", () => {
    expect(skillIdFor("Python")).toBe("SK-PY-01");
    expect(skillIdFor("Excel")).toBe("SK-XLS-01");
    expect(skillIdFor("Power BI")).toBe("SK-PBI-01");
    expect(skillIdFor("OpenCV")).toBe("SK-CV-01");
    expect(skillIdFor("Computer Vision")).toBe("SK-CV-01");
    expect(skillIdFor("Linux")).toBeNull();
    expect(skillIdsFor(["Python", "OpenCV", "Computer Vision"])).toEqual(["SK-PY-01", "SK-CV-01"]);
    expect(skillIdLine(["Linux", "Git"])).toBe("Linux (no shared ID yet), Git (SK-GIT-01)");
  });

  it("covers every standard skill except Linux", () => {
    const missing = SKILLS.filter((name) => name !== "Linux" && !skillIdFor(name));
    expect(missing).toEqual([]);
  });

  it("stores the IDs on a posted listing without changing the names", () => {
    const s = postListing(
      saveProfile(seed(), { ...EMPTY_PROFILE, name: "Ada", email: "ada@university.example" }),
      {
        title: "Data Intern",
        city: "Dubai",
        type: "Internship",
        mode: "On-site",
        duration: "12 weeks",
        minYear: 2,
        deadline: "2027-06-30",
        required: ["Python", "Linux"],
        preferred: ["Git"],
        summary: "A short synthetic summary for the skill-id test.",
        description: "Synthetic description long enough to pass the listing check easily.",
        requirements: ["Python skills"],
        skillIds: { required: skillIdsFor(["Python", "Linux"]), preferred: skillIdsFor(["Git"]) },
      },
    );
    expect(s.listings[0]!.required).toEqual(["Python", "Linux"]);
    expect(s.listings[0]!.skillIds).toEqual({ required: ["SK-PY-01"], preferred: ["SK-GIT-01"] });
  });
});
