$ErrorActionPreference = "Stop"

$rootDir = $PSScriptRoot
$backendDir = Join-Path $rootDir "backend"
$frontendDir = Join-Path $rootDir "frontend"
$backendEnv = Join-Path $backendDir ".env"
$frontendEnv = Join-Path $frontendDir ".env"

$uvCommand = Get-Command uv -ErrorAction SilentlyContinue
if ($null -eq $uvCommand) {
    throw "uv is required. Install it from https://docs.astral.sh/uv/ and rerun this script."
}

$npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
if ($null -eq $npmCommand) {
    $npmCommand = Get-Command npm -ErrorAction SilentlyContinue
}
if ($null -eq $npmCommand) {
    throw "Node.js and npm are required. Install Node.js LTS and rerun this script."
}

if (-not (Test-Path $backendEnv)) {
    Copy-Item (Join-Path $backendDir ".env.example") $backendEnv
    Write-Host "Created backend\.env from the example."
}
if (-not (Test-Path $frontendEnv)) {
    Copy-Item (Join-Path $frontendDir ".env.example") $frontendEnv
    Write-Host "Created frontend\.env from the example."
}

Write-Host "Installing backend dependencies..."
Push-Location $backendDir
try {
    & $uvCommand.Source sync --locked
    if ($LASTEXITCODE -ne 0) {
        throw "Backend dependency installation failed (exit code $LASTEXITCODE)."
    }
}
finally {
    Pop-Location
}

Write-Host "Installing frontend dependencies..."
Push-Location $frontendDir
try {
    & $npmCommand.Source ci
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend dependency installation failed (exit code $LASTEXITCODE)."
    }
}
finally {
    Pop-Location
}

$passwordCheck = @'
from app.core.config import get_settings

settings = get_settings()
roles = ("shopper", "vendor", "driver", "warehouse", "stock_manager", "admin")
missing = [
    f"DEMO_{role.upper()}_PASSWORD"
    for role in roles
    if getattr(settings, f"demo_{role}_password") is None
    or not getattr(settings, f"demo_{role}_password").get_secret_value()
]
if missing:
    print("Set non-empty values for: " + ", ".join(missing) + " in backend/.env")
    raise SystemExit(1)
'@

Write-Host "Checking demo account passwords..."
Push-Location $backendDir
try {
    & $uvCommand.Source run python -c $passwordCheck
    if ($LASTEXITCODE -ne 0) {
        throw "Set all six demo account passwords in backend\.env, then rerun this script."
    }

    Write-Host "Applying database migrations..."
    & $uvCommand.Source run alembic upgrade head
    if ($LASTEXITCODE -ne 0) {
        throw "Database migrations failed (exit code $LASTEXITCODE)."
    }

    $catalogCheck = @'
from sqlalchemy import func, select
from app.db.session import SessionLocal
from app.models import Product

with SessionLocal() as session:
    print("1" if session.scalar(select(func.count()).select_from(Product)) else "0")
'@
    $catalogExists = & $uvCommand.Source run python -c $catalogCheck
    if ($LASTEXITCODE -ne 0) {
        throw "Could not check the development catalog (exit code $LASTEXITCODE)."
    }

    if (($catalogExists -join "").Trim() -eq "1") {
        Write-Host "Development catalog already exists; leaving its data unchanged."
    }
    else {
        Write-Host "Seeding development accounts and catalog..."
        & $uvCommand.Source run python -m scripts.seed
        if ($LASTEXITCODE -ne 0) {
            throw "Seeding development data failed (exit code $LASTEXITCODE)."
        }
    }
}
finally {
    Pop-Location
}

Write-Host "Setup complete. Start the project with .\run.ps1."
