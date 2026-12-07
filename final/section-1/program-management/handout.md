# Program management: closing slides (Section 1)

**Presenter:** Iskhak Tazhibaev (Program Manager / Scrum-of-Scrums Coordinator).

**Run order:** Tuesday 8 December 2026, 08:30, LH2. Stoyan Ganchev (CPO) opens. P01–P06 present from `final/section-1/P0x/`. These two slides close the assembled section deck, after P06, about two minutes. Speaking notes are in `script.md`. The cross-team lessons are in `lessons-learned.md`.

## Slide 1. One merge rule made six teams one program

Flow: six teams, then a Scrum of Scrums and one dependency register (owner, contract, status), then one merge rule, then one program.

The merge rule, as written in `docs/WORKFLOW.md`: a pull request, one approving review, green CI, then merge to `main`.

**At the freeze.** 41 pull requests merged and none open (through #44, merged 6 December). 6 of 6 modules live on one site. 72 of 85 backlog items done (51 of 56 user stories). 37 of 41 original stories done, up from 21 on 24 November.

Scope frozen 7 December. The slide says the final build is tagged. The `final` tag is not on the repository yet (the existing tag is `sprint-3`).

## Slide 2. Six modules are live. We name the gaps.

Hand-off chain: P01 profiles, then P02 employers, P03 review, P05 matching, P06 skill prep, and P04 faculty.

All six read the shared database. Three write routes run in sandbox: `/api/p03/review`, `/api/p05/challenge`, `/api/p06/write`.

**Named gaps.** Nothing writes placements to the shared database yet. P04 reports and grades stay in the browser. Login is simulated with View as.

**What the six teams learned.** Agree the data contract in week one. Integrate early: one repo, named owners. Test the whole hand-off, and keep a fallback.

AI suggests, a person decides.
