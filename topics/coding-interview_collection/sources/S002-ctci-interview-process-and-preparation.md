---
id: S002
title: "Cracking the Coding Interview, 6th ed. — Introduction and Parts I–IV (The Interview Process; Behind the Scenes; Special Situations; Before the Interview)"
authors: "Gayle Laakmann McDowell"
type: book
location: "library/code interview/Cracking the Coding Interview - Gayle Laakmann McDowell.mobi, Introduction + Parts I–IV (extract ctci.txt lines ~450–1645)"
published: "2015 (6th ed.)"
accessed: 2026-11-21
reliability: A
subtopics: ["Interview process, preparation & behavioral", "Problem-solving method", "System design & scalability", "Testing"]
---
## Overview
The front matter explains why tech companies interview the way they do, what interviewers evaluate, how typical loops work at several big companies (as of 2015), how special groups are treated (experienced candidates, testers/SDETs, PMs, dev leads/managers, startups, acquisitions, and interviewers themselves), and how to prepare: experience, resume, and a preparation timeline. It is meta-knowledge, not algorithms. It is useful for motivation and for the "Interview process & preparation" subtopic. The company-specific details are dated.

## Key concepts
- **What is evaluated (Part I):** analytical skill (how much help you needed, how optimal the solution was, how fast you got there), coding skill (clean, correct, well-organized code, thought about errors), CS fundamentals, experience, culture fit / communication. The assessment is a gut-feel judgement, not a points system. Usually only about one problem fits in a ~45-minute slot.
- **Think out loud**, and accept the interviewer's hints. Hints are normal.
- **Why algorithm interviews exist:** companies accept false negatives in order to avoid false positives. Problem-solving ability is valuable. Basic data-structure knowledge is useful and a reasonable proxy. The whiteboard focuses on the core logic rather than boilerplate (but not pseudocode). The author admits the process is imperfect.
- **Evaluation is relative:** you are compared with other candidates who got the *same question from the same interviewer*. A hard question is hard for everyone.
- **Questions are not company-specific.** There are no official lists. A "Google question" is essentially the same as a Facebook one.
- **Loop structure (Part II):** 1–2 screening interviews (often already technical, with a shared document), then 3–6 on-site interviews (often including a non-evaluated lunch). Feedback goes to the team, a hiring manager or a hiring committee. Silence after the interview does not mean rejection. Follow up politely after about a week.
- **Company snapshots (2015):** Microsoft (the "as appropriate" hiring-manager interview is a good sign), Amazon (bar raiser with veto power; scalability and OOD emphasis), Google (hiring committee, four scoring areas, wants at least one enthusiastic endorser; system design and algorithms), Apple, Facebook (named interview roles: behavioral, coding, design), Palantir (harder algorithm questions, coding challenge). These are dated, so use them only as illustrations.
- **Experienced candidates (Part III):** they still get algorithm questions, and on average the bar balances out. System design and resume or "hardest bug" questions are judged relative to experience, so experienced candidates must give deeper answers. This applies directly to our student.
- **SDETs:** prepare the core testing problems, practice the same coding questions as developers, and practice testing your own code. Their most common reason for rejection is weak coding.
- **Dev leads/managers:** strong coding is still expected, plus teamwork/leadership, prioritization, communication, and "getting things done".
- **Startups / acquisitions:** startups look more at personality fit, specific skills and experience. In acqui-hires the team is interviewed like normal candidates, and the results can make or break the deal.
- **For interviewers:** ask medium/hard questions with several hurdles rather than one "aha!" moment, test hard problems rather than obscure knowledge, avoid "scary"-sounding questions (or reassure the candidate), give positive feedback, probe behavioral answers for the candidate's own role, coach on method (examples, brute force), and allow silent thinking. Know the question's mode: sanity check, quality check, specialist or proxy knowledge.
- **Before the interview (Part IV):** get coding-heavy experience (big projects, side projects, open source). Resume: about one page if under 10 years of experience, 1.5–2 pages beyond that. Bullets in the form "accomplished X by implementing Y, which led to Z", with measurable results. Show 2–4 significant projects. List languages with proficiency levels (anything listed is fair game). Be aware of stigmas (only one language, too language-focused, certifications).
- **Preparation map:** a timeline that runs from early on (master Big O, build projects, learn several languages) through implementing data structures and algorithms from scratch, mock interviews, keeping a list of your own mistakes, an interview preparation grid and rehearsed stories, down to the last week (re-read the algorithm approaches, review the powers-of-2 table, talk out loud) and afterwards (follow up; re-apply if rejected).

## Definitions
| Term | Definition |
|---|---|
| Phone screen | The first technical interview, by phone or shared document. Often at on-site difficulty. |
| On-site loop | 3–6 back-to-back interviews on one day. |
| Bar raiser (Amazon) | An interviewer from outside the team, trained to keep standards high, with veto power. |
| Hiring committee (Google) | Engineers/managers, usually not the interviewers, who decide from written feedback. |
| False negative / false positive | Rejecting a good candidate / hiring a weak one. Companies tolerate the first to avoid the second. |
| Interview preparation grid | A table with resume items as columns and common behavioral themes as rows (see S003). |

## Worked examples
- **Relative scoring illustration:** the author imagines a puzzle given to several friends with different solve times and amounts of hinting. The fastest unaided solver with a novel approach stands out. This shows why one hard question does not doom a candidate.
- **Resume bullet pattern:** turn "worked on caching" into "cut render time by N% by implementing distributed caching, leading to an M% faster login" (paraphrase of the book's pattern).

## Common misconceptions / pitfalls
- "There's a list of recent Company-X questions." There isn't. Interviewers pick their own.
- "No reply means rejected." Usually it is just a delay.
- "Experienced engineers don't get algorithm questions." They do, nearly as much.
- "A long resume shows more experience." It shows poor prioritization.
- "SDET is an easy back door into development." Switching later is hard, so keep your coding sharp.

## Notable quotes (≤ 2, attributed, with page/section)
- "It's about developing a fresh algorithm, not memorizing existing problems." — McDowell, Introduction.

## Conflicts with other sources
None found within the collection. The company process details are from 2015 and likely out of date (e.g. Facebook is now Meta, and many interviews are now remote). Flag them as historical.

## Notes for the analyst
- **Subtopics:** mainly "Interview process, preparation & behavioral" (16). Small contributions to "Problem-solving method" (think aloud, accept hints), "System design" (system design is weighted for experienced candidates) and "Testing" (SDET advice).
- Keep this short in the course: half a lesson on day 1 or on the final day. The parts most relevant to an **experienced C developer** are the experienced-candidate section, the resume advice (list C++ honestly with a proficiency level, since anything listed can be asked), and building a personal "mistakes list" while practising.
- **Exercise ideas:** (a) write three resume bullets about past C projects in the X-Y-Z form; (b) start a mistakes log that is updated after every coding exercise, a natural fit with the course's progress tracking; (c) a quiz on what interviewers evaluate and why hard questions are not a disaster.
- The section "For Interviewers" can be turned into a self-evaluation rubric for mock interviews.
