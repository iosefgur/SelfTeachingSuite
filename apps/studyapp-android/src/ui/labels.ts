/**
 * Wording of the phone's start screen that depends on self-teaching mode (kept here, DOM-free, so tests
 * can check it). In self-teaching mode there is no teacher: no teacher/tutor wording or counters, and the
 * feedback-file button becomes "Get progress from the PC" (it still imports <course>.feedback.zip).
 */
export interface FeedbackCard {
  title: string;
  button: string;
  /** HTML */
  text: string;
}

export function feedbackCard(self: boolean): FeedbackCard {
  return self
    ? {
        title: "Get progress from the PC",
        button: "Get progress from the PC…",
        text: `If you also study in the Study App on your PC: after <em>sync-drive</em> on the PC, a file <strong>&lt;course&gt;.feedback.zip</strong>
        appears in the class folder → <em>feedback</em> → your name. Tap <strong>Get progress from the PC</strong> and pick it: your PC answers,
        lessons and exams are added here. Picking the same file again changes nothing.`,
      }
    : {
        title: "Get teacher feedback",
        button: "Get teacher feedback…",
        text: `When your teacher has looked at your answers, a file <strong>&lt;course&gt;.feedback.zip</strong> appears in the class folder → <em>feedback</em> → your name.
        Tap <strong>Get teacher feedback</strong> and pick it. Grades show up on the course page, and notes in your next session. If you also study on the PC, the file brings that progress too. Picking the same file again changes nothing.`,
      };
}

/** The course card's status line after "Last studied …" */
export function gradingStatus(self: boolean, d: { pending_grading: number; to_self_grade?: unknown[]; feedback?: unknown[] }): string {
  if (self) {
    const n = d.to_self_grade?.length ?? 0;
    return n ? ` · ${n} answer(s) to grade yourself` : "";
  }
  const fb = d.feedback?.length ?? 0;
  return `${d.pending_grading ? ` · ${d.pending_grading} answer(s) waiting for your teacher` : ""}${fb ? " · <strong>new feedback from your teacher</strong>" : ""}`;
}
