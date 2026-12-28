# Run from the trusted Windows owner account. No cleartext credential is written to disk.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
$config = Get-Content -Raw -LiteralPath 'wrangler.jsonc' | ConvertFrom-Json
if ($config.name -ne 'ineshdev' -or $config.d1_databases[0].database_name -ne 'ineshdev-enquiries') { throw 'Unexpected database target.' }
$folder = Join-Path $env:LOCALAPPDATA 'IneshDev\Inbox'
[void](New-Item -ItemType Directory -Force -Path $folder)
$keyFile = Join-Path $folder 'owner-v1.xml'
if (!(Test-Path -LiteralPath $keyFile)) {
  $bytes = New-Object byte[] 32
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  $random = [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant()
  ConvertTo-SecureString -String $random -AsPlainText -Force | Export-Clixml -LiteralPath $keyFile -NoClobber
}
$secret = Import-Clixml -LiteralPath $keyFile
$plain = [Net.NetworkCredential]::new('', $secret).Password
if ($plain -cnotmatch '^[a-f0-9]{64}$') { throw 'Invalid sign-in key format.' }
$sha = [Security.Cryptography.SHA256]::Create()
try {
  $hash = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($plain))).Replace('-','').ToLowerInvariant()
} finally { $sha.Dispose() }
$env:WRANGLER_SEND_METRICS='false'
$env:WRANGLER_HIDE_BANNER='true'
$cli = 'node_modules/wrangler/bin/wrangler.js'
$sql = Join-Path $folder 'init.sql'
try {
  $ddl = Get-Content -Raw -LiteralPath 'schema.sql'
  [IO.File]::WriteAllText($sql, $ddl + " INSERT OR IGNORE INTO owner(id,verifier) VALUES(1,'$hash');")
  $null = node $cli d1 execute DB --remote --yes --file $sql --json
  if ($LASTEXITCODE -ne 0) { throw 'D1 initialization failed.' }
  $check = node $cli d1 execute DB --remote --yes --command "SELECT count(*) AS matched FROM owner WHERE id=1 AND verifier='$hash'" --json | ConvertFrom-Json
  if ($LASTEXITCODE -ne 0 -or $check[0].results[0].matched -ne 1) { throw 'Owner verification failed. No existing owner was overwritten.' }
  Write-Output 'Dedicated D1 schema ready. The Windows-protected key matches the single owner.'
} finally {
  if (Test-Path -LiteralPath $sql) { Remove-Item -LiteralPath $sql }
}
