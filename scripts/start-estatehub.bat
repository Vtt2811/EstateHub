@echo off
title EstateHub - All Services
color 0A

for %%I in ("%~dp0..") do set "PROJECT_DIR=%%~fI"

echo ====================================================
echo           EstateHub - Unified Launcher
echo ====================================================
echo.

:: ── 1. Start MongoDB in the background (hidden window) ──
echo [1/4] Starting MongoDB Replica Set (port 27018)...
start /B /MIN "" "C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe" --dbpath "%PROJECT_DIR%\.mongo_data" --port 27018 --replSet rs0 --bind_ip 127.0.0.1 >nul 2>&1
echo       [OK] MongoDB started in background.

timeout /t 3 /nobreak >nul

:: ── 2. Start API Backend in the background ──
echo [2/4] Starting API Backend (port 8800)...
start /B /MIN "" cmd /c "cd /d "%PROJECT_DIR%\api" && npm run dev >nul 2>&1"
echo       [OK] API server started in background.

:: ── 3. Start Socket Server in the background ──
echo [3/4] Starting Socket Server (port 4000)...
start /B /MIN "" cmd /c "cd /d "%PROJECT_DIR%\socket" && npm start >nul 2>&1"
echo       [OK] Socket server started in background.

timeout /t 2 /nobreak >nul

:: ── 4. Start React Frontend Client in the background ──
echo [4/4] Starting Frontend Client (port 5173)...
start /B /MIN "" cmd /c "cd /d "%PROJECT_DIR%\client" && npm run dev >nul 2>&1"
echo       [OK] Frontend client started in background.

echo.
echo ====================================================
echo   All 4 EstateHub services are running!
echo.
echo   MongoDB      :  127.0.0.1:27018
echo   API Server   :  http://localhost:8800
echo   Socket Server:  http://localhost:4000
echo   Frontend     :  http://localhost:5173
echo.
echo   Open your browser at: http://localhost:5173
echo ====================================================
echo.
echo Press any key to STOP all services and exit...
pause >nul

echo.
echo Shutting down EstateHub services...
taskkill /F /IM mongod.exe >nul 2>&1
taskkill /F /IM node.exe >nul 2>&1
echo All services stopped. Goodbye!
timeout /t 2 /nobreak >nul
