# ArchiveDrive Manager — Safe Storage

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

**Development preview v0.3.0-alpha — NOT a production drive or Windows installer.**

ArchiveDrive Manager is an open-source project aiming to expose Internet Archive items through Windows drive letters, with durable queues, a local recovery dashboard and safe storage. It is not affiliated with Internet Archive, Rclone or WinFsp. The current source implements a local storage core and experimental integration modules; it does not provide a tested standalone executable or transparent Explorer write/delete support. Do not move your only copy of any file into an experimental virtual drive.

[Português do Brasil](docs/README.pt-BR.md) · [Architecture and limits](README-core.md) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Current features

- SQLite WAL/FULL, account metadata, checksummed persistent spool, recovery journal and conservative remote reconciliation.
- Authenticated, read-only loopback dashboard with job counts and spool size.
- Verified offline snapshot to a new directory; source remains intact. Optional different-volume check is not proof of a separate physical device.
- Five asynchronous upload slots with persistent retry schedule (library module, not automatically started by the CLI).
- Experimental Windows DPAPI helper (CurrentUser), read-only Rclone mount argument builder, HKCU startup helper and embedded-asset checksum verification. Windows paths are not yet homologated. DPAPI helper is not integrated into Rclone credential provisioning.

## Run from source (developers only)

Install Node.js 22.16+ for the development tests. For the planned Deno build, use a verified Deno version with `node:sqlite` and `deno compile --include` support. End users of the future standalone release will not need these development tools.

```bash
node tests/run.mjs
node tests/run-round2.mjs
node tests/run-round3.mjs
node src/main.mjs serve ./ArchiveDriveData
```

Open the localhost URL printed by the command, including its temporary access token. Stop with Ctrl+C. The token is in the URL fragment, not sent as part of the URL request. Do not share it. Do not expose the port externally. On abnormal termination, the controller lock remains: verify that all associated processes have stopped before manually removing only `controller.lock`. Never delete the spool to clear a lock.

### Recovery and offline migration

Stop the controller and all external writers before making a snapshot. Use a new destination directory with an existing parent and sufficient free space. Example in PowerShell:

```powershell
node src/main.mjs recover 'E:\ArchiveDriveData'
node src/main.mjs snapshot 'E:\ArchiveDriveData' 'F:\ArchiveDriveSnapshot'
```

Verify the new root and keep the original. The CLI does not automatically switch active paths. The backup covers database and spool plus optional VFS cache/DPAPI files; it does not export the OS-bound DPAPI keys or a separate external Rclone config. Moving to another user or machine requires credential re-enrollment. Do not run snapshots during mount or upload operations. The current offline snapshot creates a verified copy; it is not a live migration or scheduled backup.

### Experimental Windows read-only mount

Only with disposable, authorized test items and separately prepared Rclone configuration/WinFsp installation:

```powershell
node src/main.mjs mount-readonly 'E:\ArchiveDriveData' archive01 my_test_item X: 'E:\Test\rclone.conf' 'E:\Test\rclone.exe'
```

The command intentionally forces read-only. It mounts one item, not an entire account. The CLI does not yet automatically mount saved accounts, manage credentials or supervise Rclone. The future standalone binary will package approved runtime assets and handle driver activation; no claim of a no-driver solution is made. Internet Archive is public archival infrastructure, not private cloud backup. Respect its terms and rights to uploaded material.

## Build plan (not a released binary)

`scripts/build.ps1` is a developer-side Windows build recipe. Stage official x64 `rclone.exe` and unmodified `winfsp.msi` in `assets/`, verify their origin, record SHA-256 values in `assets/manifest.json`, and supply full upstream license/source notices in `assets/THIRD-PARTY-NOTICES.txt`. The script checks hashes and the MSI signature before compiling. No upstream binaries are shipped in this source package. `extract` checks embedded assets before writing to the persistent runtime directory. Driver installation, native tray, automatic mounts, secure Rclone configuration, writable VFS and release signing remain pending. The build has not been run under Deno/Windows.

## Test evidence

`test-results-round1.txt` and `test-results-round2.txt` record actual Linux Node.js runs. Round 2 uses five separate test processes, two tasks each; three local-scope PASS and seven PARTIAL. TCP failure testing uses loopback sockets, not live Archive.org. SIGKILL is not physical power failure. No Windows executable, real driver, live credentials or second physical disk were tested.

## License and upstream components

Project source is prepared for publication under GPL-3.0-only (see LICENSE), with GPLv3 selected for the public repository. Upstream components retain their own licenses; see THIRD_PARTY_NOTICES.md. No official release should be distributed until its license/source obligations are met. Contributions are welcome after repository creation. Official repository: https://github.com/agileagentdev/archivedrive-manager.

## Round 3 development preview

See `test-results-round3.txt` for the five-process local run. Added reserved Windows identifier and case-collision checks, conservative `inspect-lock` diagnostics (never automatically removes a lock), byte totals in the authenticated dashboard, DPAPI load helper and ASCII-safe transport, read-only multi-account mount planning, a developer-only Windows Forms tray prototype and Windows source-test CI configuration. Windows source CI and the build have not run. No official binaries are bundled. The dashboard counts bytes by queue state, not streaming per-byte progress. The actual driver, automated mount lifecycle, secure Rclone provisioning and stale lock reclamation remain pending.
