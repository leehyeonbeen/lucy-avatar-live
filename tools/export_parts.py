"""Writes every part of the Sketchfab Lucy to parts.npz in glTF axes (y up, facing +z, metres).

Usage: Blender -b --factory-startup -P export_parts.py -- source/*.fbx parts.npz
"""
import sys

import bpy
import numpy as np

fbx, out = sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx)
data = {}
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    me = o.data
    me.calc_loop_triangles()
    m = np.array(o.matrix_world)
    co = np.array([v.co for v in me.vertices]) @ m[:3, :3].T + m[:3, 3]
    nm = np.array([c.vector for c in me.corner_normals]) @ np.linalg.inv(m[:3, :3])
    nm /= np.linalg.norm(nm, axis=1, keepdims=True)
    axes = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    data[o.name + "/verts"] = axes(co)
    data[o.name + "/normals"] = axes(nm)
    data[o.name + "/uv"] = np.array([l.uv for l in me.uv_layers[0].data])
    data[o.name + "/corner"] = np.array([l.vertex_index for l in me.loops])
    data[o.name + "/tris"] = np.array([t.loops for t in me.loop_triangles])
    data[o.name + "/mat"] = np.array([t.material_index for t in me.loop_triangles])
    data[o.name + "/names"] = np.array([x.name for x in me.materials])
np.savez(out, **data)
print("parts", len(data) // 7)
