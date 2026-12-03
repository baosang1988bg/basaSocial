#!/usr/bin/env bash
cd "$(dirname "$0")/../.." || exit 1
LOG="$(pwd)/assets/diag_log.txt"
{
echo "=== DIAG $(date)"
echo "--- codex --version"; codex --version 2>&1
echo "--- codex features list"; codex features list 2>&1
echo "--- config.toml"; grep -v -i "key\|token\|secret" ~/.codex/config.toml 2>&1
echo "--- OPENAI_API_KEY set? "; [ -n "$OPENAI_API_KEY" ] && echo yes || echo no
echo "--- assetcat init"; mkdir -p /e/AOO/_assets; assetcat init "E:/AOO/_assets" 2>&1 </dev/null | tail -20
echo "--- assetcat index"; assetcat index 2>&1 | tail -20
echo "--- assetcat stats"; assetcat stats 2>&1 | tail -20
echo "--- search banner"; assetcat search banner 2>&1 | head -20
echo "--- search dragon"; assetcat search dragon 2>&1 | head -20
echo "=== DONE"
} > "$LOG" 2>&1
