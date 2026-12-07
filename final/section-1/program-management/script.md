# Closing script — Iskhak Tazhibaev, Program Manager / Scrum-of-Scrums coordinator
BUS2010 Section 1 · Tue 8 Dec 2026, 08:30 (UTC+4) · LH2 · about 2 minutes · slides 50–51 of IPP_Final_Section1-v2.pptx

Tip: speak slowly. Pause at each "/". Point at the slide when you say a number.

## Slide 1 — "One merge rule made six teams one program" (~60 s)

Thank you, everyone. / I am Iskhak, the program manager.

We did not run six small projects. / We ran one program.

Look at the flow. / Six teams. / Each team sent one person to a weekly Scrum of Scrums. / I kept one dependency register. / Every hand-off had an owner, a data contract, and an honest status.

Stoyan held the product story. / Noel was our merge lead. / Che owned the database.

We had one merge rule. / A pull request, one review, green CI, then merge to main. / The rule never changed.

Here is the result. / 41 pull requests merged. / Zero open at the freeze. / All six modules live on one site. / 72 of 85 backlog items done. / And 37 of our 41 original stories — up from 21 on 24 November.

On 7 December we froze the scope and tagged the final build. / After that, we only rehearsed.

## Slide 2 — "Six modules are live. We name the gaps." (~60 s)

This is where we landed. / The six modules follow the student: / profile, employer, review, matching, skill prep, and faculty.

All six read the shared database. / Three write routes run in sandbox.

We are honest about the gaps. / One: nothing writes placements to the shared database yet. / Two: P04 reports and grades stay in the browser. / Three: login is simulated, with a "View as" switcher.

What did we learn? / Every team wrote a retrospective. / Three lessons came up again and again.

One: agree the data contract in week one. / Our skill lists did not match, and it cost us a sprint.

Two: integrate early. / One repo, with named owners. / Our common repo only started on 23 November.

Three: test the whole hand-off, / and keep a fallback ready.

And one rule is in every module. / AI suggests, / a person decides.

Thank you. / Back to you, Professor.

---

## Likely questions and short answers

1. **Why are placements not saved to the shared database?** — We chose to freeze on time. Reads work for all six modules; the placement write is the next step, and it is on the backlog.
2. **Is the login real?** — No. It is a "View as" switcher for the demo. Real sign-in is a named gap.
3. **How did six teams merge without breaking each other?** — One rule: pull request, one review, green CI. 41 PRs merged, none open at the freeze.
4. **What would you do differently?** — Agree the data contract and the shared repo in Sprint 0, not Sprint 3. Fix shared data, like skill IDs, first.
5. **Who decides when the AI makes a suggestion?** — Always a person: the coordinator, the reviewer, or the faculty member. The AI only drafts and flags.
