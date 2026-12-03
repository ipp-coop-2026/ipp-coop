/**
 * P06 learning content: the three courses and the CV quiz from Team 6's Sprint 3 MVP
 * (https://ayalsayeed.github.io/sprint-3-team6/), plus one practice task per shared-vocabulary skill.
 */
import type { Course, PracticeTask, QuizQuestion } from "./types";

export const COURSES: Course[] = [
  {
    id: "cv",
    title: "CV writing",
    description: "Build a clear, confident CV that highlights your strengths.",
    duration: "35 min",
    skill_ids: [],
    lessons: [
      {
        id: "cv-purpose",
        title: "Start with the role",
        content: [
          "A CV should explain the value you could bring to a particular internship. Begin with the internship description and identify the skills that match your projects, studies, volunteering and experience.",
          "Write a short opening summary that reflects the actual role, not a generic description of yourself.",
        ],
      },
      {
        id: "cv-achievements",
        title: "Show your achievements",
        content: [
          "Write bullet points using an action, a relevant detail and a result when one is available.",
          "For example, “Coordinated a student event for 50 participants” is more specific than “Helped organize events.” Be accurate and prepared to explain every claim.",
        ],
      },
      {
        id: "cv-structure",
        title: "Keep it easy to scan",
        content: [
          "Use a clear layout with simple headings, readable text and consistent dates.",
          "Put relevant education, projects, skills, work and activities first. A student CV does not need to be filled with unrelated information.",
        ],
      },
      {
        id: "cv-tailoring",
        title: "Tailor your CV",
        content: [
          "Match the content of your CV to the specific position without inventing skills.",
          "Review the job description, use truthful examples, and check names, contact details, spelling and formatting before sending.",
        ],
      },
    ],
  },
  {
    id: "interview",
    title: "Interview preparation",
    description: "Practise confident introductions and structured interview answers.",
    duration: "45 min",
    skill_ids: [],
    lessons: [
      {
        id: "interview-research",
        title: "Research the opportunity",
        content: [
          "Learn what the organization does, what its team works on and which skills the internship asks for.",
          "Prepare two meaningful questions that show you understand the opportunity.",
        ],
      },
      {
        id: "interview-intro",
        title: "Introduce yourself",
        content: [
          "Connect your studies, one relevant project or experience, and what you hope to learn.",
          "Practise a natural 30 to 60 second answer instead of memorizing a long paragraph.",
        ],
      },
      {
        id: "interview-star",
        title: "Use the STAR structure",
        content: [
          "Describe the Situation, Task, Action and Result when answering behavioural interview questions.",
          "Focus on what you personally did, then explain what you learned.",
        ],
      },
      {
        id: "interview-practice",
        title: "Practise out loud",
        content: [
          "Ask a friend to play interviewer or record a short answer to review your pacing and clarity.",
          "Prepare a calm response to challenging questions by organizing your thoughts before answering.",
        ],
      },
      {
        id: "interview-followup",
        title: "Close with confidence",
        content: [
          "Ask one or two questions about the work and thank the interviewer.",
          "After the interview, reflect on what went well and what you could improve next time.",
        ],
      },
    ],
  },
  {
    id: "workplace",
    title: "Workplace communication",
    description: "Build the everyday communication skills that make teams work.",
    duration: "30 min",
    skill_ids: ["SK-COM-01"],
    lessons: [
      {
        id: "workplace-listening",
        title: "Listen actively",
        content: [
          "Give the person speaking your attention, avoid interrupting, and summarize complicated instructions to confirm you understood.",
          "Ask a specific question when information is missing.",
        ],
      },
      {
        id: "workplace-writing",
        title: "Write clear messages",
        content: [
          "Begin with the purpose, include enough context and make the next action clear.",
          "Check recipients, dates and attachments before sending.",
        ],
      },
      {
        id: "workplace-feedback",
        title: "Use feedback well",
        content: [
          "Listen before responding, then ask for an example if you are not sure what needs to change.",
          "Agree on a practical next step and show how you used the feedback.",
        ],
      },
      {
        id: "workplace-support",
        title: "Ask for support early",
        content: [
          "Raise blockers early. Explain what you tried, what is stuck and what would help.",
          "A short, timely update helps teammates plan and stops a small issue from becoming a bigger one.",
        ],
      },
    ],
  },
];

export const QUIZ: QuizQuestion[] = [
  {
    q: "Which detail is most important at the top of your CV?",
    options: [
      "Your name and professional contact details",
      "Your home address and birth date",
      "Every class you have ever taken",
    ],
    answer: 0,
  },
  {
    q: "Which bullet point best describes an achievement?",
    options: [
      "Helped with lots of things",
      "Coordinated an event for 50 participants",
      "Was generally very responsible",
    ],
    answer: 1,
  },
  {
    q: "How should you tailor a CV for an internship?",
    options: [
      "Send exactly the same CV to everyone",
      "Make the document longer with unrelated details",
      "Highlight truthful, relevant skills for that role",
    ],
    answer: 2,
  },
];

/** Labels for the shared vocabulary skills P05 can send (the class database's `skills`). */
export const SKILL_LABELS: Record<string, string> = {
  "SK-SQL-01": "SQL querying",
  "SK-PY-01": "Python for data analysis",
  "SK-PBI-01": "Power BI dashboards",
  "SK-TAB-01": "Tableau",
  "SK-XLS-01": "Advanced Excel",
  "SK-STAT-01": "Applied statistics",
  "SK-JIRA-01": "Jira work-item management",
  "SK-AGL-01": "Agile and Scrum practice",
  "SK-ML-01": "Machine learning fundamentals",
  "SK-AVN-01": "Aviation operations domain",
  "SK-SCM-01": "Supply-chain analytics",
  "SK-GIS-01": "GIS and spatial analysis",
  "SK-ARB-01": "Professional Arabic",
  "SK-COM-01": "Stakeholder communication",
};

export const skillLabel = (id: string): string => SKILL_LABELS[id] ?? id;

const task = (
  skill_id: string,
  title: string,
  brief: string,
  checks: string[],
  course_id: string | null = null,
): PracticeTask => ({
  skill_id,
  title,
  brief,
  checks,
  course_id,
});

export const TASKS: PracticeTask[] = [
  task(
    "SK-SQL-01",
    "SQL practice set",
    "Answer five questions on a sample flight-delay table with SELECT, JOIN, GROUP BY and a filter. Share the queries and results.",
    [
      "Each query runs and answers its question",
      "Uses at least one JOIN and one GROUP BY",
      "Results are explained in a sentence each",
    ],
  ),
  task(
    "SK-PY-01",
    "pandas notebook",
    "Load a sample CSV in pandas, clean one column, and summarize it with a chart and three findings.",
    [
      "Notebook runs from top to bottom",
      "Cleaning step is explained",
      "Three findings follow from the data",
    ],
  ),
  task(
    "SK-PBI-01",
    "Power BI dashboard",
    "Build a one-page dashboard from a sample dataset with two visuals and one filter.",
    [
      "Two visuals answer a stated question",
      "A filter or slicer works",
      "Screenshot or file shared",
    ],
  ),
  task(
    "SK-TAB-01",
    "Tableau worksheet",
    "Build a Tableau worksheet with one map or bar chart and one filter, then publish it or share a screenshot.",
    ["Chart answers a stated question", "Filter works", "Short written takeaway"],
  ),
  task(
    "SK-XLS-01",
    "Excel model",
    "Build a small workbook with a lookup, a pivot table and one chart from sample data.",
    ["Uses XLOOKUP or INDEX/MATCH", "Pivot table summarizes the data", "Chart is labelled"],
  ),
  task(
    "SK-STAT-01",
    "Statistics exercise",
    "Compare two groups in a sample dataset: describe each, test the difference and explain the result in plain words.",
    [
      "Descriptive statistics for both groups",
      "A suitable test with its result",
      "Plain-language conclusion with a limitation",
    ],
  ),
  task(
    "SK-JIRA-01",
    "Jira practice board",
    "Set up a small practice board: create, assign and update five work items through a sprint.",
    [
      "Five work items with clear titles",
      "Items assigned and moved across statuses",
      "Screenshot of the board",
    ],
  ),
  task(
    "SK-AGL-01",
    "Scrum role-play",
    "Run one mock sprint planning and one stand-up with classmates and write a short reflection.",
    ["Sprint goal and backlog shown", "Stand-up notes", "Reflection on one improvement"],
  ),
  task(
    "SK-ML-01",
    "Machine learning notebook",
    "Train and evaluate one simple model (for example logistic regression) on a sample dataset.",
    ["Train/test split", "One metric reported and explained", "One limitation named"],
  ),
  task(
    "SK-AVN-01",
    "Aviation operations brief",
    "Write a one-page brief on how ground operations affect on-time performance at an airport.",
    ["Names at least three operational factors", "Uses one public data source", "Clear structure"],
  ),
  task(
    "SK-SCM-01",
    "Supply-chain case",
    "Analyse a short logistics case: find one bottleneck and propose a measured improvement.",
    ["Bottleneck backed by numbers", "Improvement with an expected effect", "Assumptions stated"],
  ),
  task(
    "SK-GIS-01",
    "GIS map",
    "Make one map from a sample dataset in QGIS or a similar tool and explain what it shows.",
    ["Map has a legend and title", "Data source named", "One finding explained"],
  ),
  task(
    "SK-ARB-01",
    "Professional Arabic sample",
    "Write a short professional email in Arabic and have it checked by a fluent reviewer.",
    ["Correct greeting and closing", "Clear purpose and next step", "Reviewer comment attached"],
  ),
  task(
    "SK-COM-01",
    "Stakeholder update",
    "Complete the Workplace communication course, then write a short project update for a manager.",
    ["Purpose stated first", "Context and next action are clear", "Appropriate tone"],
    "workplace",
  ),
];

/** The practice task for a skill. Skills without one get a general task, so a gap is never stuck. */
export function taskFor(skillId: string): PracticeTask {
  return (
    TASKS.find((t) => t.skill_id === skillId) ??
    task(
      skillId,
      `Practice task: ${skillLabel(skillId)}`,
      `Complete a short piece of work that shows ${skillLabel(skillId)} and describe what you did.`,
      ["Work is the student's own", "It shows the skill in use", "Short written explanation"],
    )
  );
}
