@echo off
rem Chay tu dong: Claude Code lam 1 video meo in 3D cho BASA3D qua LumReels.
rem Doi chu de/mau/thoi luong o dong "claude -p" ben duoi.
chcp 65001 >nul
cd /d E:\AOO\BaSaSocial
if not exist logs mkdir logs
echo ===== %date% %time% ===== >> logs\video-auto.log
claude -p "Dung skill basa3d-video: lam 1 video chu de 'meo in 3D', mau 011, 20 giay. Chay het quy trinh, khong hoi lai." --allowedTools "mcp__lumreels,Read,Edit,Write" >> logs\video-auto.log 2>&1
