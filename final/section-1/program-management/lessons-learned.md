# IPP program wrap-up: cross-team lessons learned
BUS2010 Section 1 · compiled 7 Dec 2026 (UTC+4) from Noel's final deck `IPP_Final_Section1.pptx`

Sources read: P01 slides 12 (Impediment) and 13 (Collective Takeaways); P02 slides 20 (Impediment and Risk) and 21 (Retrospective Takeaways); P03 slide 28 (Impediment and Lessons Learned); P04 slides 36 (Impediment) and 37 (Collective Takeaways); P05 slide 42 (Impediment, retrospective, lessons); P06 slide 47 ("How P06 fits into IPP — and what we learned"). Quotes are the slide wording.

## Theme 1 — Agree the data contract (and the shared data) early
*On slide 51 as "Agree the data contract in week one" — P01 · P03 · P04 · P05 · P06*

| Team | What the slide says | Slide |
|---|---|---|
| P01 | Next time: "Agree interfaces and the shared database in week one, not in Sprint 3". What worked: "A written contract (p01-profile/1) ended the field-name problem with P05". Impediment IMP-P01-01: 14 local skill IDs vs 44 in the class database. | 12, 13 |
| P03 | Next time: "Agree the repo and the data contract in Sprint 0, not Sprint 3" | 28 |
| P04 | Next time: "Agree database tables with Team 5 before building". Impediment IMP-P04-01: "no place for our data in the shared database" | 36, 37 |
| P05 | What worked: "A data contract before screens." Impediment IMP-P05-01: other field names, 14 skill IDs against the shared 44 | 42 |
| P06 | Lesson 01: "Agree on data contracts early"; lesson 02: "Be clear about browser vs database writes". Impediment: "Separate apps, separate data" | 47 |
| P02 (supporting evidence, not a stated lesson) | Impediment: free-typed skills ("Programing") did not match the standard list; fixed by limiting to the 18 standard skills | 20 |

## Theme 2 — Integrate early in one repo, with named owners
*On slide 51 as "Integrate early: one repo, named owners" — P01 · P02 · P03 · P04 · P05*

| Team | What the slide says | Slide |
|---|---|---|
| P01 | What worked: "One codebase, one database and one folder per team made the merge possible". Next time: "Keep decisions in one pinned place, not spread across chats" | 13 |
| P02 | Key lesson: "integrate early, in one shared repo, with named owners." To improve: "The common repo was only set up on 23 Nov, so ownership and merge timing were unclear until late" | 21 |
| P03 | What worked: "One repo with review + CI rules let six teams merge without breaking each other". Impediment IMP-P03-01: separate apps, no common repo | 28 |
| P04 | Next time: "Join the common repo early, not at the end"; "Agree our scope in Sprint 0" | 37 |
| P05 | Next time: "Agree the app and its look on day one" and "Give every dependency an owner and a date"; retrospective: "Every open question has one owner and a date" | 42 |

## Theme 3 — Test the whole hand-off, and keep a fallback
*On slide 51 as "Test the whole hand-off; keep a fallback" — P01 · P02 · P03 · P05 · P06*

| Team | What the slide says | Slide |
|---|---|---|
| P01 | "Test the screen, not only the rules: our Accept buttons offered what the rules refused" | 13 |
| P02 | "Keep a backup demo ready"; re-check the final link and keep backup screenshots | 20, 21 |
| P03 | "Keep a fallback for shared services: the shared database paused on 4 Dec" | 28 |
| P05 | "Testing what we claim: live checks caught an unrecorded database change"; every database change is now a numbered migration | 42 |
| P06 | "Rehearse the complete hand-off, not just UI" | 47 |

## Theme 4 — AI suggests, a person decides
*Closing banner on slide 51*

| Team | What the slide says | Slide |
|---|---|---|
| P01 | "Rules decide, the assistant only proposes: the student applies, a coordinator reviews" | 13 |
| P02 | "Label every AI output and keep a person in charge" | 21 |
| P03 | "The AI reviewer drafts, the human decides, so staff stay accountable" | 28 |
| P04 | "The AI drafts and flags; faculty make every decision" | 37 |
| P06 | Safeguard: "Only a named reviewer marks evidence 'demonstrated'; P06 does not decide eligibility or placement" | 47 |

(P05's retrospective slide does not state this lesson, so P05 is not listed here.)

## Program-management lessons (Iskhak's own)

1. **One written merge rule and one dependency register beat ad-hoc coordination.** The rule in WORKFLOW.md (pull request, one review, green CI, merge to main) never changed and took 41 PRs into main with 0 open at the freeze. The P01/P05 skills impediment was escalated at the Scrum of Scrums (17 Nov) and resolved 23–24 Nov (P01 slide 12, P05 slide 42).
2. **Standardise shared data first, and start the common repo in Sprint 0.** Skill IDs (14 vs 44, P01/P05), free-typed skills (P02) and missing tables (P04) all trace to data agreed late; the common repo started only on 23 Nov (P02 slide 21; backlog Sprint 3 log). Freezing scope on 7 Dec left a day to rehearse instead of build.

## Where we landed (facts used on slides 50–51)
- 41 PRs merged through the freeze, 0 open at the freeze.
- Final backlog: 85 items, 56 user stories; 72 items done, 51 of 56 user stories done; original 41 stories (24 Nov): 37 done, 2 in progress, 1 not started, 1 deferred; 21 were done on 24 Nov. Source: `/workspace/ipp/backlog/IPP_Program_Backlog_Final_7Dec.md`, summary table.
- All six modules read the shared database; three sandbox write routes: /api/p03/review, /api/p05/challenge, /api/p06/write.
- Named gaps: nothing writes placements to the shared database yet; P04 reports and grades stay in the browser; login is simulated with a "View as" switcher.
