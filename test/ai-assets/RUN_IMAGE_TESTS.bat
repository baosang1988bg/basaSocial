@echo off
set "BASH="
if exist "C:\Program Files\Git\bin\bash.exe" set "BASH=C:\Program Files\Git\bin\bash.exe"
if not defined BASH if exist "%LOCALAPPDATA%\Programs\Git\bin\bash.exe" set "BASH=%LOCALAPPDATA%\Programs\Git\bin\bash.exe"
if not defined BASH (echo Khong tim thay Git Bash > "%~dp0..\..\assets\test_log.txt" & echo Khong tim thay Git Bash & pause & exit /b 1)
echo Dang chay Test 2-5 (moi anh 4-6 phut, chay song song)...
"%BASH%" -l "%~dp0run_image_tests.sh"
echo XONG. Xem assets\test_log.txt
pause
