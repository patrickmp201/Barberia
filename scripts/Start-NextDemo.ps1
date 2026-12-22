param([switch]$Verify)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$project = if ($Verify) { 'nextverify' + [guid]::NewGuid().ToString('N') } else { 'nextdemo' }
New-Item -ItemType Directory -Force '.local' | Out-Null
$envFile = ".local/$project.env"
if (!(Test-Path -LiteralPath $envFile)) {
    @(
        "POSTGRES_PASSWORD=$([guid]::NewGuid().ToString('N'))"
        "APP_DB_PASSWORD=$([guid]::NewGuid().ToString('N'))"
        "PORTAL_DB_PASSWORD=$([guid]::NewGuid().ToString('N'))"
        "NODE_DB_PASSWORD=$([guid]::NewGuid().ToString('N'))"
        'TRUSTED_PROXY_SUBNET=10.213.17.0/28'
        'TRUSTED_PROXY_DYNAMIC_RANGE=10.213.17.8/29'
        'TRUSTED_PROXY_ADDRESS=10.213.17.2'
    ) | Set-Content -LiteralPath $envFile -Encoding ascii
}
$stack = @('compose','--env-file',$envFile,'-f','compose.yaml','-f','compose.next.yaml','--profile','mail','-p',$project)
function Invoke-NextStack {
    & docker @stack @args
    if ($LASTEXITCODE) { throw "Docker Compose falló ($LASTEXITCODE)" }
}
function Apply-DemoSql([string]$Path) {
    $OutputEncoding = [Text.UTF8Encoding]::new($false)
    Get-Content -Raw -Encoding utf8 -LiteralPath $Path |
        & docker @stack exec -T postgres psql -X -U postgres -d saas -v ON_ERROR_STOP=1
    if ($LASTEXITCODE) { throw "No se pudo aplicar $Path" }
}
try {
    Invoke-NextStack up -d --wait postgres
    $schema = Invoke-NextStack exec -T postgres psql -XAt -U postgres -d saas -v ON_ERROR_STOP=1 -c 'SELECT coalesce(max(version),0) FROM security_schema'
    if ([int]$schema -lt 32) {
        Apply-DemoSql 'infrastructure/database/032-next-private.sql'
        Apply-DemoSql 'infrastructure/database/enable-node-role-on-existing.sql'
    }
    Invoke-NextStack up -d --build --wait
    $existing = Invoke-NextStack exec -T postgres psql -XAt -U postgres -d saas -v ON_ERROR_STOP=1 -c 'SELECT count(*) FROM tenant'
    if ($existing -ne '0') {
        Write-Host 'Demo existente. Usa las cuentas ya creadas en https://localhost:9443/acceso.'
        return
    }
    $password = [guid]::NewGuid().ToString('N') + 'Aa1!'
    foreach ($name in 'ana','leo','sol') {
        $password | & docker @stack exec -T api dotnet SaaS.Api.dll --provision "$name@example.invalid"
        if ($LASTEXITCODE) { throw "No se pudo crear la cuenta ficticia $name" }
    }
    if (!$Verify) { Write-Host 'Clave TOTP para plataforma@example.invalid' }
    $platform = $password | & docker @stack exec -T api dotnet SaaS.Api.dll --provision-platform 'plataforma@example.invalid'
    if ($LASTEXITCODE) { throw 'No se pudo crear la cuenta ficticia de plataforma' }
    $authenticator = $platform | Where-Object { $_ -match '^[A-Z2-7]{20,}$' } | Select-Object -Last 1
    if (!$authenticator) { throw 'No se generó el autenticador ficticio' }
    if (!$Verify) { Write-Host $authenticator }
    Apply-DemoSql 'tests/Integration/fixtures.sql'
    Apply-DemoSql 'tests/Integration/rls.sql'
    Apply-DemoSql 'tests/Integration/demo-business.sql'
    Apply-DemoSql 'tests/Integration/demo-next-portal.sql'
    Apply-DemoSql 'tests/Integration/next-portal.sql'
    if ($Verify) {
        $env:NEXT_DEMO_PASSWORD = $password
        node apps/landing/scripts/check-views.mjs
        if ($LASTEXITCODE) { throw 'Falló la verificación de Next.js' }
    } else {
        Write-Host 'Portal: https://localhost:9443/nava-studio y https://localhost:9443/barberia-sur'
        Write-Host "Acceso ficticio: ana@example.invalid o plataforma@example.invalid / $password"
    }
} finally {
    if ($Verify) {
        $env:NEXT_DEMO_PASSWORD = $null
        Invoke-NextStack down --volumes
    }
}
