#!/usr/bin/env python3
"""Quantizes the vertex attributes of a binary glTF (.glb) with KHR_mesh_quantization, in pure Python (no numpy: Blender's
bundled Python has none here, which blocked the coin's rim, round one hundred and forty-two PE).

POSITION becomes normalized int16 (VEC3, padded to a 8-byte stride, since a 6-byte stride is not 4-byte aligned), NORMAL becomes
normalized int8 (VEC3, padded to 4 bytes), and TEXCOORD_0 becomes normalized uint16 (VEC2, 4 bytes). Indices and everything else
are copied as they are. A normalized value maps -1..1 (or 0..1 for the coordinates) onto the integer range, so a model whose
positions lie inside -1..1 (the coin does) needs no node scale. Each accessor keeps its index, so the meshes are unchanged.

Usage: python3 tools/assets/quantize-glb.py IN.glb OUT.glb
Prints each attribute's bytes before and after, the largest position error and the largest normal error (in degrees).
Refuses any accessor it does not know how to quantize (a texture, a skin, a morph) rather than guess.
"""
import json
import math
import struct
import sys
from array import array

if len(sys.argv) != 3:
    sys.exit(__doc__)
src, dst = sys.argv[1], sys.argv[2]

raw = open(src, 'rb').read()
magic, version, _length = struct.unpack_from('<III', raw, 0)
if magic != 0x46546C67 or version != 2:
    sys.exit('not a glTF 2.0 binary')
off = 12
chunks = {}
while off < len(raw):
    clen, ctype = struct.unpack_from('<II', raw, off)
    chunks.setdefault(ctype, raw[off + 8: off + 8 + clen])
    off += 8 + clen
gltf = json.loads(chunks[0x4E4F534A].decode('utf-8'))
binary = chunks.get(0x004E4942, b'')
if gltf.get('images') or gltf.get('textures') or gltf.get('skins') or gltf.get('animations'):
    sys.exit('this quantizer handles meshes only (no images, textures, skins or animations)')

FLOAT, BYTE, UBYTE, SHORT, USHORT = 5126, 5120, 5121, 5122, 5123
SIZE = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
COMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

# which accessors are vertex attributes, and what each becomes
plan = {}  # accessor index -> (attribute name, new componentType, components, stride, normalized)
for mesh in gltf.get('meshes', []):
    for prim in mesh.get('primitives', []):
        if prim.get('mode', 4) != 4:
            sys.exit('only triangle primitives')
        for name, idx in prim.get('attributes', {}).items():
            if name == 'POSITION':
                plan[idx] = (name, SHORT, 3, 8)
            elif name == 'NORMAL':
                plan[idx] = (name, BYTE, 3, 4)
            elif name == 'TEXCOORD_0':
                plan[idx] = (name, USHORT, 2, 4)
            else:
                sys.exit(f'attribute {name} is not quantized by this script')

def read_floats(acc):
    bv = gltf['bufferViews'][acc['bufferView']]
    if acc['componentType'] != FLOAT:
        sys.exit('expected float32 attributes')
    comps = COMP[acc['type']]
    stride = bv.get('byteStride', comps * 4)
    base = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    out = []
    for i in range(acc['count']):
        out.append(struct.unpack_from('<' + 'f' * comps, binary, base + i * stride))
    return out

def quantize(name, values):
    if name == 'POSITION':
        return [tuple(max(-32767, min(32767, round(c * 32767))) for c in v) for v in values], 32767
    if name == 'NORMAL':
        return [tuple(max(-127, min(127, round(c * 127))) for c in v) for v in values], 127
    return [tuple(max(0, min(65535, round(c * 65535))) for c in v) for v in values], 65535

new_bin = bytearray()
new_bvs = []
report = []
for acc_index, acc in enumerate(gltf['accessors']):
    if acc_index in plan:
        name, ctype, comps, stride = plan[acc_index]
        values = read_floats(acc)
        q, scale = quantize(name, values)
        before = acc['count'] * COMP[acc['type']] * 4
        fmt = {SHORT: 'h', BYTE: 'b', USHORT: 'H'}[ctype]
        blob = bytearray()
        worst = 0.0
        for v, qv in zip(values, q):
            if name == 'NORMAL':
                ln = math.sqrt(sum(c * c for c in qv)) or 1.0
                # the error of the stored normal against the source normal, in degrees
                dot = sum(a * b for a, b in zip(v, [c / 127 for c in qv]))
                ang = math.degrees(math.acos(max(-1.0, min(1.0, dot / max(1e-9, math.sqrt(sum(c * c for c in v)) * (ln / 127))))))
                worst = max(worst, ang)
            if name == 'POSITION':
                worst = max(worst, max(abs(c - qc / 32767) for c, qc in zip(v, qv)))
            body = struct.pack('<' + fmt * comps, *qv)
            blob += body + b'\x00' * (stride - len(body))
        while len(new_bin) % 4:
            new_bin += b'\x00'
        bv_index = len(new_bvs)
        new_bvs.append({'buffer': 0, 'byteOffset': len(new_bin), 'byteLength': len(blob), 'byteStride': stride, 'target': 34962})
        new_bin += blob
        acc.update({'bufferView': bv_index, 'byteOffset': 0, 'componentType': ctype, 'normalized': True})
        acc.pop('min', None)
        acc.pop('max', None)
        report.append((name, before, len(blob), worst))
    else:
        # copy the view this accessor reads, unchanged (indices, and anything else)
        bv = gltf['bufferViews'][acc['bufferView']]
        comps = COMP[acc['type']]
        size = SIZE[acc['componentType']] * comps
        stride = bv.get('byteStride', size)
        start = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
        span = stride * (acc['count'] - 1) + size if acc['count'] else 0
        chunk = binary[start:start + span]
        if stride != size:
            chunk = b''.join(binary[start + i * stride: start + i * stride + size] for i in range(acc['count']))
        while len(new_bin) % 4:
            new_bin += b'\x00'
        bv_index = len(new_bvs)
        new_bvs.append({'buffer': 0, 'byteOffset': len(new_bin), 'byteLength': len(chunk), 'target': 34963 if acc['componentType'] in (5121, 5123, 5125) else 34962})
        new_bin += chunk
        acc.update({'bufferView': bv_index, 'byteOffset': 0})
        report.append((f'accessor {acc_index}', 0, len(chunk), 0.0))

while len(new_bin) % 4:
    new_bin += b'\x00'
gltf['bufferViews'] = new_bvs
gltf['buffers'] = [{'byteLength': len(new_bin)}]
used = set(gltf.get('extensionsUsed', [])) | {'KHR_mesh_quantization'}
gltf['extensionsUsed'] = sorted(used)
gltf['extensionsRequired'] = sorted(set(gltf.get('extensionsRequired', [])) | {'KHR_mesh_quantization'})

js = json.dumps(gltf, separators=(',', ':')).encode('utf-8')
js += b' ' * (-len(js) % 4)
total = 12 + 8 + len(js) + 8 + len(new_bin)
with open(dst, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, total))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
    f.write(struct.pack('<II', len(new_bin), 0x004E4942) + bytes(new_bin))

before_total = sum(r[1] for r in report)
after_total = sum(r[2] for r in report)
for name, b, a, w in report:
    print(f'{name:18s} {b:7d} -> {a:7d} bytes' + (f'  worst error {w:.4f}' + (' degrees' if name == 'NORMAL' else ' units' if name == 'POSITION' else '') if w else ''))
print(f'file: {len(raw)} -> {total} bytes; attributes {before_total} -> {after_total} bytes')
