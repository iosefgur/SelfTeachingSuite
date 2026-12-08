@echo off
rem Sync the Study App between this PC and the phone, through the shared StudySuite folder.
rem   sync-phone.cmd                      use the remembered folder (asked the first time)
rem   sync-phone.cmd "G:\My Drive\StudySuite"   use this folder and remember it
rem   sync-phone.cmd --shortcut           put a "Sync phone" shortcut on the desktop
rem It (1) publishes every course for the phones (only when a course changed),
rem (2) imports the phones' progress from inbox\ (and *.progress.zip in Downloads), and
rem (3) writes feedback\<student>\<course>.feedback.zip: grades, notes and your PC progress.
rem On the phone, then use "Get teacher feedback" / "Get progress from the PC".
setlocal
cd /d "%~dp0"
title Sync phone

set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY (
    echo Python 3.11+ is required. Install it from https://www.python.org/downloads/ and run this again.
    pause
    exit /b 1
)

if /i "%~1"=="--shortcut" (
    powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'),'Sync phone.lnk')); $s.TargetPath='%~f0'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%SystemRoot%\System32\shell32.dll,238'; $s.Description='Sync the Study App with the phone'; $s.Save()" && echo Created "Sync phone" shortcut on the desktop.
    pause
    exit /b 0
)

rem --- the StudySuite folder: argument, else remembered, else Google Drive for desktop, else ask
set "CFG=topics\drive-folder.txt"
set "DRIVE=%~1"
if not defined DRIVE if exist "%CFG%" set /p DRIVE=<"%CFG%"
if not defined DRIVE if exist "G:\My Drive\StudySuite\" set "DRIVE=G:\My Drive\StudySuite"
if not defined DRIVE (
    echo Where is the StudySuite folder? ^(Google Drive for desktop, e.g. G:\My Drive\StudySuite,
    echo or any local folder such as D:\StudySuite - then upload feedback\ to Drive yourself^)
    set /p DRIVE=Folder:
)
if not defined DRIVE (
    echo No folder given.
    pause
    exit /b 1
)
set "DRIVE=%DRIVE:"=%"
if not exist "%DRIVE%\" mkdir "%DRIVE%" || (pause & exit /b 1)
>"%CFG%" echo %DRIVE%
echo StudySuite folder: %DRIVE%
echo.

rem --- 1. publish the courses (skips unchanged ones; the demo course and local-only courses are left out)
for /d %%D in (topics\*_collection) do (
    if exist "%%D\suite\study.db" (
        for /f "delims=" %%S in ("%%~nxD") do call :publish "%%S"
    )
)

rem --- 2 + 3. phones' progress in, feedback and PC progress out
echo.
echo === Sync ===
%PY% -m apps.studyapp sync-drive --drive "%DRIVE%" --inbox "%USERPROFILE%\Downloads"
if errorlevel 1 (
    echo Sync failed - see the messages above.
    pause
    exit /b 1
)
echo.
echo Done. On the phone: "Get teacher feedback" ^(or "Get progress from the PC"^) and pick
echo   %DRIVE%\feedback\^<your name^>\^<course^>.feedback.zip
start "" explorer "%DRIVE%\feedback"
pause
endlocal
exit /b 0

:publish
set "SLUG=%~1"
set "SLUG=%SLUG:_collection=%"
if /i "%SLUG%"=="demo-graph-basics" exit /b 0
if exist "topics\%~1\.local-only" exit /b 0
if /i "%SLUG%"=="bava-kamma" exit /b 0
echo === Publish %SLUG% ===
%PY% -m apps.studyapp publish --topic %SLUG% --drive "%DRIVE%"
exit /b 0
