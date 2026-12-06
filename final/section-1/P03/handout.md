# P03: University Review and Publication (S1-Team 3)

**Team:** Gia Nam Truong (Project Manager), Guram Matcharashvili (Scrum Master), Noel Thomas (builder, screens, merge lead), Yelarys Yertaiuly (builder, data), Praveen Anilkumar Shukla (QA and tests), Nino Matcharashvili (integration rep)

**Objective:** University staff check every employer listing before students see it: review against five checks, ask for changes, approve or close with a reason on record.

## Key user stories

**US1.** As a university reviewer, I want to check each employer listing against a five-point checklist so that only complete and safe listings reach students.  
Acceptance criteria:
- The review queue at /admin lists every listing waiting for review.
- Each listing shows the five checks to tick.
- Approve, then publish. Decline needs a reason.
- Only approved listings are shown to students.
Status: done, live.

**US2.** As a reviewer, I want an AI reviewer to read the listing against the same five checks so that I spot problems faster.  
Acceptance criteria:
- One click runs the AI reviewer (Claude Haiku) on the listing.
- It gives a note per check and a draft reason.
- The reviewer can edit or ignore the draft. The AI never approves on its own.
- Demo case: it flags a listing with no named supervisor.
Status: done, live.

**US3.** As a reviewer, I want to ask the employer for changes and see what they fixed so that I don't re-read the whole listing.  
Acceptance criteria:
- Request changes needs a reason, and the employer sees it under "changes requested".
- The employer's fix comes back as version 2, with what changed shown.
- Every decision (approve, decline, request changes, publish, close) goes into the decision log.
Status: done, live.

## Impediment and mitigation

| Field | Detail |
|---|---|
| ID | IMP-P03-01 (open in Sprints 1-2, resolved in Sprint 3) |
| Description | Each team built its own separate app (Team 1 on Render, Team 3 on Cohesivity) with no common repo. |
| Impact | No end-to-end journey across teams, pages built twice, and the "one unified product" goal at risk. |
| Owner | Noel Thomas (Team 3 merge lead) with Team 1's integrator and Group 2. |
| Resolution | GitHub org and one common repo with CI and a protected main (pull request + 1 approval + tests). Group 2's Launchpad design agreed on 23 Nov. P01 to P06 now all live in it: 20 merged pull requests, 265 tests passing, one live site. |
| Escalation | Raised in the cross-team Teams group and at Scrum of Scrums. |
| Retrospective | Next time agree the repo and the data contract in Sprint 0. Keep decisions in one place. Have a fallback for shared services (the shared database paused on 4 Dec). |

## Links

- Live app (P03 review): https://ipp-coop-preview.noel-clara.workers.dev/admin
- Repo: github.com/ipp-coop-2026/ipp-coop
