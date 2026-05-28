@echo off
echo ========================================================
echo   KHOI DONG HE THONG QUAN LY CA PHE (THE BREW HOUSE)
echo ========================================================
echo.
echo Dang khoi dong Server Node.js...
echo.

:: Mở trang web trên trình duyệt mặc định sau 2 giây
start "" "http://localhost:3000"
start "" "http://localhost:3000/admin"

:: Chạy server
node server.js

pause
