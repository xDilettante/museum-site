#!/usr/bin/env bash
set -euo pipefail

npm run validate:html
npm run build
npm run test:e2e
