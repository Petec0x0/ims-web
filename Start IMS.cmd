@echo off
rem Double-click this file to start IMS. Keep the window open while you use it.
title IMS - keep this window open (close it to stop IMS)
cd /d "%~dp0"
if not exist "node\node.exe" (
  echo Node.js was not found in the "node" folder next to this file.
  pause
  exit /b 1
)
"node\node.exe" launcher.js
if errorlevel 1 pause
