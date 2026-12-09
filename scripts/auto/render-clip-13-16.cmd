@echo off
rem Chay tren may Windows (E:\AOO\BaSaSocial) de keo nguon Clip 13-16 tu git,
rem import vao lumreels/jobs va render ban phat hanh (delivery) co giong VieNeu (Truc Ly / Hai Dang).
chcp 65001 >nul
cd /d E:\AOO\BaSaSocial

echo === 1. Keo nguon moi nhat va import clips ===
git pull --no-rebase origin dev
node scripts\sync-clips.mjs import
node scripts\sync-clips.mjs status --channel basa3d

echo === 2. Render Clip 13 -> Clip 16 (giong VieNeu, chat luong delivery) ===
cd lumreels
call :render_one 261208085305-011-e46b BASA3D-13-bu-kich-thuoc-xy.mp4
call :render_one 261208085305-011-3765 BASA3D-14-giam-rac-nhua-ams.mp4
call :render_one 261208085305-011-a34e BASA3D-15-giau-seam-scarf-seam.mp4
call :render_one 261208085305-011-668c BASA3D-16-chon-co-dau-phun-thep-toi.mp4

echo.
echo === XONG! Kiem tra thu muc videos\ va log.txt cua tung job (khong co canh bao "lan sang cau sau"). ===
pause
goto :eof

:render_one
set "JOBID=%~1"
set "OUTNAME=%~2"
echo.
echo --- Rendering %OUTNAME% (%JOBID%) ---
node cli.mjs render %JOBID% --quality delivery
if exist "jobs\%JOBID%\out.mp4" (
  copy /Y "jobs\%JOBID%\out.mp4" "..\videos\%OUTNAME%" >nul
  echo [OK] ..\videos\%OUTNAME%
) else (
  echo [LOI] Khong thay jobs\%JOBID%\out.mp4
)
findstr /I /C:"lấn sang" "jobs\%JOBID%\log.txt" >nul 2>&1 && echo [CANH BAO] Co dong lan sang cau sau trong jobs\%JOBID%\log.txt
goto :eof
