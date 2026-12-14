#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
lean -DwarningAsError=true --run scripts/formal/AuditChain.lean | diff -u src/port/audit-rules.generated.ts -
