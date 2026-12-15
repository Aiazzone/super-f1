@echo off
rem Super F1 - avvia il server per giocare in rete locale (LAN) e apre il gioco, pronto per creare la partita
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (py -3 server\server.py --open %*) else (python server\server.py --open %*)
pause
