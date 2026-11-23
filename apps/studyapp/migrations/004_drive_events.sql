-- Google Drive sharing (android-app skill §3–§4, §8): rows merged by `sync-drive` from the
-- phones' append-only event files remember the event they came from, so re-running the sync
-- never duplicates them. NULL for rows created by the desktop app itself.
ALTER TABLE answers       ADD COLUMN event_id TEXT;   -- id of the `answer` event
ALTER TABLE sessions      ADD COLUMN event_id TEXT;   -- the phone's session uuid (envelope `session`)
ALTER TABLE exam_attempts ADD COLUMN event_id TEXT;   -- id of the `exam_submit` event
CREATE UNIQUE INDEX ux_answers_event       ON answers(event_id)       WHERE event_id IS NOT NULL;
CREATE UNIQUE INDEX ux_sessions_event      ON sessions(event_id)      WHERE event_id IS NOT NULL;
CREATE UNIQUE INDEX ux_exam_attempts_event ON exam_attempts(event_id) WHERE event_id IS NOT NULL;
