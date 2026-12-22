# Installing the Study app on an Android phone

`study-debug.apk`: debug build from 2026-12-22 (package `org.selfteaching.study`, app name "Study").
Bundled courses: claude-code-advanced, cpp-for-c-programmers, cpp-concurrency, rust-for-cpp,
advanced-cpp, coding-interview, leetcode-algorithm, git, cmake, bava-kamma. Self-teaching mode ("I'm teaching myself") is on by default;
untick it in Settings if a teacher grades your open answers.
New in this build: **Restudy** (read any lesson again, or listen to it as a lecture with play/pause, speed and
previous/next part, using the phone's text-to-speech voices), and **repetition settings** on the dashboard
(Normal / Light / Off, a per-session limit, hold back new lessons) plus Skip today / Snooze 3 or 7 days on a repetition card.
Repetition settings and snoozes stay on the phone; they are not sent to the PC. Courses published by the
current PC app (package schema 5) carry lecture scripts (every lesson of every bundled course has one in this build); a lesson without one is read from the lesson text. Older course files still open.

**Lecture player and driving mode.** Controls: Play/Pause, previous/next part, jump back/forward, repeat, speed, a seek bar with elapsed/total time, and Play all (at the end it says "Next: <title>" and starts the next lecture without a tap). While a lecture plays the screen stays on (mount the phone and plug in power). Limits: the headset, car and notification media buttons do not control the lecture (the phone speaks through the text-to-speech engine, not a media player), and with the screen off or the app in the background speech may stop after the current sentence. Keep the app open and the screen on.

> This APK contains **bava-kamma**, which is private. Install it only on your own phone, and never
> put the APK on Drive or share it. The APK is git-ignored.

## Option A: without a cable
1. Copy `study-debug.apk` to the phone by USB file transfer or a private folder.
2. Open it on the phone. Allow "Install unknown apps" for the file manager when Android asks.
3. Tap **Install**. If Play Protect warns about an unknown developer, choose **Install anyway**.
   (This is a debug build and isn't signed for release.)

## Option B: with adb (USB debugging on)
```bash
adb install -r android_install/study-debug.apk
```
`-r` updates an installed copy and keeps its data.

## After installing
1. Open **Study** and enter the student's name. The bundled courses install on first launch.
2. Sync with the PC by running `sync-phone.cmd` in the project root (it uses the shared Drive
   StudySuite folder). On the phone, **Add a course** opens the Drive picker to choose
   `<course>.study.zip`; **Send my progress** saves to `inbox/`.
   Teacher guide: `apps/studyapp/DRIVE_SHARING.md`.

## Rebuilding the APK
```bash
cd apps/studyapp-android
npm run build:dev && npx cap sync android && android\gradlew.bat assembleDebug
npm run apk:copy    # → android_install/study-debug.apk; then update the date and course list above
```
To leave bava-kamma out, choose the courses with `STUDYAPP_BUNDLE=a,b,...` before `build:dev`.
