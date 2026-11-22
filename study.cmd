@echo off
rem Study App for students: double-click to open it in the browser, pick your name and a
rem course, and continue where you left off. Every course runs in this one app.
rem   study.cmd                 open the Study App (start page: your courses)
rem   study.cmd --shortcut      put a "Study" shortcut on the desktop
rem   study.cmd --student "Ann" --topic cpp-for-c-programmers   open that course directly
rem The app runs in a minimized "Study App" window; close it, or press "Close app" in the
rem page, when you're done. Double-clicking again while it runs just opens the browser.
setlocal
cd /d "%~dp0"
title Study App

set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY (
    echo Python 3.11+ is required. Install it from https://www.python.org/downloads/ and run this again.
    pause
    exit /b 1
)

if /i "%~1"=="--shortcut" (
    powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'),'Study.lnk')); $s.TargetPath='%~f0'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%SystemRoot%\System32\shell32.dll,220'; $s.Description='Continue your courses'; $s.Save()" && echo Created "Study" shortcut on the desktop.
    pause
    exit /b 0
)

%PY% -c "import fastapi, uvicorn, markdown" >nul 2>nul
if errorlevel 1 (
    echo Installing the Study App's Python packages ^(one time^) ...
    %PY% -m pip install --disable-pip-version-check -q -r apps\studyapp\requirements.txt
    if errorlevel 1 (
        echo Package installation failed. Run: %PY% -m pip install -r apps\studyapp\requirements.txt
        pause
        exit /b 1
    )
)

start "Study App" /min cmd /c "%PY% -m apps.studyapp app %* || pause"
endlocal
