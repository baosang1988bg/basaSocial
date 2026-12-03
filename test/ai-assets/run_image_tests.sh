#!/usr/bin/env bash
# Chạy Test 2-5 (gpt-image-bridge + assetcat). Log: assets/test_log.txt
cd "$(dirname "$0")/../.." || exit 1
ROOT="$(pwd)"
OUT="$ROOT/assets"
LOG="$OUT/test_log.txt"
mkdir -p "$OUT"
W="$ROOT/.claude/skills/gpt-image-bridge/bin/gpt-image-2"
{
echo "=== START $(date) ==="
echo "--- codex: $(command -v codex || echo NOT_FOUND)"
codex login status 2>&1
echo "--- assetcat: $(command -v assetcat || echo NOT_FOUND)"
} > "$LOG"

bash "$W" "Square social media post photo: a cup of Taiwanese bubble milk tea with tapioca pearls on a rustic wooden cafe table, warm late-afternoon sunlight streaming through a window, soft bokeh background, lifestyle photography shot on a DSLR 50mm f/1.8, warm cozy tones, no text, no watermark" "$OUT/test_square.png" --size 1024x1024 > "$OUT/t2.log" 2>&1 &
bash "$W" "Wide horizontal banner: minimalist gaming desk setup with blue-purple LED ambient lighting, ultrawide curved monitor, mechanical keyboard, clean cable management, slightly angled camera view, sharp detail, moody dark room, no text, no logos" "$OUT/test_banner.png" --size 1536x1024 > "$OUT/t3.log" 2>&1 &
bash "$W" "Minimalist vertical poster: a cat astronaut in a white spacesuit standing on the lunar surface looking at planet Earth rising in the black sky, cinematic lighting, rim light, soft dust, clean composition with negative space, no text" "$OUT/test_vertical.png" --size 1024x1536 > "$OUT/t4.log" 2>&1 &
wait
{
for t in t2 t3 t4; do echo "--- $t:"; cat "$OUT/$t.log"; done
echo "--- Test 5 assetcat"
if command -v assetcat >/dev/null 2>&1; then
  assetcat --help 2>&1 | head -40
  for c in "status" "index" "search banner" "search dragon"; do echo ">> assetcat $c"; assetcat $c 2>&1 | head -40; done
else echo "assetcat NOT_FOUND"; ls -la /e/AOO/_assets 2>&1 | head; fi
echo "=== DONE $(date) ==="
} >> "$LOG"
