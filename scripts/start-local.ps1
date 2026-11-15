# Start NEXUS on this PC: backend (port 8000), frontend (port 5173) and, when
# .env.runner exists, the local runner. Each part opens in its own window;
# close a window to stop that part.
#
#   powershell -ExecutionPolicy Bypass -File scripts\start-local.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$python = Join-Path $root ".venv\Scripts\python.exe"
if (-not (Test-Path $python)) { throw "Python environment not found at $python. Run the setup steps in README.md first." }

function Test-Port([int]$port) {
    # Vite listens on IPv6 loopback only, uvicorn on IPv4, so try both.
    foreach ($address in "127.0.0.1", "::1") {
        try { $c = New-Object Net.Sockets.TcpClient ([Net.IPAddress]::Parse($address).AddressFamily); $c.Connect($address, $port); $c.Close(); return $true } catch { }
    }
    return $false
}

if (Test-Port 8000) {
    Write-Host "Backend already running on port 8000."
} else {
    Start-Process powershell -WorkingDirectory $root -ArgumentList "-NoExit", "-Command", "& '$python' -m uvicorn backend.main:app --host 127.0.0.1 --port 8000"
    Write-Host "Starting backend..."
}

if (Test-Port 5173) {
    Write-Host "Frontend already running on port 5173."
} else {
    Start-Process powershell -WorkingDirectory (Join-Path $root "frontend") -ArgumentList "-NoExit", "-Command", "`$env:VITE_API_URL='http://127.0.0.1:8000'; npx vite --port 5173 --strictPort"
    Write-Host "Starting frontend..."
}

$runnerEnv = Join-Path $root ".env.runner"
if (Test-Path $runnerEnv) {
    $running = Get-CimInstance Win32_Process -Filter "Name = 'python.exe'" | Where-Object { $_.CommandLine -like "*nexus_runner.py*" }
    if ($running) {
        Write-Host "Local runner already running."
    } else {
        # Wait for the backend so the runner's first poll succeeds.
        for ($i = 0; $i -lt 40 -and -not (Test-Port 8000); $i++) { Start-Sleep -Milliseconds 500 }
        $load = "Get-Content '$runnerEnv' | Where-Object { `$_ -match '^[A-Z_]+=' } | ForEach-Object { `$n, `$v = `$_ -split '=', 2; Set-Item -Path ('Env:' + `$n) -Value `$v }"
        Start-Process powershell -WorkingDirectory $root -ArgumentList "-NoExit", "-Command", "$load; & '$python' scripts\nexus_runner.py"
        Write-Host "Starting local runner..."
    }
} else {
    Write-Host "No .env.runner file, so the local runner was not started. Pair a machine on the Local runner page first."
}

Write-Host ""
Write-Host "NEXUS: http://localhost:5173/"
