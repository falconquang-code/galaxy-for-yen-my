import glob
import json
import os
import shutil
import subprocess
import tempfile
import numpy as np
from PIL import Image, ImageOps

SRC_DIR = r"F:\Transfer\Inbox\2026\2026-11\Photos"
PROJECT_DIR = r"C:\Users\PC\.gemini\antigravity\scratch\galaxy-for-yen-my"
OUT_DIR = os.path.join(PROJECT_DIR, "src", "assets", "photos")
REPORT_PATH = os.path.join(PROJECT_DIR, "scripts", "dedup-report.json")


def compute_dhash(im: Image.Image) -> np.ndarray:
    gray = im.convert("L").resize((9, 8), Image.Resampling.LANCZOS)
    arr = np.asarray(gray, dtype=np.int16)
    return (arr[:, 1:] > arr[:, :-1]).flatten()


def compute_sharpness(im: Image.Image) -> float:
    # Fast Laplacian variance on center crop (focus on faces/subjects)
    w, h = im.size
    crop = im.crop((int(w * 0.15), int(h * 0.1), int(w * 0.85), int(h * 0.75)))
    gray = np.asarray(crop.convert("L").resize((420, 560), Image.Resampling.LANCZOS), dtype=np.float32)
    lap = (
        -4.0 * gray[1:-1, 1:-1]
        + gray[:-2, 1:-1]
        + gray[2:, 1:-1]
        + gray[1:-1, :-2]
        + gray[1:-1, 2:]
    )
    return float(np.var(lap))


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    heic_files = sorted(glob.glob(os.path.join(SRC_DIR, "*.HEIC")))
    if not heic_files:
        raise SystemExit(f"No HEIC files found in {SRC_DIR}")

    tmp_dir = tempfile.mkdtemp(prefix="yenmy_heic_")
    records = []
    try:
        for path in heic_files:
            name = os.path.basename(path)
            base = os.path.splitext(name)[0]
            tmp_jpg = os.path.join(tmp_dir, f"{base}.jpg")
            res = subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", path, "-q:v", "2", tmp_jpg],
                capture_output=True,
                text=True,
            )
            if res.returncode != 0 or not os.path.exists(tmp_jpg):
                raise RuntimeError(f"ffmpeg failed on {name}: {res.stderr.strip()}")

            with Image.open(tmp_jpg) as raw:
                im = ImageOps.exif_transpose(raw).convert("RGB")
                dhash = compute_dhash(im)
                small = np.asarray(im.resize((32, 32), Image.Resampling.LANCZOS), dtype=np.float32) / 255.0
                sharpness = compute_sharpness(im)
                records.append({
                    "name": name,
                    "base": base,
                    "tmp_jpg": tmp_jpg,
                    "orig_size": list(im.size),
                    "file_bytes": os.path.getsize(path),
                    "dhash": dhash,
                    "small": small,
                    "sharpness": round(sharpness, 2),
                })

        # Connected-components perceptual clustering for burst/near-duplicate shots
        n = len(records)
        parent = list(range(n))

        def find(x: int) -> int:
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        def union(a: int, b: int) -> None:
            ra, rb = find(a), find(b)
            if ra != rb:
                parent[rb] = ra

        duplicate_links = []
        for i in range(n):
            for j in range(i + 1, n):
                ham = int(np.sum(records[i]["dhash"] != records[j]["dhash"]))
                rmse = float(np.sqrt(np.mean((records[i]["small"] - records[j]["small"]) ** 2)))
                # Strict burst / near-duplicate criterion:
                # 1) Very close structural + color match (ham <= 5 and rmse <= 0.13)
                # 2) Same framing/background/outfit with minor hand shift (ham <= 10 and rmse <= 0.12)
                if (ham <= 5 and rmse <= 0.13) or (ham <= 10 and rmse <= 0.12):
                    union(i, j)
                    duplicate_links.append({
                        "a": records[i]["name"],
                        "b": records[j]["name"],
                        "dhash_dist": ham,
                        "color_rmse": round(rmse, 4),
                    })

        clusters = {}
        for idx in range(n):
            root = find(idx)
            clusters.setdefault(root, []).append(records[idx])

        # Order clusters by earliest original filename so narrative stays chronological
        ordered_clusters = sorted(clusters.values(), key=lambda grp: grp[0]["name"])

        kept = []
        dropped = []
        for cluster_idx, grp in enumerate(ordered_clusters, start=1):
            # Pick highest quality photo in cluster (combine sharpness + original file detail)
            best = max(grp, key=lambda r: (r["sharpness"] * 0.7 + (r["file_bytes"] / 10000.0) * 0.3))
            slug = f"memory-{cluster_idx:02d}"
            full_path = os.path.join(OUT_DIR, f"{slug}.webp")
            tex_path = os.path.join(OUT_DIR, f"{slug}-tex.webp")

            with Image.open(best["tmp_jpg"]) as raw:
                im = ImageOps.exif_transpose(raw).convert("RGB")
                # Lightbox full image (900x1200 for 3:4 portrait)
                full_im = im.copy()
                full_im.thumbnail((900, 1200), Image.Resampling.LANCZOS)
                full_im.save(full_path, format="WEBP", quality=88, method=6)

                # WebGL texture image (512x682 for crisp fast GPU upload)
                tex_im = im.copy()
                tex_im.thumbnail((512, 684), Image.Resampling.LANCZOS)
                tex_im.save(tex_path, format="WEBP", quality=85, method=6)

            kept.append({
                "id": cluster_idx,
                "slug": slug,
                "source": best["name"],
                "sharpness": best["sharpness"],
                "full_file": f"photos/{slug}.webp",
                "tex_file": f"photos/{slug}-tex.webp",
                "full_size": list(full_im.size),
                "tex_size": list(tex_im.size),
                "aspect_ratio": round(full_im.size[0] / full_im.size[1], 4),
                "cluster_members": [r["name"] for r in grp],
            })
            for r in grp:
                if r["name"] != best["name"]:
                    dropped.append({
                        "source": r["name"],
                        "replaced_by": best["name"],
                        "sharpness": r["sharpness"],
                    })

        report = {
            "source_dir": SRC_DIR,
            "total_source_files": len(records),
            "kept_count": len(kept),
            "dropped_count": len(dropped),
            "kept": kept,
            "dropped": dropped,
            "duplicate_links": duplicate_links,
        }
        os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
        with open(REPORT_PATH, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2, ensure_ascii=False)

        print(f"DEDUP COMPLETE: {len(records)} -> {len(kept)} unique photos (dropped {len(dropped)})")
        for item in kept:
            print(
                f"  [{item['slug']}] {item['source']} -> {item['full_size'][0]}x{item['full_size'][1]} "
                f"(ratio={item['aspect_ratio']}, sharp={item['sharpness']}) | cluster={item['cluster_members']}"
            )
        print("DROPPED:")
        for d in dropped:
            print(f"  - {d['source']} (duplicate of {d['replaced_by']}, sharp={d['sharpness']})")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
