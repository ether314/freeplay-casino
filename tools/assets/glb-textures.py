#!/usr/bin/env python3
"""Lists the embedded pictures of a GLB model: each image, its size in pixels where it can be read, and the materials that use a texture (art lane,
round 188, item KL).

A model whose materials carry only colour factors (`baseColorFactor`) has no picture to size, so the item is N/A. assets/3d/coin-gold.glb is that
case: 0 images and 0 textures, the gold is a factor on each material, and its 71 KB is geometry (position, normal and UV buffers).

Usage: python3 tools/assets/glb-textures.py assets/3d/coin-gold.glb     (prints the counts and each embedded image; exits 0)
"""
import io
import json
import struct
import sys

from PIL import Image


def chunks(data):
    magic, version, length = struct.unpack_from("<III", data, 0)
    if magic != 0x46546C67:
        raise SystemExit("not a GLB file")
    off, out = 12, []
    while off < len(data):
        clen, ctype = struct.unpack_from("<II", data, off)
        out.append((ctype, data[off + 8: off + 8 + clen]))
        off += 8 + clen
    return version, length, out


def main(path):
    data = open(path, "rb").read()
    version, length, parts = chunks(data)
    doc = json.loads(parts[0][1].decode("utf-8"))
    binary = parts[1][1] if len(parts) > 1 else b""
    images = doc.get("images", [])
    textures = doc.get("textures", [])
    mats = doc.get("materials", [])
    textured = [m.get("name", f"material {i}") for i, m in enumerate(mats)
                if any(k.endswith("Texture") or k == "normalTexture" for k in m.get("pbrMetallicRoughness", {}))
                or "normalTexture" in m or "emissiveTexture" in m]
    print(f"{path}: GLB version {version}, {length} bytes; chunks {[len(c) for _, c in parts]}")
    print(f"images {len(images)}, textures {len(textures)}, materials {len(mats)}, materials with a texture {len(textured)}")
    for i, img in enumerate(images):
        size = "not readable"
        if "bufferView" in img:
            bv = doc["bufferViews"][img["bufferView"]]
            raw = binary[bv.get("byteOffset", 0): bv.get("byteOffset", 0) + bv["byteLength"]]
            try:
                size = "%d x %d px" % Image.open(io.BytesIO(raw)).size
            except Exception:
                pass
        print(f"  image {i}: {img.get('mimeType', img.get('uri', '?'))}, {size}")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    raise SystemExit(main(sys.argv[1]))
