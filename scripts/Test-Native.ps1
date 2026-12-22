# Run from the repository root after the Release build and npm ci.
param([switch]$Interactive, [switch]$UseCaddy)
$ErrorActionPreference = 'Stop'
$work = Join-Path $PWD ".local/run-$([guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Path $work | Out-Null
$data = Join-Path $work 'data'
$api = $web = $null
$started = $false
function Assert-ExitCode {
    if ($LASTEXITCODE) { throw "Exit code $LASTEXITCODE" }
}
function Wait-ForStatus([string]$Url) {
    foreach ($attempt in 1..40) {
        try {
            if ((Invoke-RestMethod $Url -TimeoutSec 3).status -eq 'ok') { return }
        } catch { Start-Sleep -Seconds 1 }
    }
    throw "Timeout $Url"
}
function Assert-ReadinessUnavailable {
    try {
        Invoke-WebRequest 'http://127.0.0.1:5080/api/health/ready' -UseBasicParsing -TimeoutSec 3 | Out-Null
    } catch {
        if ([int]$_.Exception.Response.StatusCode -eq 503) { return }
        throw
    }
    throw 'Readiness accepted an incomplete security schema'
}
try {
    foreach ($port in 55432,5080,5173) {
        if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains $port) {
            throw "Port $port is already in use"
        }
    }
    $postgresPassword = [guid]::NewGuid().ToString('N')
    $env:APP_DB_PASSWORD = [guid]::NewGuid().ToString('N')
    $env:PGPASSWORD = $postgresPassword
    $passwordFile = Join-Path $work 'init-password'
    try {
        [IO.File]::WriteAllText($passwordFile, $postgresPassword, [Text.Encoding]::ASCII)
        initdb.exe -D $data -U postgres -A scram-sha-256 "--pwfile=$passwordFile" -E UTF8 --locale=C
        Assert-ExitCode
    } finally { Remove-Item -LiteralPath $passwordFile -ErrorAction SilentlyContinue }
    $env:PGHOST = '127.0.0.1'
    $env:PGPORT = '55432'
    $env:PGUSER = 'postgres'
    $log = Join-Path $work 'postgres.log'
    pg_ctl.exe -D $data -l $log -o "-h 127.0.0.1 -p 55432" -w start
    Assert-ExitCode
    $started = $true
    createdb.exe saas
    Assert-ExitCode
    psql.exe -X -v ON_ERROR_STOP=1 -d saas -f infrastructure/database/init.sql
    Assert-ExitCode
    $restricted = psql.exe -X -d saas -Atc "SELECT NOT (rolsuper OR rolbypassrls OR rolcreatedb OR rolcreaterole) FROM pg_roles WHERE rolname='saas_app'"
    if ($restricted -ne 't') { throw 'Unexpected database privileges' }
    psql.exe -X -v ON_ERROR_STOP=1 -d saas -c 'CREATE TABLE probe(id integer); INSERT INTO probe VALUES (42);'
    Assert-ExitCode
    pg_ctl.exe -D $data -l $log -w restart
    Assert-ExitCode
    $value = psql.exe -X -d saas -Atc 'SELECT id FROM probe'
    if ($value -ne '42') { throw 'Persistence failed' }
    $env:ConnectionStrings__Database = "Host=127.0.0.1;Port=55432;Database=saas;Username=saas_app;Password=$env:APP_DB_PASSWORD;Timeout=3"
    $api = Start-Process dotnet.exe -ArgumentList 'SaaS.Api.dll','--urls','http://127.0.0.1:5080' -WorkingDirectory 'src/backend/SaaS.Api/bin/Release/net10.0' -WindowStyle Hidden -PassThru -RedirectStandardOutput "$work/api.log" -RedirectStandardError "$work/api-error.log"
    $env:ConnectionStrings__Database = $null
    Wait-ForStatus 'http://127.0.0.1:5080/api/health/live'
    Assert-ReadinessUnavailable
    psql.exe -X -v ON_ERROR_STOP=1 -d saas -f infrastructure/database/020-security.sql
    Assert-ExitCode
    Assert-ReadinessUnavailable
    psql.exe -X -v ON_ERROR_STOP=1 -d saas -f infrastructure/database/021-security-integrity.sql
    Assert-ExitCode
    psql.exe -X -v ON_ERROR_STOP=1 -d saas -f tests/Integration/tenant-integrity.sql
    Assert-ExitCode
    $env:APP_DB_PASSWORD = $env:PGPASSWORD = $null
    $env:PGUSER = $env:PGPORT = $env:PGHOST = $null
    Wait-ForStatus 'http://127.0.0.1:5080/api/health/ready'
    'PASS: Readiness returns 503 before 020 and 021, then 200. Tenant integrity checks passed.'
    if ($UseCaddy) {
        $env:LISTEN_ADDRESS = ':5173'
        $env:BIND_ADDRESS = '127.0.0.1'
        $env:API_ADDRESS = '127.0.0.1:5080'
        $env:WEB_ROOT = './dist'
        $web = Start-Process caddy.exe -ArgumentList 'run','--config','Caddyfile' -WorkingDirectory 'src/frontend' -WindowStyle Hidden -PassThru -RedirectStandardOutput "$work/web.log" -RedirectStandardError "$work/web-error.log"
    } else {
        $web = Start-Process node.exe -ArgumentList 'node_modules/vite/bin/vite.js' -WorkingDirectory 'src/frontend' -WindowStyle Hidden -PassThru -RedirectStandardOutput "$work/web.log" -RedirectStandardError "$work/web-error.log"
    }
    $env:WEB_URL = 'http://127.0.0.1:5173'
    Wait-ForStatus "$env:WEB_URL/api/health/live"
    node.exe src/frontend/smoke.mjs
    Assert-ExitCode
    'PASS: PostgreSQL restart, readiness, browser and recovery'
    if ($Interactive) { Read-Host "Open $env:WEB_URL and press Enter to stop" }
} finally {
    foreach ($process in $web,$api) {
        if ($process -and !$process.HasExited) { Stop-Process -Id $process.Id }
    }
    if ($started) { pg_ctl.exe -D $data -w stop }
}
