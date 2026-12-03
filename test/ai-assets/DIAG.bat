@echo off
set "BASH="
if exist "C:\Program Files\Git\bin\bash.exe" set "BASH=C:\Program Files\Git\bin\bash.exe"
if not defined BASH if exist "%LOCALAPPDATA%\Programs\Git\bin\bash.exe" set "BASH=%LOCALAPPDATA%\Programs\Git\bin\bash.exe"
if not defined BASH (echo Khong tim thay Git Bash > "%~dp0..\..\assets\diag_log.txt" & echo Khong tim thay Git Bash & pause & exit /b 1)
echo Dang chan doan...
"%BASH%" -l "%~dp0diag.sh"
echo XONG. Xem assets\diag_log.txt
pause
