#!/bin/sh
# Build and check links. Worker tests live in ~/altitudealert-site (./worker/test.sh).
set -e
cd "$(dirname "$0")"
python3 build.py >/dev/null
python3 check.py
node --check assets/site.js
