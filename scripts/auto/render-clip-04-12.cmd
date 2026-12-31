@echo off
rem Chay tren may Windows (E:\AOO\BaSaSocial) de keo nguon Clip 04-12 tu git,
rem import vao lumreels/jobs va render ban phat hanh (delivery) co giong VieNeu (Hai Dang / Truc Ly).
chcp 65001 >nul
cd /d E:\AOO\BaSaSocial

echo === 1. Keo nguon moi nhat va import clips ===
git pull --no-rebase origin dev
node scripts\sync-clips.mjs import
node scripts\sync-clips.mjs status

echo === 2. Render Clip 04 -> Clip 12 (giong VieNeu, chat luong delivery) ===
cd lumreels
call :render_one 261204071355-011-bca3 BASA3D-04-lop-dau-khong-bam.mp4
call :render_one 261204072130-011-bcdc BASA3D-05-chon-pla-petg-tpu.mp4
call :render_one 261204072130-011-8363 BASA3D-06-tac-dau-phun.mp4
call :render_one 261204072131-011-a798 BASA3D-07-tang-vo-hay-infill.mp4
call :render_one 261204072131-011-105e BASA3D-08-go-support-sach.mp4
call :render_one 261204072131-011-bcb9 BASA3D-09-sao-in-3d-lau.mp4
call :render_one 261204072131-011-b971 BASA3D-10-pla-trong-oto-nang.mp4
call :render_one 261204072132-011-8f83 BASA3D-11-son-do-in-3d.mp4
call :render_one 261204072133-011-dc40 BASA3D-12-dat-in-qua-tang.mp4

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
