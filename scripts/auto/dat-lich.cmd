@echo off
rem Bam dup 1 lan de dat lich: Thu 2, 4, 6 luc 06:41 sang tu lam video.
rem Xoa lich: schtasks /Delete /TN "BASA3D video tu dong" /F
schtasks /Create /TN "BASA3D video tu dong" /SC WEEKLY /D MON,WED,FRI /ST 06:41 /F /TR "\"E:\AOO\BaSaSocial\scripts\auto\lam-video.cmd\""
echo.
echo Xong. Kiem tra trong Task Scheduler, muc "BASA3D video tu dong".
pause
