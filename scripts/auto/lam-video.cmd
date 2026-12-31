@echo off
rem Chay tu dong: Claude Code lam 1 video meo in 3D cho BASA3D qua LumReels.
rem Doi chu de/mau/thoi luong o dong "claude -p" ben duoi.
chcp 65001 >nul
cd /d E:\AOO\BaSaSocial
if not exist logs mkdir logs
echo ===== %date% %time% ===== >> logs\video-auto.log
claude -p "Dung skill basa3d-video: lam 1 video chu de 'meo in 3D', mau 011 giay cat dan, 25 giay (20 giay noi dung + 5 giay ket), lam theo muc 'Bai hoc tu chu shop' trong skill. Chay het quy trinh, khong hoi lai. Video de o trang thai cho chu shop duyet." --allowedTools "mcp__lumreels,Read,Edit,Write" >> logs\video-auto.log 2>&1
