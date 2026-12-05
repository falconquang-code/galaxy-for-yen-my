import glob
import json
import os
import re
from PIL import Image

SRC_DIR = r"F:\Transfer\Inbox\2026\2026-11\Photos"
PROJECT_DIR = r"C:\Users\PC\.gemini\antigravity\scratch\galaxy-for-yen-my"
ASSET_PHOTOS = os.path.join(PROJECT_DIR, "src", "assets", "photos")
DIST_HTML = os.path.join(PROJECT_DIR, "dist", "index.html")
REPORT_PATH = os.path.join(PROJECT_DIR, "scripts", "dedup-report.json")
MEMORIES_JS = os.path.join(PROJECT_DIR, "src", "data", "memories.js")

# 1. Original folder untouched (15 HEIC files)
orig_files = glob.glob(os.path.join(SRC_DIR, "*.HEIC"))
assert len(orig_files) == 15, f"Expected 15 original HEIC files, got {len(orig_files)}"

# 2. Dedup report matches exactly 8 kept and 7 dropped
with open(REPORT_PATH, encoding="utf-8") as f:
    report = json.load(f)
assert report["total_source_files"] == 15
assert report["kept_count"] == 8
assert report["dropped_count"] == 7

# 3. Verify all 8 deduplicated WebP files in src/assets/photos have exact 3:4 portrait aspect ratio
full_files = sorted(glob.glob(os.path.join(ASSET_PHOTOS, "memory-??.webp")))
assert len(full_files) == 8, f"Expected 8 WebP files in src/assets/photos, got {len(full_files)}"

for p in full_files:
    with Image.open(p) as im:
        w, h = im.size
        ratio = w / h
        assert w < h, f"Image {p} is not portrait: {w}x{h}"
        assert abs(ratio - 0.75) < 0.02, f"Image {p} aspect ratio {ratio:.4f} != 0.75"

# 4. Verify memories.js personalization & constraints
text = open(MEMORIES_JS, encoding="utf-8").read()
assert "Trịnh Yến My" in text, "Missing recipient name Trịnh Yến My in intro/HUD/orbit"
memories_block = text.split("export const MEMORIES = [", 1)[1].split("export const ORBIT_PHRASES", 1)[0]
assert "Trịnh Yến My" not in memories_block, "Memory messages should use 'em' instead of full name Trịnh Yến My"
assert not re.search(r"sinh nhật|birthday", text, re.IGNORECASE), "Unexpected birthday wording found"
for i in range(1, 9):
    assert f"memory-0{i}.webp" in text, f"Missing reference to memory-0{i}.webp"

# 4b. Verify Montserrat font is configured
dist_html = open(DIST_HTML, encoding="utf-8").read()
assert "Montserrat" in dist_html, "Missing Montserrat font in dist/index.html"
assert 'type="module"' not in dist_html, "Found type=module in dist/index.html (breaks file://)"
assert "crossorigin" not in dist_html.lower() or 'href="https://fonts.gstatic.com" crossorigin' in dist_html, (
    "Unexpected crossorigin attribute in dist/index.html"
)
# Ensure no local <script src=...> or local <link rel="stylesheet" href="./..."> remains
assert not re.search(r'<script[^>]+src=', dist_html, re.IGNORECASE), "External script tag remains in dist/index.html"
assert not re.search(r'<link[^>]+rel="stylesheet"[^>]+href="\./', dist_html, re.IGNORECASE), "Local stylesheet link remains"
assert "<style>" in dist_html and "<script>" in dist_html, "Missing inline <style> or <script> in dist/index.html"
assert dist_html.count("data:image/webp;base64,") >= 8, "Expected all 8 WebP photos inlined as base64 data URIs"

# 6. Verify zero <audio> or AudioContext in source
for root, _, files in os.walk(os.path.join(PROJECT_DIR, "src")):
    for fn in files:
        if fn.endswith((".js", ".css")):
            content = open(os.path.join(root, fn), encoding="utf-8").read()
            assert "AudioContext" not in content and "<audio" not in content, f"Audio code found in {fn}"

print("ALL ASSET, CONTENT & FILE:// UNIVERSAL BUILD ASSERTIONS PASSED")
