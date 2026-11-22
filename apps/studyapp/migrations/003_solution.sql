-- Reference solution for code questions: verified by `validate --run-code`,
-- revealed to the student only after answering, shown to topic-teacher in `pending`.
ALTER TABLE questions ADD COLUMN solution TEXT NOT NULL DEFAULT '';
