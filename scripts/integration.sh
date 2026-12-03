#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
trap 'docker compose -f compose.integration.yaml down --remove-orphans' EXIT
# A distinct Compose project, no host ports or persistent volumes.
docker compose -f compose.integration.yaml up --build --abort-on-container-exit --exit-code-from tests
