# P04: Faculty Review after placement (S1-Team 4)

**Team:** Mohammed Ibrahim (Project Manager, integration rep), Ahmed Ayman (Product Owner), Insar Tungushbayev (Scrum Master, presenter), Ali Yaroobi (Developer), Mohamed Alteneji (Developer), Omar Ibrahim (Developer)

**Objective:** Faculty follow each intern after placement, from the first report to the final grade. That means a progress report every 2 weeks, one video meeting a month, feedback from the workplace supervisor, and a final Pass or Fail with a reason.

## Key user stories

**US1.** As a faculty advisor, I want each intern to send a progress report every 2 weeks so that I can follow their work and ask for changes.  
Acceptance criteria:
- An internship starts when an application is Approved. Its report dates are set every 14 days, and the last report is due on the end date.
- The student fills in: what I worked on, what I learned, challenges, help needed, and the plan for the next 2 weeks.
- Faculty mark a report reviewed, or ask for changes with a comment. The student revises it, and earlier versions are kept.
- Late, overdue and missing reports show on their own.

Status: done, live at /p04.

**US2.** As a faculty advisor, I want an early warning that shows which interns may be struggling, and why, so that I can help them in time.  
Acceptance criteria:
- One click checks every active intern. It looks at late or missing reports, missed monthly meetings, the supervisor's rating, and problem words in the latest report.
- Each intern gets a level (On track, Watch, Needs attention, or Too early to tell), the reasons, and a suggested next step.
- It is labelled "Rules-based", works without a model key, and never changes a record. Faculty decide.
- Demo case: Aisha needs attention. After HR adds serious concerns for Rashed, his level changes on the next check.

Status: done, live at /p04.

**US3.** As a faculty advisor, I want to give a Pass or Fail with a reason at the end so that the grade is fair and on record.  
Acceptance criteria:
- Grading opens on the internship's end date.
- Faculty see reports, meetings and warnings first. The warnings never block the grade.
- A reason of at least 20 characters is required, and the grade is locked once submitted.
- The student sees the result and the reason.

Status: done, live at /p04.

## Impediment and mitigation

| Field | Detail |
|---|---|
| ID | IMP-P04-01: no shared tables for our data (found 16 Nov) |
| Description | Our part starts after placement, but the shared database had no tables for reports, meetings or grades. |
| Impact | We could not save or test our records in the shared database, so our data could not match the other teams. |
| Owner | Mohammed Ibrahim (Team 4 integration rep), with Team 5. |
| Resolution | Our module starts from Launchpad's approved applications and keeps its own synthetic records, so every feature works on the live site. Team 5 added a read for confirmed placements on 4 Dec. Tables for reports, meetings and grades are next. |
| Escalation | Raised at the Scrum of Scrums and written in INTEGRATION.md (section 15). |
| Retrospective | Agree our scope in Sprint 0 (ours changed to Faculty Review in Sprint 2). Agree database tables with Team 5 before building. Join the common repo early. |

## Links

- Live app (P04 faculty review): https://ipp-coop-preview.noel-clara.workers.dev/p04
- Repo: github.com/ipp-coop-2026/ipp-coop (pull requests #16 and #17)
