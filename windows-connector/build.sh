#!/bin/sh
# Builds the Windows connector: dist/artimenu-connector.exe (64-bit Windows, no console window). Needs Go 1.23+.
#   sh windows-connector/build.sh                     -> release build (no test terminal)
#   TAGS=fakevan sh windows-connector/build.sh        -> test build with the stand-in card terminal
# Where stores download it from is not decided yet (docs/windows-connector.md).
set -eu
cd "$(dirname "$0")"
VERSION="${VERSION:-1.0.0}"
OUT="${OUT:-dist/artimenu-connector.exe}"
mkdir -p "$(dirname "$OUT")"
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -tags "${TAGS:-}" \
  -ldflags "-H windowsgui -s -w -X main.version=$VERSION" -o "$OUT" .
echo "built $OUT ($VERSION)"
