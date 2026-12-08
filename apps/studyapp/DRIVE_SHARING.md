# Sharing courses with students through Google Drive (teacher guide)

You only need a normal Google Drive. No Google Cloud project, no sign-in inside the app:
students and teacher exchange ordinary files in one shared Drive folder.

- **You (PC)** publish courses into the folder, collect the students' progress files from it,
  grade, and put feedback files back.
- **Students (Android phone)** use the Study app, which works offline. They pick course files
  from Drive, send their progress with the share sheet ("Save to Drive"), and pick their feedback
  files from Drive.

## 1. The folder in Drive

Make one folder, for example `StudySuite`. The PC fills in these subfolders (the first `publish`
and `sync-drive` create them):

```
StudySuite/
  courses/<course>.study.zip         the course, one file per course              ← students pick this
  courses/<course>/…, index.json     the same course as loose files (desktop use)
  inbox/                             students save their progress files here       ← students write here
  feedback/<student>/<course>.feedback.zip   your grades and notes for that student, and their PC study ← students pick this
  students/…, teacher/…              working files of the PC (don't edit by hand)
```

Rule: each file has one writer. Students only add their own files to `inbox/`; everything else is
written by your PC. Never put a database file there for students to edit.

## 2. Share the folder

1. In drive.google.com, make the folder `StudySuite` and inside it the folder `inbox`.
2. Right-click `StudySuite` → **Share** → add the students' Google accounts as **Viewer**.
3. Right-click `inbox` → **Share** → add the same students as **Editor** (so they can save into it).

Privacy option: students who can open `inbox` and `feedback` can see each other's files there.
If that matters, make one subfolder per student instead (`inbox/ann-lee`, `feedback/ann-lee`) and share
each one only with that student. `sync-drive` reads every file anywhere under `inbox/`.

## 3. Keep the folder on your PC

**With Google Drive for desktop (recommended).** Install it, sign in, and the folder appears on the PC
(for example `G:\My Drive\StudySuite`). Use that path as `--drive` below. Everything you write there
is uploaded automatically and the students' files are downloaded automatically.

**Without it.** Keep a local folder (for example `C:\StudySuite`) as `--drive` and copy by hand:
- upload `courses\<course>.study.zip` and `feedback\<student>\<course>.feedback.zip` to the same places in drive.google.com;
- download the files from `inbox` in drive.google.com (they land in your Downloads folder) and pass
  `--inbox "%USERPROFILE%\Downloads"` to `sync-drive`. It only picks `*.progress.zip` files there.

## 4. The weekly routine

Run the commands from the project folder. `<folder>` is your `StudySuite` path.

1. **Publish** each course (again after you change it; unchanged courses are not rewritten):
   ```
   python -m apps.studyapp publish --topic <course> --drive <folder>
   ```
2. **Students add the course**: in the app, **Add a course** → in the picker ☰ → **Drive** →
   `StudySuite` → `courses` → `<course>.study.zip`. A newer file of the same course updates it and keeps
   their progress. If the phone kept access to the file, **Check for course updates** re-reads it.
3. **Students study** offline, then **Send my progress** → **Save to Drive** → folder `StudySuite` →
   `inbox` → **Save**. The file is called `<student>-<phone id>-<date>.progress.zip`. The app shows
   "Last sent" and reminds them when they have answers they haven't sent.
4. **You sync** (imports every progress file, then updates the course database):
   ```
   python -m apps.studyapp sync-drive --drive <folder>
   python -m apps.studyapp sync-drive --drive <folder> --inbox "%USERPROFILE%\Downloads"   # without Drive for desktop
   ```
   It prints what it imported. Files it can't trust (wrong layout, unsafe paths inside the zip, too
   big) are reported as REJECTED and ignored. The same file twice, or an older file from the same
   phone, changes nothing, so you can leave files in `inbox`.
5. **Grade and write notes**:
   ```
   python -m apps.studyapp status  --topic <course>
   python -m apps.studyapp pending --topic <course>
   python -m apps.studyapp grade   --topic <course> <answer_id> --score 0|0.5|1 --feedback "..."
   python -m apps.studyapp note    --topic <course> --student "<name>" --text "..."
   ```
6. **Sync again** to write the feedback files:
   ```
   python -m apps.studyapp sync-drive --drive <folder>
   ```
   This writes `feedback/<student>/<course>.feedback.zip` for each student you graded or wrote to
   (only when something changed). Upload them if you don't use Drive for desktop.
7. **Students get the feedback**: **Get teacher feedback** → ☰ → **Drive** → `StudySuite` → `feedback` →
   their name → `<course>.feedback.zip`. Grades appear on the course page, and notes at the start of the
   next session (or next in the running one). Picking the same file again changes nothing.

## 5. Studying on both the PC and the phone

A student (for example Joseph) can use the desktop Study App and the phone app for the same course
and see one progress on both:

1. **Same student name** on both: the phone's name (Settings → Student) must be the same student as on
   the PC (same name → same id, e.g. "Joseph" → `joseph`). A file for another student is not applied.
2. **Phone → PC**: on the phone, **Send my progress** → `inbox`; on the PC run `sync-drive`.
3. **PC → phone**: `sync-drive` also writes everything studied on the PC (sessions, answers with their
   current scores, lessons done, exams) into `feedback/<student>/<course>.feedback.zip`, also for a student
   who never sent anything from a phone. On the phone, **Get teacher feedback** (in self-teaching mode:
   **Get progress from the PC**) and pick that file.

Nothing is counted twice: the PC never sends the phone's own answers back, and the phone never sends
the PC's answers to the PC. PC sessions appear on the phone as history (they can't be resumed there).
The plan day counts from the earlier start (PC or phone). Picking the same file again changes nothing;
a newer file updates answers you graded meanwhile.

**Self-teaching mode** (no teacher) is the default: "I'm teaching myself" is ticked on the PC dashboard and in
the phone's Settings. Untick both to have a teacher grade open answers. Open answers are then graded by the student right after answering (Got it / Partly / Missed)
and count at once; they never wait in `pending`. Each answer is self-graded on the device where it was
given; `sync-drive` and the feedback file carry the result to the other device.

## 6. Good to know

- **Private courses**: put an empty `.local-only` file in `topics/<course>_collection/`. The course is then
  never published, `sync-drive` skips it, phone exports for it are not copied into the folder, and grades
  or notes write nothing to Drive (bava-kamma has one). A local APK build may still bundle it.

- The course file contains the answer keys (the phone grades offline). Fine for practice; not for
  secret exams.
- Code runs only in the desktop app; the phone shows "Run on the desktop".
- A student with two phones sends two progress files; `sync-drive` merges them.
- The app also has an unused automatic Drive mode (`GoogleDriveStore`). It needs a Google Cloud
  project and OAuth setup, so it is switched off; this file-based routine is the supported way.
