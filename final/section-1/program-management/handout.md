# Program management: closing slides (Section 1)

**Presenter:** Iskhak Tazhibaev (Program Manager / Scrum-of-Scrums Coordinator).

**Run order:** Tuesday 8 December 2026, 08:30, LH2. Stoyan Ganchev (CPO) opens. P01–P06 each present 4–5 slides, about one minute a slide, from `final/section-1/P0x/`. Iskhak closes after P06, about two minutes.

## Slide 1. One merge rule made six teams one program

**Scrum of Scrums.** One liaison per team. Iskhak coordinated dependencies, Stoyan held the product story, and Noel Thomas was merge lead.

**Dependency register.** Every hand-off had a data contract, an owner, and a status: live, browser-only, or stand-in. Those hand-offs are written in INTEGRATION.md.

**Merge governance.** As written in `docs/WORKFLOW.md`: a pull request, one approving review, green CI (type-check, tests and build), squash into `main`.

**Freeze.** 41 pull requests merged and none open, as of the 7 December freeze (through #44, merged 6 December). Deck updates #45 and #46 merged later on 7 December. Scope freeze is 7 December: `docs/WORKFLOW.md` allows only `fix/` pull requests until the presentation is over. The `final` tag named there is not on the repository yet.

## Slide 2. Six modules are live. We will name the gaps.

P01–P06 are on `main` and in the live preview: https://ipp-coop-preview.noel-clara.workers.dev

All six modules read the shared database (`@/lib/db`): P01 profiles and evidence, P02 open listings, P03 listing reviews, P04 placements, P05 matches, P06 skill gaps and evidence.

Three write routes, sandbox by default: `/api/p03/review`, `/api/p05/challenge`, `/api/p06/write`.

**Hand-off map.** Three groups among P01–P06. Listings and matches: P02 Launchpad (live in the app), P03 review, P05 matching. After approval: P02 (browser only) and P04 faculty. Skill gaps: P05, P06 and P01, marked as live reads. The status key is live / in the app, browser-only, and stand-in.

**Named gaps.**

- Nothing writes placements to the shared database. P04 reads `placements`; the internship rows on the page stay in the browser.
- P04 reports and grades stay in the browser.
- Login is simulated with View as. There is no sign-in.

**Lesson.** AI can suggest; a person decides.
