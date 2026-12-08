@echo off
rem The Wrong School V3 (P3 lighting + modular character system) - final 2K render (1440x2560, 30 fps, with the sound mix). Log: out\render-log.txt
cd /d "%~dp0"
where node >/dev/null 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing packages - first run only, takes a few minutes...
  call npm install
)
if not exist out mkdir out
set REMOTION_TMP=%~dp0out\remotion-tmp
if not exist "%REMOTION_TMP%" mkdir "%REMOTION_TMP%"
set TEMP=%REMOTION_TMP%
set TMP=%REMOTION_TMP%
rem trust the Windows certificate store (antivirus / network HTTPS inspection) when downloading the render browser
set NODE_OPTIONS=--use-system-ca
echo Rendering... progress is written to out\render-log.txt
rem use the Chrome already installed on this PC (the headless-shell download fails certificate checks here)
set CHROME=
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
set BROWSER=
if defined CHROME set BROWSER=--browser-executable="%CHROME%" --chrome-mode=chrome-for-testing
echo Browser: %CHROME%
call npx remotion render src/index.ts SchoolShort out\the-wrong-school-v3.mp4 --codec h264 --crf 16 --scale 1.3333333333333333 --gl angle --concurrency 2 %BROWSER% > out\render-log.txt 2>&1
echo.
if exist out\the-wrong-school-v3.mp4 (
  echo DONE: %~dp0out\the-wrong-school-v3.mp4
) else (
  echo RENDER FAILED - see out\render-log.txt
  type out\render-log.txt
)
pause
