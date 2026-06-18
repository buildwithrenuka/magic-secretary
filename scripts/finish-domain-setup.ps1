# Waits for magicsecretary.online DNS on Cloudflare, then connects Worker + deploys.
# Run after Hostinger nameservers are set to Cloudflare (ace + keira).

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

$ZoneName = "magicsecretary.online"
$WorkerName = "magic-secretary"
$AccountId = "0ece904dd58fbed53c8e434c8b1be2f2"
$AppUrl = "https://magicsecretary.online"
$CfNs = @("ace.ns.cloudflare.com", "keira.ns.cloudflare.com")

$config = "C:\Users\Renuk\AppData\Roaming\xdg.config\.wrangler\config\default.toml"
if (-not (Test-Path $config)) { throw "Wrangler not logged in. Run: npx wrangler login" }
$token = (Get-Content $config | Where-Object { $_ -match '^oauth_token' }) -replace 'oauth_token = "','' -replace '"$',''

function Invoke-CfApi($Method, $Uri, $Body = $null) {
    $args = @("-s", "-X", $Method, $Uri, "-H", "Authorization: Bearer $token", "-H", "Content-Type: application/json")
    if ($Body) { $args += @("-d", ($Body | ConvertTo-Json -Compress)) }
    $raw = & curl.exe @args
    if (-not $raw) { throw "Empty Cloudflare API response for $Uri" }
    return $raw | ConvertFrom-Json
}

Write-Host "`n=== Magic Secretary: domain auto-setup ===" -ForegroundColor Cyan
Write-Host "Cloudflare zone: $ZoneName"
Write-Host "Required nameservers at Hostinger:" -ForegroundColor Yellow
$CfNs | ForEach-Object { Write-Host "  $_" }

$maxWaitMin = 180
$intervalSec = 60
$elapsed = 0

while ($true) {
    $zoneResp = Invoke-CfApi GET "https://api.cloudflare.com/client/v4/zones?name=$ZoneName"
    $zone = $zoneResp.result | Select-Object -First 1
    if (-not $zone) { throw "Zone $ZoneName not found in Cloudflare. Add it in the dashboard first." }

    $nsLookup = cmd /c "nslookup -type=NS $ZoneName 8.8.8.8 2>nul"
    $ns = ($nsLookup | Select-String "nameserver") -join " "
    Write-Host "`n[$([DateTime]::Now.ToString('HH:mm:ss'))] Zone status: $($zone.status) | Public NS: $ns"

    if ($zone.status -eq "active") {
        Write-Host "DNS active on Cloudflare." -ForegroundColor Green
        break
    }

    if ($elapsed -ge $maxWaitMin) {
        throw "Timed out after ${maxWaitMin}m. Set Hostinger nameservers to ace + keira, then re-run this script."
    }

    Write-Host "Waiting ${intervalSec}s (set nameservers at Hostinger if you have not yet)..." -ForegroundColor DarkYellow
    Start-Sleep -Seconds $intervalSec
    $elapsed += [math]::Round($intervalSec / 60, 1)
}

$zoneId = $zone.id
foreach ($host in @($ZoneName, "www.$ZoneName")) {
    $existing = Invoke-CfApi GET "https://api.cloudflare.com/client/v4/accounts/$AccountId/workers/domains"
    $hit = $existing.result | Where-Object { $_.hostname -eq $host }
    if ($hit) {
        Write-Host "Custom domain already attached: $host" -ForegroundColor DarkGray
        continue
    }
    Write-Host "Attaching Worker domain: $host" -ForegroundColor Cyan
    $body = @{
        hostname = $host
        service = $WorkerName
        environment = "production"
        zone_id = $zoneId
    }
    $add = Invoke-CfApi POST "https://api.cloudflare.com/client/v4/accounts/$AccountId/workers/domains" $body
    if (-not $add.success) {
        throw "Failed to attach $host : $($add.errors | ConvertTo-Json -Compress)"
    }
}

# Enable routes in wrangler.jsonc
$wrangler = Join-Path $Root "wrangler.jsonc"
$oldRoutes = @'
	// Enable after magicsecretary.online nameservers point to Cloudflare:
	// "routes": [
	// 	{ "pattern": "magicsecretary.online", "custom_domain": true },
	// 	{ "pattern": "www.magicsecretary.online", "custom_domain": true }
	// ]
'@
$newRoutes = @'
	"routes": [
		{ "pattern": "magicsecretary.online", "custom_domain": true },
		{ "pattern": "www.magicsecretary.online", "custom_domain": true }
	]
'@
$content = Get-Content $wrangler -Raw
if ($content -like "*// Enable after magicsecretary.online*") {
    $content = $content.Replace($oldRoutes, $newRoutes)
    Set-Content -Path $wrangler -Value $content.TrimEnd() -NoNewline
    Write-Host "Updated wrangler.jsonc with custom domain routes." -ForegroundColor Green
}

# Production URL secret + deploy
Write-Host "Setting NEXT_PUBLIC_APP_URL=$AppUrl" -ForegroundColor Cyan
$AppUrl | npx wrangler secret put NEXT_PUBLIC_APP_URL
if ($LASTEXITCODE -ne 0) { throw "wrangler secret put failed" }

Write-Host "Deploying..." -ForegroundColor Cyan
npm run deploy
if ($LASTEXITCODE -ne 0) { throw "deploy failed" }

Write-Host "`n=== Done ===" -ForegroundColor Green
Write-Host "App: $AppUrl"
Write-Host "Google Search Console: add property $AppUrl -> HTML tag verify"
Write-Host "OAuth redirect: $AppUrl/api/connect/callback"
