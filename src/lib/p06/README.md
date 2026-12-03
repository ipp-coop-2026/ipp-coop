# P06: Internship preparation and skills training (Team 6)

Students prepare for internships with three short courses (CV writing, interview preparation, workplace communication) and a CV quiz, ported from Team 6's Sprint 3 MVP. When matching (P05) finds a skill an internship asks for that a student cannot show yet, it writes a `skill_gap_events` row. P06 picks it up, gives a practice task, and a named P06 reviewer records whether the student's evidence demonstrates the skill. Demonstrated evidence resolves the gap and goes to P01 as a `skill_evidence` row; P07 can read a readiness summary (`p06-readiness/1`).

| File | Contents |
| --- | --- |
| `types.ts` | Records: courses, gaps, evidence, learners, readiness summary |
| `content.ts` | Courses, quiz, skill labels, one practice task per shared skill |
| `seed.ts` | Demo records; evidence IDs match P01's seed and the class database |
| `rules.ts` | Pure rules: lessons, quiz, acknowledge gap, submit and review evidence, next step, readiness |
| `contract.ts` | Shared-database reads and the row shapes for P01, P05 and P07 |
| `store.ts` | Browser store under `ipp-p06-skills-v1` |
| `index.ts` | Public API; other teams import from `@/lib/p06` only |

Who decides: the P06 reviewer records each outcome; P01's coordinator accepts it into a profile; nothing here says a student is eligible or placed.
