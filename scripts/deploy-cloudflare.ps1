# Deploy magic-secretary to Cloudflare Workers (OpenNext).
# Prerequisites: npm install, .env filled in, wrangler logged in.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

Write-Host "`n=== Cloudflare deploy: magic-secretary ===`n" -ForegroundColor Cyan

# 1. Auth
$prevEap = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$whoami = npx wrangler whoami 2>&1 | Out-String
$whoamiExit = $LASTEXITCODE
$ErrorActionPreference = $prevEap
if ($whoamiExit -ne 0 -or $whoami -match "not authenticated") {
    Write-Host "Not logged in to Cloudflare. Opening browser for OAuth..." -ForegroundColor Yellow
    npx wrangler login
    if ($LASTEXITCODE -ne 0) { throw "wrangler login failed" }
}

Write-Host "Authenticated:" -ForegroundColor Green
$ErrorActionPreference = 'Continue'
npx wrangler whoami 2>&1 | Out-Host
$ErrorActionPreference = $prevEap

# 2. Sync secrets from .env (non-empty keys only)
$envFile = Join-Path $Root ".env"
if (-not (Test-Path $envFile)) {
    throw ".env not found. Copy .env.example and fill in values first."
}

# DATABASE_URL is for local dev only — production uses the HYPERDRIVE binding in wrangler.jsonc.
$secretKeys = @(
    "CORSAIR_KEK", "OPENAI_API_KEY",
    "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "NEXT_PUBLIC_APP_URL",
    "GMAIL_PUBSUB_TOPIC", "CRON_SECRET", "ADMIN_SECRET",
    "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM_NUMBER",
    "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"
)

$lines = Get-Content $envFile
$bulk = [System.Collections.Generic.List[string]]::new()
foreach ($line in $lines) {
    if ($line -match '^\s*#' -or $line -match '^\s*$') { continue }
    if ($line -notmatch '^([A-Za-z_][A-Za-z0-9_]*)=(.*)$') { continue }
    $key = $Matches[1]
    $val = $Matches[2].Trim().Trim('"').Trim("'")
    if ($secretKeys -notcontains $key) { continue }
    if ([string]::IsNullOrWhiteSpace($val)) { continue }
    $bulk.Add("$key=$val")
}

if ($bulk.Count -eq 0) {
    Write-Host "No secrets to upload from .env (check required keys)." -ForegroundColor Yellow
} else {
    $tmp = Join-Path $env:TEMP "magic-secretary-cf-secrets.env"
    $bulk | Set-Content -Path $tmp -Encoding utf8
    Write-Host "Uploading $($bulk.Count) secrets to Cloudflare Workers..." -ForegroundColor Cyan
    $ErrorActionPreference = 'Continue'
    npx wrangler secret bulk $tmp 2>&1 | Out-Host
    $bulkExit = $LASTEXITCODE
    $ErrorActionPreference = $prevEap
    Remove-Item $tmp -Force -ErrorAction SilentlyContinue
    if ($bulkExit -ne 0) { throw "wrangler secret bulk failed" }
    Write-Host "Secrets uploaded." -ForegroundColor Green
}

# 3. Deploy
Write-Host "`nBuilding and deploying..." -ForegroundColor Cyan

# OpenNext deletes .open-next before each build. On Windows, a running `next dev`
# (or a stale handle) leaves EPERM — stop port 3000 and remove the folder first.
$on3000 = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($on3000) {
    $pids = $on3000.OwningProcess | Sort-Object -Unique
    Write-Host "Stopping dev server on port 3000 (PID: $($pids -join ', '))..." -ForegroundColor Yellow
    foreach ($procId in $pids) {
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep -Seconds 2
}

foreach ($dir in @('.open-next', '.next')) {
    if (-not (Test-Path $dir)) { continue }
    Write-Host "Removing $dir ..." -ForegroundColor DarkGray
    Remove-Item -Recurse -Force $dir -ErrorAction SilentlyContinue
    if (Test-Path $dir) {
        cmd /c "rmdir /s /q $dir" 2>$null
    }
    if (Test-Path $dir) {
        throw "Cannot remove $dir (file locked). Close Next.js/dev servers and retry."
    }
}

$dbUrl = ($lines | ForEach-Object {
    if ($_ -match '^DATABASE_URL=(.*)$') { $Matches[1].Trim().Trim('"').Trim("'") }
} | Where-Object { $_ } | Select-Object -First 1)
if ($dbUrl) {
    $env:CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE = $dbUrl
}
$ErrorActionPreference = 'Continue'
npm run deploy 2>&1 | Out-Host
$deployExit = $LASTEXITCODE
$ErrorActionPreference = $prevEap
if ($deployExit -ne 0) { throw "deploy failed" }

Write-Host "`n=== Deploy complete ===" -ForegroundColor Green
Write-Host "Worker URL: https://magic-secretary.<your-subdomain>.workers.dev"
Write-Host "Set NEXT_PUBLIC_APP_URL to that URL and re-run this script if OAuth redirects fail."
Write-Host "Google OAuth redirect: {APP_URL}/api/connect/callback"
