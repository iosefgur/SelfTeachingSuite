# Installing the Study app on an Android phone

`study-debug.apk`: debug build from 2026-12-12 (package `org.selfteaching.study`, app name "Study").
Bundled courses: claude-code-advanced, cpp-for-c-programmers, cpp-concurrency, rust-for-cpp,
advanced-cpp, coding-interview, leetcode-algorithm, git, cmake, bava-kamma. Self-teaching mode ("I'm teaching myself") is on by default;
untick it in Settings if a teacher grades your open answers.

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
