# Dedicated disposable Compose project. Requires ports 8080, 8443 and 8025 to be free.
$ErrorActionPreference = 'Stop'
$project = 'phase2' + [guid]::NewGuid().ToString('N')
function Invoke-Stack {
    & docker compose --profile mail -p $project @args
    if ($LASTEXITCODE) { throw "Docker Compose failed ($LASTEXITCODE)" }
}
function Wait-Ready {
    foreach ($attempt in 1..60) {
        try {
            $response = Invoke-RestMethod 'http://127.0.0.1:8080/api/health/ready' -TimeoutSec 4
            if ($response.status -eq 'ok') { return }
        } catch { Start-Sleep -Seconds 1 }
    }
    throw 'API unavailable'
}
Invoke-Stack config --quiet
try {
    Invoke-Stack up -d --build --wait
    Wait-Ready
    Invoke-Stack exec -T postgres psql -U postgres -d saas -v ON_ERROR_STOP=1 -c 'CREATE TABLE probe(id int); INSERT INTO probe VALUES (42);'
    $before = Invoke-Stack ps -q postgres
    Invoke-Stack up -d --force-recreate --no-deps --wait postgres
    $after = Invoke-Stack ps -q postgres
    if (!$before -or !$after -or $before -eq $after) { throw 'Postgres was not recreated' }
    Wait-Ready
    $value = Invoke-Stack exec -T postgres psql -U postgres -d saas -Atc 'SELECT id FROM probe'
    if ($value -ne '42') { throw 'Persistence failed' }
    Write-Host "Postgres $before -> $after, probe=42"
    $env:WEB_URL = 'http://127.0.0.1:8080'
    node src/frontend/security.mjs $project
    if ($LASTEXITCODE) { throw "Security test failed" }
    node src/frontend/smoke.mjs
    if ($LASTEXITCODE) { throw 'Browser test failed' }
} finally {
    # Only the random test project owns this volume.
    Invoke-Stack down --volumes
}
