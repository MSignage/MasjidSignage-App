@echo off
setlocal
cd /d "%~dp0"
call npm install
if errorlevel 1 goto :error
call npm run build
if errorlevel 1 goto :error

echo.
echo Production build created in the dist folder.
pause
exit /b 0

:error
echo.
echo Build failed. Review the error shown above.
pause
exit /b 1
