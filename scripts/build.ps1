$ErrorActionPreference='Stop'
# Developer-only build. Obtain official x64 artifacts and independently check their hashes/signatures before staging.
Set-Location (Join-Path $PSScriptRoot '..')
foreach ($n in @('rclone.exe','winfsp.msi','manifest.json')) { if (!(Test-Path "assets/$n")) { throw "Missing verified asset: $n" } }
$m = Get-Content assets/manifest.json -Raw | ConvertFrom-Json
foreach ($n in @('rclone.exe','winfsp.msi')) { if ((Get-FileHash "assets/$n" -Algorithm SHA256).Hash.ToLower() -ne $m.$n) { throw "Invalid checksum: $n" } }
if ((Get-AuthenticodeSignature assets/winfsp.msi).Status -ne 'Valid') { throw 'WinFsp installer signature not valid' }
if (!(Test-Path assets/THIRD-PARTY-NOTICES.txt)) { throw 'Include full upstream license and source notices before packaging' }
deno compile --allow-read --allow-write --allow-env --allow-run --allow-net=127.0.0.1:8787 --allow-sys --include assets --target x86_64-pc-windows-msvc --output dist/ArchiveDriveManager.exe src/main.mjs
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
