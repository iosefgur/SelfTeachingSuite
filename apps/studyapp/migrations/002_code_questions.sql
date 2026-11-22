-- Code questions: language enables the editor + Run button, starter pre-fills it,
-- expected is the expected stdout of a correct solution. run_result stores the
-- compile/run result captured when a code answer is submitted (for topic-teacher).
ALTER TABLE questions ADD COLUMN language TEXT NOT NULL DEFAULT '';
ALTER TABLE questions ADD COLUMN starter  TEXT NOT NULL DEFAULT '';
ALTER TABLE questions ADD COLUMN expected TEXT NOT NULL DEFAULT '';
ALTER TABLE answers   ADD COLUMN run_result TEXT;
