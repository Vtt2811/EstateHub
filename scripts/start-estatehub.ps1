# EstateHub - Single Window PowerShell Launcher
# All 4 services run in background — only ONE terminal window stays open.

$projectDir = Split-Path -Parent $PSScriptRoot
$Host.UI.RawUI.WindowTitle = "EstateHub - All Services"

Write-Host ""
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "          EstateHub - Unified Launcher" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""

# ── 1. Start MongoDB Replica Set (hidden window) ──
Write-Host "[1/4] Starting MongoDB Replica Set (port 27018)..." -ForegroundColor Yellow
$mongod = Start-Process -FilePath "C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe" `
    -ArgumentList "--dbpath `"$projectDir\.mongo_data`" --port 27018 --replSet rs0 --bind_ip 127.0.0.1" `
    -WindowStyle Hidden -PassThru
Write-Host "      [OK] MongoDB started (PID: $($mongod.Id))" -ForegroundColor Green

Start-Sleep -Seconds 3

# ── 2. Start API Backend (hidden window) ──
Write-Host "[2/4] Starting API Backend (port 8800)..." -ForegroundColor Yellow
$api = Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/c cd /d `"$projectDir\api`" && npm run dev" `
    -WindowStyle Hidden -PassThru
Write-Host "      [OK] API server started (PID: $($api.Id))" -ForegroundColor Green

# ── 3. Start Socket Server (hidden window) ──
Write-Host "[3/4] Starting Socket Server (port 4000)..." -ForegroundColor Yellow
$socket = Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/c cd /d `"$projectDir\socket`" && npm start" `
    -WindowStyle Hidden -PassThru
Write-Host "      [OK] Socket server started (PID: $($socket.Id))" -ForegroundColor Green

Start-Sleep -Seconds 2

# ── 4. Start Frontend Client (hidden window) ──
Write-Host "[4/4] Starting Frontend Client (port 5173)..." -ForegroundColor Yellow
$client = Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/c cd /d `"$projectDir\client`" && npm run dev" `
    -WindowStyle Hidden -PassThru
Write-Host "      [OK] Frontend client started (PID: $($client.Id))" -ForegroundColor Green

Write-Host ""
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "  All 4 EstateHub services are running!" -ForegroundColor Green
Write-Host ""
Write-Host "  MongoDB       :  127.0.0.1:27018" -ForegroundColor White
Write-Host "  API Server    :  http://localhost:8800" -ForegroundColor White
Write-Host "  Socket Server :  http://localhost:4000" -ForegroundColor White
Write-Host "  Frontend      :  http://localhost:5173" -ForegroundColor White
Write-Host ""
Write-Host "  Open your browser at: http://localhost:5173" -ForegroundColor Yellow
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press any key to STOP all services and exit..." -ForegroundColor Red
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# ── Cleanup: stop all spawned processes ──
Write-Host ""
Write-Host "Shutting down EstateHub services..." -ForegroundColor Yellow
$procIds = @($mongod.Id, $api.Id, $socket.Id, $client.Id)
foreach ($procId in $procIds) {
    try {
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
        Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -eq $procId } |
            ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    } catch {}
}
Stop-Process -Name "mongod" -Force -ErrorAction SilentlyContinue
Write-Host "All services stopped. Goodbye!" -ForegroundColor Green
Start-Sleep -Seconds 2
