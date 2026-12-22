$ErrorActionPreference = 'Stop'
$file = Join-Path $PSScriptRoot '../.env'
if (Test-Path -LiteralPath $file) { throw 'Ya existe .env. Se conserva sin cambios.' }
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
try {
    $lines = foreach ($name in 'POSTGRES_PASSWORD', 'APP_DB_PASSWORD') {
        $bytes = New-Object byte[] 32
        $rng.GetBytes($bytes)
        "$name=$([BitConverter]::ToString($bytes).Replace('-', ''))"
    }
    [IO.File]::WriteAllLines($file, [string[]]$lines, [Text.Encoding]::ASCII)
} finally { $rng.Dispose() }
