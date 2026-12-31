@echo off
rem Dung tren may Windows (E:\AOO\BaSaSocial) de keo va render toan bo clip cua 1 kenh Faceless.
rem Cach dung:
rem   scripts\auto\render-channel.cmd su-viet-30s
rem   scripts\auto\render-channel.cmd what-if-30s
rem Luu y kenh tieng Anh (what-if-30s): cai giong Kokoro offline 1 lan: pip install kokoro soundfile
chcp 65001 >nul
setlocal enabledelayedexpansion
set "CH=%~1"
if "%CH%"=="" (
  echo Cach dung: scripts\auto\render-channel.cmd ^<channel-slug^>
  echo Vi du: su-viet-30s ^| what-if-30s ^| con-so-biet-noi ^| tin-nhan-dem
  exit /b 1
)

cd /d E:\AOO\BaSaSocial
echo === 1. Keo nguon moi nhat va import kenh %CH% ===
git pull --no-rebase origin dev
node scripts\sync-clips.mjs import --channel %CH%
node scripts\sync-clips.mjs status --channel %CH%

if not exist "videos\%CH%" mkdir "videos\%CH%"

echo.
echo === 2. Render cac clip cua kenh %CH% ===
for /f "usebackq tokens=1,2 delims=|" %%A in (`node -e "const fs=require('fs'),p=require('path');const ch=process.argv[1];for(const d of fs.readdirSync('clips').sort()){const bp=p.join('clips',d,'brief.json');if(!fs.existsSync(bp))continue;const b=JSON.parse(fs.readFileSync(bp,'utf8'));if(b.channel===ch){const ep=String(b.episode||'00').padStart(2,'0');console.log(d+'|'+ch+'-ep'+ep+'.mp4');}}" "%CH%"`) do (
  echo --- Rendering %%B ^(%%A^) ---
  pushd lumreels
  node cli.mjs render %%A --quality delivery
  if exist "jobs\%%A\out.mp4" (
    copy /Y "jobs\%%A\out.mp4" "..\videos\%CH%\%%B" >nul
    echo [OK] ..\videos\%CH%\%%B
  ) else (
    echo [LOI] Khong thay jobs\%%A\out.mp4
  )
  findstr /I /C:"lấn sang" "jobs\%%A\log.txt" >nul 2>&1 && echo [CANH BAO] Co dong lan sang cau sau trong jobs\%%A\log.txt
  popd
)

echo.
echo === XONG kenh %CH%! Video nam tai videos\%CH%\ ===
pause
