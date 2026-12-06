#!/usr/bin/env python3
"""Tổng hợp hàng loạt câu đọc bằng VieNeu-TTS v3 Turbo (nạp model 1 lần duy nhất).
Cách dùng: .venv-tts/bin/python book-studio/vieneu-batch.py <jobs.json>
jobs.json: [{"text": "...", "voice": "Thiện Minh", "out": "/path/to/raw.wav"}, ...]
"""
import json
import os
import sys

os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "Thiếu file jobs.json"}))
        sys.exit(1)

    with open(sys.argv[1], encoding="utf-8") as f:
        jobs = json.load(f)

    if not jobs:
        print(json.dumps({"ok": True, "count": 0}))
        return

    from vieneu import Vieneu

    tts = Vieneu()
    failed = 0
    for j in jobs:
        err = None
        for _ in range(2):
            try:
                wav = tts.infer(j["text"], voice=j.get("voice") or "Thiện Minh")
                tts.save(wav, j["out"])
                err = None
                break
            except Exception as e:  # noqa: BLE001
                err = str(e)
        if err:
            failed += 1
        print(json.dumps({"out": j["out"], "ok": err is None, "error": err}, ensure_ascii=False), flush=True)

    if failed == len(jobs):
        sys.exit(2)


if __name__ == "__main__":
    main()
