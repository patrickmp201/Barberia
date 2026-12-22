# Run from the repository root after creating .env. This project uses local ports 8080, 8443 and 8025.
$ErrorActionPreference = 'Stop'
function Invoke-Demo {
    & docker compose --profile mail -p phase3demo @args
    if ($LASTEXITCODE) { throw "Docker Compose falló ($LASTEXITCODE)" }
}
function Invoke-DemoSql([string]$Path) {
    $OutputEncoding = [Text.UTF8Encoding]::new($false)
    Get-Content -Raw -Encoding utf8 -LiteralPath $Path |
        & docker compose --profile mail -p phase3demo exec -T postgres psql -X -U postgres -d saas -v ON_ERROR_STOP=1
    if ($LASTEXITCODE) { throw "No se pudo aplicar $Path" }
}
Invoke-Demo up -d --build --wait
$existing = Invoke-Demo exec -T postgres psql -XAt -U postgres -d saas -v ON_ERROR_STOP=1 -c 'SELECT count(*) FROM tenant'
if ($existing -ne '0') {
    Write-Host 'El proyecto ya tiene negocios. Abre https://localhost:8443 con las cuentas provisionadas anteriormente.'
    exit 0
}
$password = [guid]::NewGuid().ToString('N') + 'Aa1!'
$platformPassword = [guid]::NewGuid().ToString('N') + 'Aa1!'
foreach ($name in 'ana','leo','sol') {
    $password | & docker compose --profile mail -p phase3demo exec -T api dotnet SaaS.Api.dll --provision "$name@example.invalid"
    if ($LASTEXITCODE) { throw "Provisionamiento incompleto para $name" }
}
Write-Host 'Clave del autenticador para la cuenta ficticia de plataforma:'
$platformPassword | & docker compose --profile mail -p phase3demo exec -T api dotnet SaaS.Api.dll --provision-platform 'plataforma@example.invalid'
if ($LASTEXITCODE) { throw 'Provisionamiento de plataforma incompleto' }
Invoke-DemoSql 'tests/Integration/fixtures.sql'
Invoke-DemoSql 'tests/Integration/demo-business.sql'
Write-Host 'Aplicación: https://localhost:8443'
Write-Host "Propietaria: ana@example.invalid / $password"
Write-Host "Plataforma: plataforma@example.invalid / $platformPassword"
