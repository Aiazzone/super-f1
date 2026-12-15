@echo off
rem Super F1 - starts the server for local network (LAN) games and opens the game, ready to create a match
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (py -3 server\server.py --open %*) else (python server\server.py --open %*)
pause
