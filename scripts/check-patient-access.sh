#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
lean -DwarningAsError=true --run scripts/formal/PatientAccess.lean | diff -u src/service/auth/patient-access.generated.ts -
