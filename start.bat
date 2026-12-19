@echo off
cd /d "%~dp0"
call npm install || goto err
call npm run dev
:err
echo.
echo Xatolik chiqdi bo^lsa, yuqoridagi matnni nusxalab yuboring.
pause
