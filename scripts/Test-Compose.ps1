# Dedicated disposable Compose project. Requires port 8080 to be free.
$ErrorActionPreference = 'Stop'
$project = 'phase1' + [guid]::NewGuid().ToString('N')
function Invoke-Stack {
    & docker compose -p $project @args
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
    Invoke-Stack restart postgres
    Wait-Ready
    $value = Invoke-Stack exec -T postgres psql -U postgres -d saas -Atc 'SELECT id FROM probe'
    if ($value -ne '42') { throw 'Persistence failed' }
    $env:WEB_URL = 'http://127.0.0.1:8080'
    node src/frontend/smoke.mjs
    if ($LASTEXITCODE) { throw 'Browser test failed' }
} finally {
    # Only the random test project owns this volume.
    Invoke-Stack down --volumes
}
