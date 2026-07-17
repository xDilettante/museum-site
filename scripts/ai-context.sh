#!/usr/bin/env bash
set -euo pipefail

printf 'cwd: %s\n' "$(pwd)"
git status --short --branch
printf '\nproject files:\n'
rg --files -g '!node_modules' -g '!dist' -g '!test-results' | sort
printf '\ncommands:\n'
npm run
