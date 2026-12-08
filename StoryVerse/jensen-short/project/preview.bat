@echo off
rem Opens Remotion Studio in your browser to scrub through the short before rendering
cd /d "%~dp0"
if not exist node_modules call npm install
call npx remotion studio src/index.ts
