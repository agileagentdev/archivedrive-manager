# Roadmap

| ID | Scope | v0.2.0-alpha |
|---|---|---|
| ADM-030 | Recovery dashboard | Local HTTP endpoint passed |
| ADM-031 | Windows forced shutdown | Linux forced process termination only |
| ADM-032 | Real network loss | Loopback TCP reset tested; WAN pending |
| ADM-033 | Cache migration | Verified offline copy; path switch and Windows disk test pending |
| ADM-034 | Second-disk redundancy | Snapshot and same-volume refusal tested; physical disk pending |
| ADM-035 | DPAPI | Helper written, Windows integration pending |
| ADM-036 | Rclone + WinFsp | Read-only command adapter; actual driver/binaries pending |
| ADM-037 | Automatic mounts | Startup registration helper; automatic account mounting pending |
| ADM-038 | Persistent workers | Library tests passed: five slots, persistent retry; service integration pending |
| ADM-039 | Single EXE | Asset checksum tests and build recipe; compilation pending |

Next: Windows VM tests; secure credentials and driver bootstrap; integrate worker service; mount account catalog; route Explorer writes through durable spool; test hardware failure/restore; native tray; publish signed artifacts and upstream license/source notices.

## Round 3 (v0.3.0-alpha)

| ID | Local status | Remaining work |
|---|---|---|
| ADM-040 | PASS | Broader security review and Windows validation |
| ADM-041 | PARTIAL | Safe automatic stale-lock reclamation |
| ADM-042 | PARTIAL | Official Rclone binary and Internet Archive integration |
| ADM-043 | BLOCKED | Official signed WinFsp installer and Windows driver activation |
| ADM-044 | PARTIAL | Real Windows DPAPI and Rclone credential provisioning |
| ADM-045 | PARTIAL | Automatic Windows mount lifecycle |
| ADM-046 | PARTIAL | Windows tray runtime and controller integration |
| ADM-047 | PASS (queue totals only) | Actual per-byte transfer telemetry |
| ADM-048 | BLOCKED | Deno and verified upstream binaries/notices |
| ADM-049 | PARTIAL | Run GitHub CI and add verified binary build workflow |
