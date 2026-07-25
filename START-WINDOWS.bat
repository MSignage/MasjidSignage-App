@echo off
setlocal
cd /d "%~dp0"

echo Closing any older Prayer Signage server on port 5173...
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":5173" ^| findstr "LISTENING"') do taskkill /PID %%P /F >nul 2>&1

echo Installing project dependencies...
call npm install
if errorlevel 1 goto :error

echo.
echo Starting Prayer Signage v18 at http://localhost:5173
echo The browser will open automatically. Use Ctrl+C here to stop the server.
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:5173"
call npm run dev
exit /b 0

:error
echo.
echo Unable to start the project. Confirm Node.js 18 or newer is installed.
pause
exit /b 1
