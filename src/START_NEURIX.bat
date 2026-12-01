@echo off
setlocal
cd /d "%~dp0"
rem Start the local server only when its health endpoint is not responding.
curl.exe -fsS http://127.0.0.1:8765/health >nul 2>&1
if errorlevel 1 start "NEURIX Server" /min node server.js
rem Wait briefly for the server before opening both pages.
for /l %%i in (1,1,15) do (
  curl.exe -fsS http://127.0.0.1:8765/health >nul 2>&1
  if not errorlevel 1 goto :ready
  timeout /t 1 /nobreak >nul
)
:ready
start "" http://127.0.0.1:8765
start "" https://chatgpt.com
endlocal

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]