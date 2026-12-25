@echo off
setlocal
cd /d "%~dp0"
title DayMark
curl.exe --noproxy "*" --max-time 3 -fs http://127.0.0.1:5173/ | findstr /C:"<title>DayMark" >nul
if not errorlevel 1 (
  start "" "http://127.0.0.1:5173/"
  exit /b 0
)
echo DayMark - keep this window open while editing.
call npm.cmd run dev -- --open
if errorlevel 1 (
  echo Could not start DayMark. You can open DayMark.html offline.
  pause
)
