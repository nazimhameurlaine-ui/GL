$ErrorActionPreference = "Stop"

$rootDir = $PSScriptRoot
$backendDir = Join-Path $rootDir "backend"
$frontendDir = Join-Path $rootDir "frontend"
$backendUrl = "http://127.0.0.1:8000"
$frontendUrl = "http://127.0.0.1:5173"
$python = Join-Path $backendDir ".venv\Scripts\python.exe"
$backendProcess = $null
$frontendProcess = $null

function Test-PortInUse([int]$Port) {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
    try {
        $listener.Start()
        return $false
    }
    catch {
        return $true
    }
    finally {
        $listener.Stop()
    }
}

function Test-HttpReady([string]$Url) {
    try {
        Invoke-WebRequest -Uri $Url -TimeoutSec 2 -UseBasicParsing | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

function Stop-ServerProcess($Process) {
    if ($null -ne $Process -and -not $Process.HasExited) {
        & taskkill.exe /PID $Process.Id /T /F *> $null
    }
}

if (-not (Test-Path $python)) {
    throw "Backend environment not found at '$python'. Complete the project setup first."
}
if (-not (Test-Path (Join-Path $backendDir ".env"))) {
    throw "Backend configuration not found at 'backend\.env'. Complete the project setup first."
}
if (-not (Test-Path (Join-Path $frontendDir "node_modules"))) {
    throw "Frontend dependencies not found. Complete the project setup first."
}

$npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
if ($null -eq $npmCommand) {
    throw "npm.cmd was not found. Install Node.js and complete the project setup first."
}
if ([string]::IsNullOrWhiteSpace($env:ComSpec)) {
    throw "Could not locate cmd.exe, which is required to launch npm.cmd."
}

foreach ($port in @(8000, 5173)) {
    if (Test-PortInUse $port) {
        throw "Port $port is already in use. Stop the existing process and rerun this script."
    }
}

try {
    Write-Host "Starting backend at $backendUrl..."
    $backendProcess = Start-Process -FilePath $python `
        -ArgumentList @("-m", "uvicorn", "app.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000") `
        -WorkingDirectory $backendDir -NoNewWindow -PassThru

    Write-Host "Starting frontend at $frontendUrl..."
    $frontendProcess = Start-Process -FilePath $env:ComSpec `
        -ArgumentList @("/d", "/c", "npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort") `
        -WorkingDirectory $frontendDir -NoNewWindow -PassThru

    $ready = $false
    $deadline = [DateTime]::UtcNow.AddSeconds(30)
    while ([DateTime]::UtcNow -lt $deadline) {
        if ($backendProcess.HasExited) {
            throw "Backend stopped during startup (exit code $($backendProcess.ExitCode))."
        }
        if ($frontendProcess.HasExited) {
            throw "Frontend stopped during startup (exit code $($frontendProcess.ExitCode))."
        }
        if ((Test-HttpReady "$backendUrl/health") -and (Test-HttpReady $frontendUrl)) {
            $ready = $true
            break
        }
        Start-Sleep -Milliseconds 500
    }

    if (-not $ready) {
        throw "Servers did not become ready in time. Check the startup output above."
    }

    Write-Host "Both servers are ready. Opening $frontendUrl"
    Start-Process $frontendUrl
    Write-Host "Press Ctrl+C to stop both servers."

    while (-not $backendProcess.HasExited -and -not $frontendProcess.HasExited) {
        Start-Sleep -Seconds 1
    }
    if ($backendProcess.HasExited -or $frontendProcess.HasExited) {
        Write-Host "A server stopped; shutting down the other."
    }
}
finally {
    Stop-ServerProcess $frontendProcess
    Stop-ServerProcess $backendProcess
}
