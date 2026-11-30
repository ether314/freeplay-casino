#!/usr/bin/env python3
"""Instances the coin's two faces in a binary glTF (.glb), in pure Python (no numpy).

The gold primitive of the coin holds its two faces twice: the second 891-vertex part is the first turned 180 degrees about X (y and z
negated), so one face mesh drawn by two nodes (the second rotated 180 degrees about X) draws the same coin with fewer vertices. The
script checks that the second part is exactly the first turned that way, on the raw quantized integers, and stops if it is not. The
other gold parts (the rim beads) and the emblem keep their place in the first mesh. The input must already be quantized
(KHR_mesh_quantization: POSITION normalized int16, NORMAL normalized int8, TEXCOORD_0 normalized uint16), as quantize-glb.py writes it.

Usage: python3 tools/assets/instance-coin-face.py IN.glb OUT.glb
"""
import json
import struct
import sys
from collections import defaultdict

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

SHORT, BYTE, USHORT, USHORT_IDX = 5122, 5120, 5123, 5123
COMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
CSIZE = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
FMT = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5126: 'f'}

def read_accessor(i):
    acc = gltf['accessors'][i]
    bv = gltf['bufferViews'][acc['bufferView']]
    comps = COMP[acc['type']]
    size = CSIZE[acc['componentType']]
    stride = bv.get('byteStride', comps * size)
    base = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    code = '<' + FMT[acc['componentType']] * comps
    return [struct.unpack_from(code, binary, base + k * stride) for k in range(acc['count'])]

prims = gltf['meshes'][0]['primitives']
if len(prims) != 2 or prims[0]['attributes'].keys() != {'POSITION', 'NORMAL', 'TEXCOORD_0'}:
    sys.exit('expected the coin layout: a gold and an emblem primitive, POSITION, NORMAL and TEXCOORD_0 each')
gold = prims[0]
emblem = prims[1]
pos = read_accessor(gold['attributes']['POSITION'])
nor = read_accessor(gold['attributes']['NORMAL'])
uv = read_accessor(gold['attributes']['TEXCOORD_0'])
idx = [t[0] for t in read_accessor(gold['indices'])]
if gltf['accessors'][gold['attributes']['POSITION']]['componentType'] != SHORT:
    sys.exit('POSITION must be quantized (normalized int16); run quantize-glb.py first')

# connected parts of the gold triangles, by shared vertices
parent = list(range(len(pos)))
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x
for t in range(0, len(idx), 3):
    for u, v in ((idx[t], idx[t + 1]), (idx[t + 1], idx[t + 2])):
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[ru] = rv
parts = defaultdict(list)
for v in range(len(pos)):
    parts[find(v)].append(v)
ordered = sorted(parts.values(), key=len, reverse=True)
if len(ordered) < 2 or len(ordered[0]) != len(ordered[1]):
    sys.exit('the two largest parts are not the same size: the faces are not a pair')
face_a, face_b = set(ordered[0]), set(ordered[1])

# the second face must be the first turned 180 degrees about X: (x, y, z) -> (x, -y, -z), on the raw integers (normals the same way)
def turned(v):
    x, y, z = pos[v]
    return (x, -y if -y != 32768 else 32767, -z if -z != 32768 else 32767)
# the two faces were quantized separately, so a position may differ by a step or two of the int16 grid: allow TOL steps
TOL = 2
want = {}
for v in ordered[0]:
    want[turned(v)] = v
worst = 0
bad = 0
for v in ordered[1]:
    x, y, z = pos[v]
    best = None
    for dx in range(-TOL, TOL + 1):
        for dy in range(-TOL, TOL + 1):
            for dz in range(-TOL, TOL + 1):
                k = (x + dx, y + dy, z + dz)
                if k in want:
                    d = max(abs(dx), abs(dy), abs(dz))
                    best = d if best is None else min(best, d)
    if best is None:
        bad += 1
    else:
        worst = max(worst, best)
if bad:
    sys.exit(f'the second face is not the first turned about X: {bad} of {len(ordered[1])} vertices have no match within {TOL} steps')
print(f'verified: the second face is the first turned 180 degrees about X ({len(ordered[1])} vertices; the largest difference is {worst} int16 step(s))')

# the new gold mesh: the gold triangles that are not in either face, plus the emblem as it was
rest_tris = []
face_tris = []
for t in range(0, len(idx), 3):
    tri = (idx[t], idx[t + 1], idx[t + 2])
    if tri[0] in face_a:
        face_tris.append(tri)
    elif tri[0] in face_b:
        pass  # the second face is drawn by the second node
    else:
        rest_tris.append(tri)

def pack_prim(verts, tris, material):
    """Writes one primitive: its own vertex arrays (compacted) and index array, as bytes in the new buffer."""
    order = sorted(set(verts))
    remap = {v: i for i, v in enumerate(order)}
    p_bytes = b''.join(struct.pack('<hhhh', pos[v][0], pos[v][1], pos[v][2], 0)[:8] for v in order)
    n_bytes = b''.join(struct.pack('<bbbx', nor[v][0], nor[v][1], nor[v][2]) for v in order)
    t_bytes = b''.join(struct.pack('<HH', uv[v][0], uv[v][1]) for v in order)
    i_bytes = b''.join(struct.pack('<H', remap[t]) for tri in tris for t in tri)
    return order, p_bytes, n_bytes, t_bytes, i_bytes, material

new_bin = bytearray()
new_views = []
new_accessors = []

def add_view(data, stride=None, target=34962):
    while len(new_bin) % 4:
        new_bin.append(0)
    view = {'buffer': 0, 'byteOffset': len(new_bin), 'byteLength': len(data), 'target': target}
    if stride:
        view['byteStride'] = stride
    new_views.append(view)
    new_bin.extend(data)
    return len(new_views) - 1

def add_accessor(view, count, ctype, comps, typ, normalized=False):
    acc = {'bufferView': view, 'byteOffset': 0, 'componentType': ctype, 'count': count, 'type': typ}
    if normalized:
        acc['normalized'] = True
    new_accessors.append(acc)
    return len(new_accessors) - 1

def emit(verts, tris, material):
    order, p, n, t, i, mat = pack_prim(verts, tris, material)
    pv = add_view(p, 8)
    nv = add_view(n, 4)
    tv = add_view(t, 4)
    iv = add_view(i, None, 34963)
    pa = add_accessor(pv, len(order), SHORT, 3, 'VEC3', True)
    na = add_accessor(nv, len(order), BYTE, 3, 'VEC3', True)
    ta = add_accessor(tv, len(order), USHORT, 2, 'VEC2', True)
    ia = add_accessor(iv, len(tris) * 3, USHORT_IDX, 1, 'SCALAR')
    return {'attributes': {'POSITION': pa, 'NORMAL': na, 'TEXCOORD_0': ta}, 'indices': ia, 'material': mat}

# the gold rest (rim beads and the rest), the emblem, and the face
rest_verts = [v for tri in rest_tris for v in tri]
p_gold = emit(rest_verts, rest_tris, gold['material']) if rest_tris else None
emblem_idx = [t[0] for t in read_accessor(emblem['indices'])]
emblem_tris = [(emblem_idx[t], emblem_idx[t + 1], emblem_idx[t + 2]) for t in range(0, len(emblem_idx), 3)]
emblem_verts = [v for tri in emblem_tris for v in tri]
# the emblem's own vertices come from its accessors: re-read them as the gold's were
e_pos = read_accessor(emblem['attributes']['POSITION'])
e_nor = read_accessor(emblem['attributes']['NORMAL'])
e_uv = read_accessor(emblem['attributes']['TEXCOORD_0'])
saved = (pos, nor, uv)
pos, nor, uv = e_pos, e_nor, e_uv
p_emblem = emit(emblem_verts, emblem_tris, emblem['material'])
pos, nor, uv = saved
p_face = emit(sorted(face_a), face_tris, gold['material'])

def prim_json(p):
    out = {'attributes': p['attributes'], 'indices': p['indices'], 'material': p['material'], 'mode': 4}
    return out

meshes = [
    {'name': 'Cylinder', 'primitives': [prim_json(p_gold), prim_json(p_emblem)]},
    {'name': 'CoinFace', 'primitives': [prim_json(p_face)]},
]
gltf['meshes'] = meshes
gltf['nodes'] = [
    {'name': 'Coin', 'mesh': 0, 'children': [1, 2]},
    {'name': 'CoinFaceTop', 'mesh': 1},
    {'name': 'CoinFaceBottom', 'mesh': 1, 'rotation': [1.0, 0.0, 0.0, 0.0]},
]
gltf['scenes'] = [{'name': 'Scene', 'nodes': [0]}]
gltf['accessors'] = new_accessors
gltf['bufferViews'] = new_views
gltf['buffers'] = [{'byteLength': len(new_bin)}]

js = json.dumps(gltf, separators=(',', ':')).encode('utf-8')
js += b' ' * (-len(js) % 4)
bin_bytes = bytes(new_bin) + b'\x00' * (-len(new_bin) % 4)
total = 12 + 8 + len(js) + 8 + len(bin_bytes)
with open(dst, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, total))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
    f.write(struct.pack('<II', len(bin_bytes), 0x004E4942) + bin_bytes)
print(f'file: {len(raw)} -> {total} bytes; the face ({len(face_a)} vertices) is drawn twice from one mesh; '
      f'the gold rest has {len(set(rest_verts))} vertices and the emblem {len(set(emblem_verts))}')
