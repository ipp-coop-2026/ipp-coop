# P06 — Internship Preparation LMS | Final presentation handout
**Team P06, Section 1 · BUS2010 · 8 December 2026**

**Objective.** Help students prepare for internships through short courses, a CV quiz, skill-gap practice tasks, reviewer-checked evidence and a readiness summary. P06 is part of the shared Internship Practicum Platform (IPP), not a separate product for the final demo.

## Key user stories and acceptance criteria

| Story | Acceptance criteria |
| --- | --- |
| **US1 — Learn and track preparation.** As a student, I want short lessons and a quiz so that I can prepare for internship applications. | Students can access CV Writing, Interview Preparation and Workplace Communication (13 lessons total); mark lessons complete; view progress; submit the three-question CV quiz and see a saved score. |
| **US2 — Address a skill gap with evidence.** As a student, I want a practice task for an identified skill gap and a review of my work. | P06 reads P05 skill-gap records; a named reviewer can acknowledge a gap and record an evidence outcome; demonstrated evidence resolves the linked gap and produces a `skill_evidence` hand-off for P01. |
| **US3 — Summarize internship readiness.** As a student, I want my learning and reviewed skills summarized in one place. | P06 displays completed learning, quiz results, pending/reviewed evidence and open skill gaps; emits a `p06-readiness/1` summary that P07 can consume. The report does **not** determine eligibility or placement. |

## Sprint and MVP summary
**Sprint 1:** define the student journey and scoped learning requirements. **Sprint 2:** functional standalone LMS prototype (courses, quiz, evidence portfolio, progress and readiness). **Sprint 3/final integration:** P06 pages merged into the common IPP app as `/p06` and `/p06/review`; shared record hand-offs and a guarded server write path added. The final demo uses the **common app** at https://ipp-coop-preview.noel-clara.workers.dev/p06.

## Main impediment, mitigation and takeaway
**Impediment:** Browser-local progress in the standalone prototype could not automatically serve other IPP teams; shared IDs, field names and database ownership needed agreement. **Mitigation:** Port the module into the common Launchpad, reuse P05 skill gaps and the agreed P01 evidence contract, and restrict database writes to the safe sandbox. **Lesson:** Define cross-team contracts early, make a clear distinction between local-demo behavior and shared data, and rehearse the complete hand-off.

**Live demo:** Student overview → Learning paths / CV quiz → P06 reviewer gap queue → Readiness report. Reviewer: https://ipp-coop-preview.noel-clara.workers.dev/p06/review. All student and employer data shown is synthetic.
