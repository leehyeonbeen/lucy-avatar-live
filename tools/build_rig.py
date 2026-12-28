#!/usr/bin/env python3
"""Rigs the Sketchfab Lucy and writes lucy.vrm (VRM 1.0).

Usage: python build_rig.py FOLDER     FOLDER has parts.npz from export_parts.py, textures/ and hands.vrm; ./install.sh --model runs both

The mesh stays exactly as modelled: its pose is the bind pose, and the file's rest pose is a T-pose, so she looks
like the original whenever the bones return to the modelled angles. Hands come from the free VRoid Lucy because the
original hands are clasped behind her back.
Model: "LUCY (EDGERUNNER)" by Adwerd.Jr. (CC BY-NC 4.0). Hands: "Lucy [VRoid] [CyberPunk]" by Kaoz.
"""
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(sys.argv[1]).resolve()
TEX = HERE / "textures"
KAOZ = HERE / "hands.vrm"
OUT = HERE / "lucy.vrm"
D = np.load(HERE / "parts.npz")
V = lambda *a: np.array(a, float)
unit = lambda a: a / np.linalg.norm(a)
UP, FRONT = V(0, 1, 0), V(0, 0, 1)


def smooth(lo, hi, x):
    t = np.clip((np.asarray(x, float) - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def yaw(deg):
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def pitch(deg):
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def turn(rest, front_rest, now, front_now):
    """Rotation that takes direction `rest` to `now` while keeping the front side towards `front_now`."""
    def basis(d, f):
        d = unit(d); f = unit(f - d * (f @ d))
        return np.stack([d, f, np.cross(d, f)], 1)
    return basis(now, front_now) @ basis(rest, front_rest).T


# ---- joints read from the front and side plans (metres, y up, she faces +z) ----
J = {
    "hips": V(.045, .985, -.075), "spine": V(.044, 1.10, -.060), "chest": V(.043, 1.215, -.055),
    "upperChest": V(.042, 1.31, -.068), "neck": V(.038, 1.445, -.080), "head": V(.040, 1.515, -.072),
    "rightShoulder": V(.015, 1.415, -.088), "rightUpperArm": V(-.058, 1.405, -.095),
    "rightLowerArm": V(-.064, 1.190, -.168), "rightHand": V(-.061, .985, -.206),
    "leftShoulder": V(.066, 1.418, -.087), "leftUpperArm": V(.137, 1.413, -.093),
    "leftLowerArm": V(.127, 1.195, -.165), "leftHand": V(.086, 1.000, -.213),
    "rightUpperLeg": V(-.030, .945, -.055), "rightLowerLeg": V(-.048, .575, -.002), "rightFoot": V(-.078, .125, .065),
    "leftUpperLeg": V(.118, .945, -.085), "leftLowerLeg": V(.087, .575, -.095), "leftFoot": V(.056, .125, -.093),
}
PARENT = {
    "hips": None, "spine": "hips", "chest": "spine", "upperChest": "chest", "neck": "upperChest", "head": "neck",
    "leftEye": "head", "rightEye": "head",
}
for s in ("left", "right"):
    PARENT.update({s + "Shoulder": "upperChest", s + "UpperArm": s + "Shoulder", s + "LowerArm": s + "UpperArm", s + "Hand": s + "LowerArm",
                   s + "UpperLeg": "hips", s + "LowerLeg": s + "UpperLeg", s + "Foot": s + "LowerLeg", s + "Toes": s + "Foot"})

# Head frame from the eyelashes, which are mirror images of each other.
lash = D["eyelash/verts"]
side = lash[:, 0] < .06
mid = lambda a: (a.min(0) + a.max(0)) / 2
across = unit(mid(lash[~side]) - mid(lash[side]))
face_front = unit(np.cross(across, UP))
HEAD = np.stack([across, np.cross(face_front, across), face_front], 1)
FACE = (mid(lash[side]) + mid(lash[~side])) / 2
print("head roll %.1f yaw %.1f" % (np.degrees(np.arctan2(across[1], across[0])), np.degrees(np.arctan2(face_front[0], face_front[2]))))
face = lambda p: (p - FACE) @ HEAD

pelvis = unit((J["leftUpperLeg"] - J["rightUpperLeg"]) * V(1, 0, 1))
pelvis_yaw = np.degrees(np.arctan2(-pelvis[2], pelvis[0]))
print("pelvis yaw %.1f" % pelvis_yaw)
Q = {"hips": yaw(pelvis_yaw), "spine": yaw(pelvis_yaw * .6), "chest": yaw(pelvis_yaw * .25), "upperChest": np.eye(3),
     "neck": yaw(4), "head": HEAD, "leftShoulder": np.eye(3), "rightShoulder": np.eye(3)}
for s, x in (("left", 1), ("right", -1)):
    up, lo, ha = J[s + "UpperArm"], J[s + "LowerArm"], J[s + "Hand"]
    Q[s + "UpperArm"] = turn(V(x, 0, 0), FRONT, lo - up, FRONT)
    Q[s + "LowerArm"] = Q[s + "Hand"] = turn(V(x, 0, 0), FRONT, ha - lo, FRONT)

# Feet: the direction of each boot on the floor and how far its heel is lifted.
boot = D["boot/verts"]
for s, own in (("right", boot[:, 0] < .008), ("left", boot[:, 0] >= .008)):
    b = boot[own]; low = b[b[:, 1] < .075]
    c = low.mean(0); axis = np.linalg.svd((low - c)[:, [0, 2]], full_matrices=False)[2][0]
    axis = axis if axis[1] > 0 else -axis
    along = (low - c)[:, [0, 2]] @ axis
    toe, heel = low[along > np.quantile(along, .8)][:, 1].min(), low[along < np.quantile(along, .2)][:, 1].min()
    turned = np.degrees(np.arctan2(axis[0], axis[1])); lift = np.degrees(np.arctan2(heel - toe, .6 * (along.max() - along.min())))
    print(s, "foot yaw %.1f heel lift %.1f length %.3f" % (turned, lift, along.max() - along.min()))
    Q[s + "Foot"] = Q[s + "Toes"] = yaw(turned) @ pitch(lift)
    J[s + "Toes"] = V(c[0], .045, c[2]) + V(axis[0], 0, axis[1]) * .035
    forward = V(axis[0], 0, axis[1])
    Q[s + "UpperLeg"] = turn(-UP, FRONT, J[s + "LowerLeg"] - J[s + "UpperLeg"], unit(forward + FRONT))
    Q[s + "LowerLeg"] = turn(-UP, FRONT, J[s + "Foot"] - J[s + "LowerLeg"], unit(forward + FRONT))

# Eyes: the irises were modelled looking to one side. The pivot sits behind them; looking ahead is the rest pose.
EYE_DEPTH = .030
iris = D["eyes/verts"]
pair = [mid(face(iris[own])) for own in (iris[:, 0] < .06, iris[:, 0] >= .06)]
look = np.degrees(np.arcsin((pair[0][0] + pair[1][0]) / 2 / EYE_DEPTH))
for s, own in (("right", iris[:, 0] < .06), ("left", iris[:, 0] >= .06)):
    c = mid(face(iris[own]))
    Q[s + "Eye"] = HEAD @ yaw(look)
    J[s + "Eye"] = FACE + HEAD @ c - Q[s + "Eye"] @ V(0, 0, EYE_DEPTH)

print("eyes turned %.1f" % look)

# ---- hair springs: the long lock (her left) and the short one (her right) ----
SPRINGS = {"lockL": [V(.112, 1.560, .012), V(.116, 1.500, .018), V(.108, 1.440, .026), V(.094, 1.376, .034)],
           "lockR": [V(-.022, 1.560, .010), V(-.018, 1.515, .014), V(-.008, 1.470, .018)]}
for name, chain in SPRINGS.items():
    for i, p in enumerate(chain):
        J[f"{name}{i}"] = p; Q[f"{name}{i}"] = HEAD; PARENT[f"{name}{i}"] = f"{name}{i - 1}" if i else "head"


# ---- weights: smooth functions of position, so layers of clothing move together ----
def chain(p, value, joints):
    """joints: [(bone, start, blend)] along a rising `value`; each bone takes over from the one before."""
    out, left = {}, np.ones(len(p))
    for bone, start, blend in reversed(joints):
        w = left * (smooth(start - blend, start + blend, value) if start is not None else 1)
        out[bone] = w; left = left - w
    return out


def torso(p):
    return chain(p, p[:, 1], [("hips", None, 0), ("spine", 1.10, .05), ("chest", 1.215, .05), ("upperChest", 1.31, .05), ("neck", 1.452, .022)])


def mix(a, b, w):
    out = {k: v * (1 - w) for k, v in a.items()}
    for k, v in b.items():
        out[k] = out.get(k, 0) + v * w
    return out


def leg(p, s):
    knee, ankle, hip = J[s + "LowerLeg"], J[s + "Foot"], J[s + "UpperLeg"]
    k = smooth(-.045, .045, (p - knee) @ unit(unit(knee - hip) + unit(ankle - knee)))
    a = smooth(-.03, .02, (p - ankle) @ -UP)
    ahead = Q[s + "Foot"] @ FRONT
    t = smooth(-.02, .02, (p - J[s + "Toes"]) @ ahead) * a
    return {s + "UpperLeg": 1 - k, s + "LowerLeg": k * (1 - a), s + "Foot": k * a * (1 - t), s + "Toes": k * a * t}


def pieces(count, corner, tris):
    """Number of the connected piece each vertex belongs to."""
    label = np.arange(count)
    edges = np.concatenate([corner[tris][:, [0, 1]], corner[tris][:, [1, 2]]])
    while True:
        low = np.minimum(label[edges[:, 0]], label[edges[:, 1]]); new = label.copy()
        np.minimum.at(new, edges[:, 0], low); np.minimum.at(new, edges[:, 1], low)
        if (new == label).all():
            return label
        label = new


def lower_body(p, right=None):
    """Hips and thighs. The thigh takes over below the hip joint. right: 1 where a piece belongs to her right leg."""
    if right is None:
        right = smooth(.004, -.004, p[:, 0] - .042)
    return mix(torso(p), mix(leg(p, "left"), leg(p, "right"), right), smooth(1.005, .895, p[:, 1]))


def arm(p, s):
    elbow, wrist, shoulder = J[s + "LowerArm"], J[s + "Hand"], J[s + "UpperArm"]
    e = smooth(-.035, .035, (p - elbow) @ unit(unit(elbow - shoulder) + unit(wrist - elbow)))
    return {s + "UpperArm": 1 - e, s + "LowerArm": e}


def jacket(p, corner, tris):
    """The hem, the front and the middle of the back follow the chest, the sleeves follow the arms.

    She was modelled with her arms against her back, so distance cannot tell a sleeve from the back panel. What lies
    between the two is worked out along the cloth instead, like heat spreading from the sleeves to the hem.
    """
    t = corner[tris]
    edges = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    pairs, count = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    hem = np.zeros(len(p), bool); hem[pairs[count == 1].ravel()] = True
    stiff = 1 / np.maximum(np.linalg.norm(p[pairs[:, 0]] - p[pairs[:, 1]], axis=1), 1e-4)
    out = torso(np.minimum(p, V(9, 1.40, 9)))
    for s, x in (("right", -1), ("left", 1)):
        beside = (p[:, 0] - J[s + "UpperArm"][0]) * x
        hot = (beside > -.10) & (p[:, 2] < -.03) & ((p[:, 1] < 1.215) | (beside > .035))
        cold = ~hot & ((hem & (p[:, 1] < 1.30)) | (beside < -.055) | (p[:, 2] > -.02))
        w = hot.astype(float)
        for _ in range(3000):
            total, share = np.zeros(len(p)), np.zeros(len(p))
            for a, b in ((0, 1), (1, 0)):
                np.add.at(total, pairs[:, a], stiff * w[pairs[:, b]]); np.add.at(share, pairs[:, a], stiff)
            new = np.where(hot, 1, np.where(cold, 0, total / np.maximum(share, 1e-9)))
            if np.abs(new - w).max() < 1e-5:
                break
            w = new
        out = mix(out, arm(p, s), smooth(.12, .92, w))
    return out


def head(p):
    """The neck tube bends; everything above the jaw line is rigid."""
    s = (p[:, 1] - 1.50) + .7 * (p[:, 2] + .06)
    low = {"neck": smooth(1.43, 1.46, p[:, 1]), "upperChest": 1 - smooth(1.43, 1.46, p[:, 1])}
    return mix(low, {"head": np.ones(len(p))}, smooth(-.030, .010, s))


def hair(p):
    out = {"head": np.ones(len(p))}
    for name, zone in (("lockL", (p[:, 0] > .078) & (p[:, 2] > -.016)), ("lockR", (p[:, 0] < .012) & (p[:, 2] > -.030))):
        c = SPRINGS[name]
        steps = chain(p, -p[:, 1], [("head", None, 0)] + [(f"{name}{i}", -(q[1] + (.0 if i else -.012)), .014) for i, q in enumerate(c[:-1])])
        out = mix(out, steps, zone.astype(float))
    return out


def shoulder(p):
    out = {}
    right = (p[:, 0] < .04).astype(float)
    return mix(arm(p, "left"), arm(p, "right"), right)


def forearm(p):
    right = (p[:, 0] < .0).astype(float)
    one = np.ones(len(p))
    return mix({"leftLowerArm": one}, {"rightLowerArm": one}, right)


def eyes(p):
    right = (p[:, 0] < .06).astype(float)
    return {"rightEye": right, "leftEye": 1 - right}


def suit(p):
    """Bodysuit: the torso, with the shoulder straps moving a little with the collar bones."""
    out = lower_body_soft(p)
    for s, x in (("right", -1), ("left", 1)):
        w = .45 * smooth(1.39, 1.44, p[:, 1]) * smooth(.035, .07, (p[:, 0] - .040) * x)
        out = mix(out, {s + "Shoulder": np.ones(len(p))}, w)
    return out


def lower_body_soft(p):
    """Suit between the legs stays with the hips."""
    return torso(p)


def boots(p, right):
    """The knee guard is part of the boot, so it turns with the shin."""
    out = lower_body(p, right)
    for s in ("left", "right"):
        out[s + "LowerLeg"] = out[s + "LowerLeg"] + out[s + "UpperLeg"]; out[s + "UpperLeg"] = 0 * out[s + "UpperLeg"]
    return out


rigid = lambda bone: (lambda p: {bone: np.ones(len(p))})
RULE = {"arm": forearm, "belt": torso, "belt1": torso, "body6": torso, "boot": boots, "boot_strap": boots, "eye_shadow": rigid("head"),
        "Eyebrow": rigid("head"), "eyelash": rigid("head"), "eyes": eyes, "Hair1": hair, "Head": head, "hip": torso, "leg": lower_body,
        "leg1": lower_body, "Scalp": rigid("head"), "shorts": lower_body, "shoulder": shoulder, "suit2": suit, "tools": rigid("hips")}
SAME = {"Head2": "Head", "suit3": "suit2", "shoulder1": "shoulder"}

# ---- face shapes, worked out in the head frame in metres ----
hv, hc, ht = D["Head/verts"], D["Head/corner"], D["Head/tris"]
hf, huv = face(hv), D["Head/uv"]
tile = np.floor(huv[ht].mean(1))[:, 0]
centre_uv = huv[ht].mean(1) - np.stack([tile, 0 * tile], 1)
pocket = np.zeros(len(ht), bool)
for u, v in ((.105, .342), (.895, .363)):
    pocket |= (tile == 2) & (np.hypot(centre_uv[:, 0] - u, centre_uv[:, 1] - v) < .1)
in_pocket = np.zeros(len(hv), bool); in_pocket[hc[ht[pocket]].ravel()] = True
in_skin = np.zeros(len(hv), bool); in_skin[hc[ht[~pocket]].ravel()] = True
rim = in_pocket & in_skin
print("eye pocket triangles", pocket.sum(), "rim vertices", rim.sum())

LIDS = {}
for s, x in (("right", -1), ("left", 1)):
    r = np.where(rim & (hf[:, 0] * x > 0))[0]
    q = hf[r]; lo, hi = q[q[:, 0].argmin()], q[q[:, 0].argmax()]
    line = lo[1] + (q[:, 0] - lo[0]) / (hi[0] - lo[0]) * (hi[1] - lo[1])
    top, low = q[q[:, 1] >= line - 1e-6], q[q[:, 1] <= line + 1e-6]
    top, low = top[top[:, 0].argsort()], low[low[:, 0].argsort()]
    LIDS[s] = (top, low)
    print(s, "eye x %.1f..%.1f mm, open %.1f mm" % (lo[0] * 1e3, hi[0] * 1e3, (np.interp(q[:, 0].mean(), top[:, 0], top[:, 1]) - np.interp(q[:, 0].mean(), low[:, 0], low[:, 1])) * 1e3))


def lids(q, s, tight=False):
    """Rim heights and depths above and below each point, and where the closed lid lies. tight: squeezed shut, so the lower lid
    comes up to meet it and the line runs down towards the nose."""
    top, low = LIDS[s]
    x = np.clip(q[:, 0], top[0, 0], top[-1, 0])
    yt, yl = np.interp(x, top[:, 0], top[:, 1]), np.interp(x, low[:, 0], low[:, 1])
    zt, zl = np.interp(x, top[:, 0], top[:, 2]), np.interp(x, low[:, 0], low[:, 2])
    edge = smooth(top[0, 0] - .008, top[0, 0], q[:, 0]) * smooth(top[-1, 0] + .008, top[-1, 0], q[:, 0])
    meet = yl + (.52 * (yt - yl) - .0030 * smooth(.052, .022, np.abs(q[:, 0] - FACE_MID)) if tight else .22 * (yt - yl))
    return yt, yl, zt, zl, meet, np.maximum(zt, zl) + .0012, edge


def blink_skin(q, movable, tight=False):
    out = np.zeros_like(q)
    for s, x in (("right", -1), ("left", 1)):
        own = movable & ((q[:, 0] - FACE_MID) * x > 0) & (q[:, 2] > -.045)
        yt, yl, zt, zl, yc, zc, edge = lids(q, s, tight)
        above = own * edge * np.where(q[:, 1] >= (yt + yl) / 2, smooth(.016, 0, q[:, 1] - yt), 0)
        below = own * edge * np.where(q[:, 1] < (yt + yl) / 2, smooth(.009, 0, yl - q[:, 1]), 0)
        out[:, 1] += above * (yc - yt) + below * (yc - yl)
        out[:, 2] += above * (zc - zt) + below * (zc - zl)
    return out


def blink_lash(q, tight=False):
    out = np.zeros_like(q)
    for s, x in (("right", -1), ("left", 1)):
        own = (q[:, 0] - FACE_MID) * x > 0
        yt, yl, zt, zl, yc, zc, _ = lids(q, s, tight)
        out[own, 1] = (yc + np.clip(q[:, 1] - yt, -.002, .004) * .6 - q[:, 1])[own]
        out[own, 2] = (zc + .0012 - np.minimum(q[:, 2], zc + .0012))[own]
    return out


FACE_MID = 0.0

# Mouth: the skin and the inside of the mouth are separate islands in the texture. The vertices they share are the
# line between the lips; its left and right ends are the corners of the mouth.
front = hf[:, 2] > -.02
middle = hf[np.where(front)[0][hf[front][:, 2].argmax()], 0]
where = hf[hc[ht]].mean(1)
cavity = (tile == 2) & (np.abs(centre_uv[:, 0] - .5) < .16) & (centre_uv[:, 1] < .30) & (centre_uv[:, 1] > .15) & (np.abs(where[:, 0] - middle) < .03) & (where[:, 1] > -.09) & (where[:, 1] < -.04)
in_cavity = np.zeros(len(hv), bool); in_cavity[hc[ht[cavity]].ravel()] = True
in_face = np.zeros(len(hv), bool); in_face[hc[ht[~cavity]].ravel()] = True
ring = np.where(in_cavity & in_face & (hf[:, 2] > -.01))[0]
near = {}
for a, b, c in hc[ht]:
    for i, j in ((a, b), (b, c), (c, a)):
        near.setdefault(i, set()).add(j); near.setdefault(j, set()).add(i)
ends = ring[hf[ring][:, 0].argmin()], ring[hf[ring][:, 0].argmax()]
members, arcs = set(ring.tolist()), []
for first in [k for k in near[ends[0]] if k in members]:
    path = [ends[0], first]
    while path[-1] != ends[1]:
        ahead = [k for k in near[path[-1]] if k in members and k not in path]
        if not ahead:
            break
        path.append(min(ahead, key=lambda k: np.linalg.norm(hf[k] - hf[path[-1]])))
    arcs.append(path)
arcs = [a for a in arcs if a[-1] == ends[1]]


def beyond(arc):
    """Mean height of the skin next to an arc. The closed lips overlap, so the first rows of skin do not tell them apart."""
    seen, row = set(members), set(arc[3:-3])
    for _ in range(5):
        row = {k for v in row for k in near[v] if k not in seen and not in_cavity[k]}; seen |= row
    return np.mean([hf[k, 1] for k in row])


arcs.sort(key=beyond)
LOWER, UPPER = np.array(arcs[0]), np.array(arcs[-1])
corner_l, corner_r = hf[ends[0]], hf[ends[1]]
# The lip line closes the mouth off, so everything connected to the inside without crossing it is inside.
ring = np.unique(np.concatenate([LOWER, UPPER])); on_ring = np.isin(np.arange(len(hv)), ring)
while True:
    wet = np.zeros(len(hv), bool); wet[hc[ht[cavity]].ravel()] = True; wet &= ~on_ring
    grown = cavity | wet[hc[ht]].any(1)
    if grown.sum() == cavity.sum():
        break
    cavity = grown
in_cavity = np.zeros(len(hv), bool); in_cavity[hc[ht[cavity]].ravel()] = True
HALF = (corner_r[0] - corner_l[0]) / 2; middle = (corner_r[0] + corner_l[0]) / 2
print("lips: corners %.1f and %.1f mm, upper %d lower %d vertices, cavity triangles %d" % (corner_l[0] * 1e3, corner_r[0] * 1e3, len(UPPER), len(LOWER), cavity.sum()))

# How far a change at the lips spreads: every free vertex becomes the average of its neighbours.
region = (np.abs(hf[:, 0] - middle) < .045) & (hf[:, 1] < -.034) & (hf[:, 1] > -.098) & (hf[:, 2] > -.035)
free = np.where((region | in_cavity) & ~np.isin(np.arange(len(hv)), ring))[0]
place = {v: k for k, v in enumerate(free)}
A = np.zeros((len(free), len(free))); B = np.zeros((len(free), len(hv)))
for v, k in place.items():
    for n in near[v]:
        w = 1 / max(np.linalg.norm(hf[v] - hf[n]), 1e-4); A[k, k] += w
        if n in place:
            A[k, place[n]] -= w
        else:
            B[k, n] += w
SPREAD = np.linalg.solve(A, B)
CHIN = hf[(np.abs(hf[:, 0] - middle) < .012) & (hf[:, 2] > .0), 1].min()
print("chin at %.1f mm" % (CHIN * 1e3))


def mouth(q, drop, wide, chin, lift):
    """drop: metres the lower lip falls, wide: change of the half width, chin: metres the chin falls, lift: rise of the upper lip."""
    out = np.zeros_like(q)
    x = np.clip((q[:, 0] - middle) / HALF, -1, 1)
    bow = np.sqrt(np.clip(1 - x ** 2, 0, 1))
    out[ring, 0] = x[ring] * wide
    out[UPPER, 1] = bow[UPPER] * lift
    out[LOWER[1:-1], 1] = -bow[LOWER[1:-1]] * drop
    out[list(ends), 1] = -.12 * drop
    out[free] = (SPREAD @ out)
    skin = region & ~in_cavity
    # The chin does not follow the lip: it keeps its shape and falls by its own amount, or her face would grow longer with each word.
    out[skin & ~on_ring, 1] *= smooth(CHIN + .003, CHIN + .017, q[skin & ~on_ring, 1])
    out[skin, 1] -= (chin * smooth(CHIN + .022, CHIN + .004, q[:, 1]) * smooth(.045, .018, np.abs(q[:, 0] - middle)) * smooth(-.035, -.0, q[:, 2]))[skin]
    return out


SHAPES = {"aa": (.0098, -.0026, .0020, .0014), "ih": (.0042, .0010, .0005, .0005), "ou": (.0050, -.0075, .0006, .0010),
          "ee": (.0050, .0017, .0007, .0008), "oh": (.0088, -.0060, .0016, .0014)}
SMILE = "happy"


def smile(q):
    out = np.zeros_like(q)
    x = np.clip((q[:, 0] - middle) / HALF, -1, 1)
    out[ring, 1] = (.0042 * np.abs(x) ** 2.5)[ring]; out[ring, 0] = (.0018 * x)[ring]
    out[free] = SPREAD @ out
    return out


def temper(q, closing):
    """Angry and surprised eyes, made from the way the lids close: lowered towards the nose, or opened further."""
    inner = smooth(.056, .024, np.abs(q[:, 0] - FACE_MID))[:, None]
    return closing * (.05 + .17 * inner), closing * -.13


def frown(q):
    out = np.zeros_like(q)
    x = np.clip((q[:, 0] - middle) / HALF, -1, 1)
    out[ring, 1] = (-.0056 * np.abs(x) ** 2 + .0020 * (1 - x ** 2))[ring]; out[ring, 0] = (-.0022 * x)[ring]
    out[free] = SPREAD @ out
    return out


def brows(q):
    """The inner ends drop when she is angry; the whole brow rises when she is surprised."""
    angry, surprised = np.zeros_like(q), np.zeros_like(q)
    inner = smooth(.062, .018, np.abs(q[:, 0] - FACE_MID))
    angry[:, 1] = .0015 - .0060 * inner; angry[:, 0] = -np.sign(q[:, 0] - FACE_MID) * .0012; angry[:, 2] = .0012
    surprised[:, 1] = .0045 + .001 * inner; surprised[:, 2] = .0032
    return angry, surprised


def ponder(q):
    """Lips pushed together and to one side."""
    out = np.zeros_like(q)
    x = np.clip((q[:, 0] - middle) / HALF, -1, 1)
    out[ring, 0] = (-.0052 * x + .0032)[ring]; out[ring, 1] = (.0016 * x - .0016 * np.abs(x) ** 2)[ring]
    out[free] = SPREAD @ out
    return out


def grimace(q):
    """Teeth clenched: the lips drawn apart and to the sides, their corners pulled down."""
    out = np.zeros_like(q)
    x = np.clip((q[:, 0] - middle) / HALF, -1, 1)
    out[ring, 1] = (-.0036 * np.abs(x) ** 2.2)[ring]
    out[free] = SPREAD @ out
    return out + mouth(q, .0036, .0040, 0, .0040)


def flat(q):
    """The corners of her mouth, which are drawn turned up, brought down. How much of it is needed depends on her head, see showFace()."""
    out = np.zeros_like(q)
    x = np.clip((q[:, 0] - middle) / HALF, -1, 1)
    out[ring, 1] = (-.0130 * np.abs(x) ** 2 + .0018 * (1 - x ** 2))[ring]
    out[free] = SPREAD @ out
    return out


def short(q):
    """A shorter, rounder chin for a bowed head. Its tip lies 2 cm before the jaw beside it, so seen from above it hangs down by itself."""
    out = np.zeros_like(q)
    x = np.abs(q[:, 0] - middle); front = smooth(-.055, -.005, q[:, 2])
    low = smooth(-.052, CHIN + .004, q[:, 1]) * front; tip = np.exp(-(x / .021) ** 2)
    out[:, 1] = .0060 * smooth(-.005, CHIN + .002, q[:, 1]) * front + .0080 * low * tip
    out[:, 2] = -.0030 * low * tip  # hardly: pushed in, it looked crushed from the side
    out[:, 0] = np.sign(q[:, 0] - middle) * .0030 * low * np.exp(-((x - .024) / .013) ** 2)
    return out


def calm(q):
    """The inner ends of her brows, which are drawn low as if she was cross, a little higher."""
    out = np.zeros_like(q); out[:, 1] = .0052 * smooth(.062, .018, np.abs(q[:, 0] - FACE_MID)); out[:, 2] = .0010
    return out


def one_brow(q):
    """One brow up, the other pulled down towards the nose."""
    out = np.zeros_like(q)
    inner = smooth(.062, .018, np.abs(q[:, 0] - FACE_MID)); up = q[:, 0] > FACE_MID
    out[:, 1] = np.where(up, .0050 + .0012 * inner, .0004 - .0062 * inner); out[:, 0] = np.where(up, 0, .0014); out[:, 2] = np.where(up, .0030, .0012)
    return out


def head_shapes(q, movable):
    s = {"blink": blink_skin(q, movable)}
    for x, name in ((-1, "blinkRight"), (1, "blinkLeft")):
        s[name] = s["blink"] * ((q[:, 0] - FACE_MID) * x > 0)[:, None]
    for name, amounts in SHAPES.items():
        s[name] = mouth(q, *amounts)
    s[SMILE] = smile(q)
    angry, surprised = temper(q, s["blink"])
    s["angry"], s["surprised"] = angry + frown(q), surprised
    s["think"] = s["blinkRight"] * .20 + s["blinkLeft"] * .02 + ponder(q)
    s["wince"] = blink_skin(q, movable, True) + grimace(q)
    s["flat"] = flat(q)
    s["short"] = short(q)
    if len(q) == len(in_cavity):
        inside = in_cavity.copy(); inside[ring] = False; s["short"][inside] += V(0, .0035, -.0045)  # or it would come through the chin
    return s


OWN = ("think", "wince", "flat", "short") # not among the usual expressions of a VRM model
SHAPE_NAMES = ["blink", "blinkLeft", "blinkRight", *SHAPES, SMILE, "angry", "surprised", "think", "wince", "flat", "short"]


def nearest(points, normals):
    """For each outline vertex, the skin vertex it was copied from (the outline normals are flipped)."""
    n = np.zeros_like(hv); np.add.at(n, hc, D["Head/normals"]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    out = np.zeros(len(points), int)
    for i in range(len(points)):
        cost = ((hv - points[i]) ** 2).sum(1) + 1e-6 * ((n + normals[i]) ** 2).sum(1)
        out[i] = cost.argmin()
    return out


# ---- glTF ----
gltf = {"asset": {"version": "2.0", "generator": "build_rig.py"}, "extensionsUsed": ["KHR_materials_unlit", "VRMC_vrm", "VRMC_springBone"],
        "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "materials": [], "textures": [], "images": [],
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}], "accessors": [], "bufferViews": [], "skins": []}
blob = bytearray()


def view(data, target=None):
    while len(blob) % 4:
        blob.append(0)
    gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data), **({"target": target} if target else {})})
    blob.extend(data)
    return len(gltf["bufferViews"]) - 1


def accessor(a, kind, comp, target=None, bounds=False):
    a = np.ascontiguousarray(a)
    acc = {"bufferView": view(a.tobytes(), target), "componentType": comp, "count": len(a), "type": kind}
    if bounds:
        acc["min"], acc["max"] = a.min(0).tolist(), a.max(0).tolist()
    gltf["accessors"].append(acc)
    return len(gltf["accessors"]) - 1


def material(name, color=(1, 1, 1, 1), image=None, mime="image/jpeg", double=False):
    pbr = {"baseColorFactor": list(color), "metallicFactor": 0, "roughnessFactor": 1}
    if image is not None:
        gltf["images"].append({"bufferView": view(image), "mimeType": mime, "name": name})
        gltf["textures"].append({"sampler": 0, "source": len(gltf["images"]) - 1})
        pbr["baseColorTexture"] = {"index": len(gltf["textures"]) - 1}
    gltf["materials"].append({"name": name, "pbrMetallicRoughness": pbr, "doubleSided": double, "extensions": {"KHR_materials_unlit": {}}})
    return len(gltf["materials"]) - 1


def paint_upper_lip():
    """The original only has a painted lower lip. Adds the upper one to the face texture, thinning out to the corners."""
    size = 4096
    picture = np.asarray(Image.open(TEX / "Lucy_Tex_BaseColor.1003.jpeg").convert("RGB").resize((size, size), Image.LANCZOS)).astype(float)
    low = hf[LOWER][len(LOWER) // 2]
    red = V(214, 72, 78); line = V(150, 38, 50)
    path = hf[UPPER]
    skin = np.where(~cavity & (tile == 2) & (np.abs(where[:, 0] - middle) < HALF + .006) & (np.abs(where[:, 1] - low[1]) < .02) & (where[:, 2] > -.005))[0]
    touched = {v for v in UPPER}
    for _ in range(5):
        grow = [k for k in skin if any(v in touched for v in hc[ht[k]]) and hf[hc[ht[k]]][:, 1].mean() > np.interp(where[k, 0], hf[UPPER][:, 0], hf[UPPER][:, 1]) - .0004]
        touched |= {v for k in grow for v in hc[ht[k]]}
    for k in grow:
        uv = (huv[ht[k]] - V(2, 0)) * size; uv[:, 1] = size - uv[:, 1]; p3 = hf[hc[ht[k]]]
        x0, y0 = np.floor(uv.min(0)).astype(int) - 1; x1, y1 = np.ceil(uv.max(0)).astype(int) + 1
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); pts = np.stack([gx.ravel() + .5, gy.ravel() + .5], 1)
        m = np.stack([uv[1] - uv[0], uv[2] - uv[0]], 1); ab = np.linalg.solve(m, (pts - uv[0]).T).T
        bary = np.stack([1 - ab.sum(1), ab[:, 0], ab[:, 1]], 1); inside = bary.min(1) > -.08
        pts, pos = pts[inside], bary[inside] @ p3
        if not len(pts):
            continue
        # Heights as seen from the front: the lip curls inwards, so most of its surface points down.
        gap = pos[:, 1] - np.interp(pos[:, 0], path[:, 0], path[:, 1])
        s = np.clip(np.abs(pos[:, 0] - middle) / HALF, 0, 1)
        thick = .0028 * (1 - s ** 2) ** .75 * (1 - .20 * np.exp(-(s / .15) ** 2))
        cover = (smooth(thick + .00016, thick - .00016, gap) * smooth(.97, .90, s) * (gap > -.002))[:, None]; dark = (smooth(.0011, .0006, gap) * (1 - s ** 6))[:, None]
        ix, iy = pts[:, 0].astype(int), pts[:, 1].astype(int)
        old = picture[iy, ix]; new = old * (1 - cover) + red * cover
        picture[iy, ix] = new * (1 - .65 * dark) + line * .65 * dark
    data = io.BytesIO(); Image.fromarray(np.clip(picture, 0, 255).astype(np.uint8)).save(data, "JPEG", quality=92, subsampling=0)
    return data.getvalue()


MAT = {}
for i in range(1, 11):
    MAT["text_10" if i == 10 else f"tex_{i}"] = material(f"skin{i}", image=paint_upper_lip() if i == 3 else (TEX / f"Lucy_Tex_BaseColor.{1000 + i}.jpeg").read_bytes())
MAT["outline1"] = material("line", (.012, .008, .022, 1))
MAT["outline_Hair"] = MAT["outline_hair_2"] = material("line hair", (.16, .085, .21, 1))
MAT["mouth"] = material("mouth", (.115, .010, .022, 1), double=True)
MAT["tongue"] = material("tongue", (.52, .085, .105, 1), double=True)
MAT["teeth"] = material("teeth", (.93, .91, .90, 1), double=True)

# Hands from the VRoid model: its rest pose is already a T-pose, facing the other way.
raw = KAOZ.read_bytes()
n = struct.unpack("<I", raw[12:16])[0]
kg, kb = json.loads(raw[20:20 + n]), raw[20 + n + 8:]


def kread(i):
    a = kg["accessors"][i]; bv = kg["bufferViews"][a["bufferView"]]
    dt = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a["componentType"]]
    w = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0); size = np.dtype(dt).itemsize * w; stride = bv.get("byteStride", size)
    if stride == size:
        return np.frombuffer(kb, dt, a["count"] * w, off).reshape(-1, w)
    return np.stack([np.frombuffer(kb, dt, w, off + k * stride) for k in range(a["count"])])


kparent = {c: i for i, x in enumerate(kg["nodes"]) for c in x.get("children", [])}


def kworld(i):
    p = V(0, 0, 0)
    while i is not None:
        p = p + V(*kg["nodes"][i].get("translation", (0, 0, 0))); i = kparent.get(i)
    return p


kbone = {b["bone"]: b["node"] for b in kg["extensions"]["VRM"]["humanoid"]["humanBones"]}
flip = V(-1, 1, -1)
body = next(m for m in kg["meshes"] if m["name"].startswith("Body"))
knode = next(x for x in kg["nodes"] if "mesh" in x and kg["meshes"][x["mesh"]] is body)
kjoints = kg["skins"][knode["skin"]]["joints"]
cuff = D["arm/verts"]
HANDS = []
for s, x in (("left", 1), ("right", -1)):
    names = {node: b for b, node in kbone.items() if b == s + "Hand" or (b.startswith(s) and any(f in b for f in ("Thumb", "Index", "Middle", "Ring", "Little")))}
    wrist = kworld(kbone[s + "Hand"]) * flip
    tip = max(np.linalg.norm(kworld(k) * flip - wrist) for k in names)
    scale = 1.0
    print(s, "hand: wrist to last joint %.3f, scale %.2f" % (tip, scale))
    order = sorted(names.items(), key=lambda kv: np.linalg.norm(kworld(kv[0]) - kworld(kbone[s + "Hand"])))
    for node, b in order:
        if b == s + "Hand":
            continue
        up = kparent[node]
        while up not in names:
            up = kparent[up]
        # VRM 1 calls the first two thumb bones Metacarpal and Proximal.
        new = b.replace("ThumbProximal", "ThumbMetacarpal").replace("ThumbIntermediate", "ThumbProximal")
        old = names[up].replace("ThumbProximal", "ThumbMetacarpal").replace("ThumbIntermediate", "ThumbProximal")
        J[new] = J[s + "Hand"] + Q[s + "Hand"] @ ((kworld(node) * flip - wrist) * scale); Q[new] = Q[s + "Hand"]; PARENT[new] = old
    for prim in body["primitives"]:
        pos, jo, we = kread(prim["attributes"]["POSITION"]).astype(float), kread(prim["attributes"]["JOINTS_0"]), kread(prim["attributes"]["WEIGHTS_0"]).astype(float)
        idx = kread(prim["indices"]).ravel().astype(int).reshape(-1, 3)
        mine = np.array([[kjoints[j] in names for j in row] for row in jo]) * we
        keep = mine.sum(1) > .35
        tri = idx[keep[idx].all(1)]
        if not len(tri):
            continue
        used, back = np.unique(tri, return_inverse=True)
        p = J[s + "Hand"] + ((pos[used] * flip - wrist) * scale) @ Q[s + "Hand"].T
        w = {}
        for k in range(4):
            for r, u in enumerate(used):
                b = names.get(kjoints[jo[u, k]], s + "LowerArm")
                b = b.replace("ThumbProximal", "ThumbMetacarpal").replace("ThumbIntermediate", "ThumbProximal")
                w.setdefault(b, np.zeros(len(used)))[r] += we[u, k]
        nrm = (kread(prim["attributes"]["NORMAL"]).astype(float)[used] * flip) @ Q[s + "Hand"].T
        HANDS.append((s, p, back.reshape(-1, 3), kread(prim["attributes"]["TEXCOORD_0"])[used].astype(float), w, nrm, prim["material"]))
        print(s, "hand triangles", len(tri), "material", kg["materials"][prim["material"]]["name"])

BONES = []
todo = [b for b in PARENT]
while todo:
    for b in list(todo):
        if PARENT[b] is None or PARENT[b] in BONES:
            BONES.append(b); todo.remove(b)
INDEX = {b: i for i, b in enumerate(BONES)}
T = {}
for b in BONES:
    T[b] = J[b].copy() if PARENT[b] is None else T[PARENT[b]] + Q[PARENT[b]].T @ (J[b] - J[PARENT[b]])
floor = min(T["leftFoot"][1], T["rightFoot"][1]) - .100
T = {b: p - V(T["hips"][0] if False else J["hips"][0], floor, J["hips"][2]) for b, p in T.items()}
for b in BONES:
    p = PARENT[b]
    gltf["nodes"].append({"name": b, "translation": (T[b] - (T[p] if p else 0)).tolist()})
for b in BONES:
    if PARENT[b]:
        gltf["nodes"][INDEX[PARENT[b]]].setdefault("children", []).append(INDEX[b])
gltf["scenes"][0]["nodes"].append(INDEX["hips"])
ibm = []
for b in BONES:
    m = np.eye(4); m[:3, :3] = Q[b].T; m[:3, 3] = -Q[b].T @ J[b]
    ibm.append(m.T.ravel())
gltf["skins"].append({"joints": list(range(len(BONES))), "skeleton": 0, "inverseBindMatrices": accessor(np.array(ibm, np.float32), "MAT4", 5126)})
SHAPED = []


def add(name, verts, corner, uv, tris, mats, weights, shapes=None, normals=None):
    """normals: one for each vertex, for the light on it; lines and what is painted flat have none."""
    w = np.zeros((len(verts), len(BONES)))
    for b, x in weights.items():
        w[:, INDEX[b]] += x
    top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= tw.sum(1, keepdims=True)
    top[tw <= 0] = 0
    prims = []
    for m in np.unique(mats):
        loops = tris[mats == m].ravel()
        key = np.concatenate([corner[loops][:, None], np.round(uv[loops] * 1e5).astype(int)], 1)
        _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
        vi = corner[loops][first]
        attr = {"POSITION": accessor(verts[vi].astype(np.float32), "VEC3", 5126, 34962, True),
                "TEXCOORD_0": accessor(uv[loops][first].astype(np.float32), "VEC2", 5126, 34962),
                "JOINTS_0": accessor(top[vi].astype(np.uint16), "VEC4", 5123, 34962), "WEIGHTS_0": accessor(tw[vi].astype(np.float32), "VEC4", 5126, 34962)}
        prim = {"attributes": attr, "indices": accessor(back.ravel().astype(np.uint32), "SCALAR", 5125, 34963), "material": int(m)}
        if normals is not None:
            attr["NORMAL"] = accessor(normals[vi].astype(np.float32), "VEC3", 5126, 34962)
        if shapes:
            prim["targets"] = [{"POSITION": accessor((shapes[k][vi] @ HEAD.T).astype(np.float32), "VEC3", 5126, 34962, True)} for k in SHAPE_NAMES]
        prims.append(prim)
    gltf["meshes"].append({"name": name, "primitives": prims, **({"weights": [0] * len(SHAPE_NAMES), "extras": {"targetNames": SHAPE_NAMES}} if shapes else {})})
    gltf["nodes"].append({"name": name, "mesh": len(gltf["meshes"]) - 1, "skin": 0})
    gltf["scenes"][0]["nodes"].append(len(gltf["nodes"]) - 1)
    if shapes:
        SHAPED.append(len(gltf["nodes"]) - 1)


zero = lambda k: {s: np.zeros((k, 3)) for s in SHAPE_NAMES}
for name in sorted({k.split("/")[0] for k in D.files}):
    base = SAME.get(name, name[:-4] if name.endswith(".001") else name)
    if base == "hand":
        continue
    verts, corner, tris, uv = D[name + "/verts"], D[name + "/corner"], D[name + "/tris"], D[name + "/uv"].copy()
    uv[:, 1] = 1 - uv[:, 1]
    mats = np.array([MAT[x] for x in D[name + "/names"]])[D[name + "/mat"]]
    if base == "suit2":  # drawn in where the jacket covers it, so the jacket never sinks into it
        cloth = D["jacket/verts"][D["jacket/corner"][D["jacket/tris"]]]; o, e1, e2 = cloth[:, 0], cloth[:, 1] - cloth[:, 0], cloth[:, 2] - cloth[:, 0]
        t = verts[corner[tris]]; middle_of = t.mean(1); out = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)
        if name != "suit2":
            out = -out
        covered = np.zeros(len(tris), bool)
        for k in np.where(middle_of[:, 1] > 1.18)[0]:
            h = np.cross(out[k], e2); det = (e1 * h).sum(1); det[np.abs(det) < 1e-12] = np.inf
            to = middle_of[k] - o; u = (to * h).sum(1) / det; q = np.cross(to, e1); w = (q @ out[k]) / det; far = (e2 * q).sum(1) / det
            covered[k] = ((u >= 0) & (w >= 0) & (u + w <= 1) & (far > -.012) & (far < .06)).any()
        under = np.ones(len(verts), bool); under[corner[tris[~covered]].ravel()] = False
        away = np.zeros_like(verts)
        for k in range(3):
            np.add.at(away, corner[tris[:, k]], out)
        print(name, "points under the jacket:", under.sum(), "of", len(verts))
        verts = verts - np.where(under[:, None], .013 * away / np.maximum(np.linalg.norm(away, axis=1, keepdims=True), 1e-9), 0)
    if base == "arm":
        for s, own in (("right", verts[:, 0] < 0), ("left", verts[:, 0] >= 0)):
            axis = unit(J[s + "Hand"] - J[s + "LowerArm"]); past = (verts - J[s + "Hand"]) @ axis - .006
            verts = verts - (own * np.maximum(past, 0))[:, None] * axis
    if base == "shoulder":
        for q, own in (("right", verts[:, 0] < .04), ("left", verts[:, 0] >= .04)):
            a, axis = J[q + "UpperArm"], unit(J[q + "LowerArm"] - J[q + "UpperArm"])
            core = a + ((verts - a) @ axis)[:, None] * axis
            verts = verts + (own * .6 * smooth(1.385, 1.32, verts[:, 1]))[:, None] * (core - verts)
    if base == "jacket":
        cloth = D["jacket/verts"]; weights = jacket(cloth, D["jacket/corner"], D["jacket/tris"])
        if name != "jacket":
            copy = np.array([((cloth - q) ** 2).sum(1).argmin() for q in verts]); weights = {b: w[copy] for b, w in weights.items()}
    elif base in ("boot", "boot_strap", "leg", "leg1"):
        label = pieces(len(verts), corner, tris); right = np.array([verts[label == k][:, 0].mean() < .02 for k in label]).astype(float)
        weights = RULE[base](verts, right)
    else:
        weights = RULE[base](verts)
    shapes = None
    if name == "Head":
        shapes = head_shapes(hf, in_skin); mats = np.where(cavity, MAT["mouth"], mats)
        floor_y = np.interp(where[:, 0], hf[LOWER][:, 0], hf[LOWER][:, 1]) - .0035
        mats = np.where(cavity & (where[:, 1] < floor_y), MAT["tongue"], mats)
    elif name == "Head2":
        c = face(verts)[corner[tris]].mean(1); lips = (np.abs(c[:, 0] - middle) < .024) & (c[:, 1] < -.040) & (c[:, 1] > -.082) & (c[:, 2] > -.10)
        tris, mats = tris[~lips], mats[~lips]
        n2 = np.zeros_like(verts); np.add.at(n2, corner, D["Head2/normals"]); n2 /= np.maximum(np.linalg.norm(n2, axis=1, keepdims=True), 1e-9)
        source = nearest(verts, n2); full = head_shapes(hf, in_skin); shapes = {k: v[source] for k, v in full.items()}
    elif name in ("eyelash", "eye_shadow", "eyes", "Eyebrow"):
        q = face(verts); shapes = zero(len(verts))
        if name == "eyes":
            shapes["blink"][:, 2] = shapes["wince"][:, 2] = -.012
            for own in (q[:, 0] < 0, q[:, 0] >= 0):  # small irises when surprised
                shapes["surprised"][own] = (mid(q[own]) - q[own]) * V(.09, .09, 0)
        elif name == "Eyebrow":
            shapes["angry"], shapes["surprised"] = brows(q); shapes["think"] = one_brow(q); shapes["wince"] = shapes["angry"] * 1.9; shapes["flat"] = calm(q)
        else:
            shapes["blink"] = blink_lash(q); shapes["angry"], shapes["surprised"] = temper(q, shapes["blink"])
        for x, k in ((-1, "blinkRight"), (1, "blinkLeft")):
            shapes[k] = shapes["blink"] * ((q[:, 0] - FACE_MID) * x > 0)[:, None]
        if name in ("eyelash", "eye_shadow"):
            shapes["think"] = shapes["blinkRight"] * .20 + shapes["blinkLeft"] * .02; shapes["wince"] = blink_lash(q, True)
    lit = None
    if base in ("Head", "arm", "belt", "belt1", "body6", "boot", "boot_strap", "Hair1", "Scalp", "hip", "jacket", "leg", "leg1", "shorts", "shoulder", "suit2", "tools") and name == base:
        lit = np.zeros_like(verts); np.add.at(lit, corner, D[name + "/normals"]); lit /= np.maximum(np.linalg.norm(lit, axis=1, keepdims=True), 1e-9)
    add(name, verts, corner, uv, tris, mats, weights, shapes, lit)

# Upper teeth: a strip just behind the upper lip, hidden while the mouth is closed.
steps = np.linspace(-.72, .72, 15); strip = []
for s in steps:
    x = middle + s * HALF; y = np.interp(x, hf[UPPER][:, 0], hf[UPPER][:, 1]); z = np.interp(x, hf[UPPER][:, 0], hf[UPPER][:, 2]) - .0032 - .004 * s * s
    strip += [[x, y + .0022, z], [x, y - .0013 * (1 - .5 * s ** 4), z]]
strip = np.array(strip); quads = np.array([[2 * k, 2 * k + 1, 2 * k + 2] for k in range(14)] + [[2 * k + 1, 2 * k + 3, 2 * k + 2] for k in range(14)])
add("teeth", FACE + strip @ HEAD.T, np.arange(30), np.zeros((30, 2)), quads, np.full(28, MAT["teeth"]), {"head": np.ones(30)})

# The modelled mouth is open at the back. A dark wall keeps the collar from showing through it.
wall_z = hf[ring][:, 2].min() - .012
wall = np.array([[middle + x * HALF * .95, y, wall_z] for x in (-1, 1) for y in (-.046, -.077)])
add("mouth back", FACE + wall @ HEAD.T, np.arange(4), np.zeros((4, 2)), np.array([[0, 1, 2], [1, 3, 2]]), np.full(2, MAT["mouth"]), {"head": np.ones(4)})

hand_mat = {}
for s, p, tri, uv, w, nrm, m in HANDS:
    if m not in hand_mat:
        src = kg["materials"][m]; t = src["pbrMetallicRoughness"].get("baseColorTexture")
        bv = kg["bufferViews"][kg["images"][kg["textures"][t["index"]]["source"]]["bufferView"]]
        hand_mat[m] = material("hand", (.985, .955, .93, 1), kb[bv.get("byteOffset", 0):bv.get("byteOffset", 0) + bv["byteLength"]], "image/png")
    ident = np.arange(len(p))
    add(s + "Hand skin", p, ident, uv, tri, np.full(len(tri), hand_mat[m]), w, None, nrm)
    add(s + "Hand line", p + nrm * .0009, ident, uv, tri[:, ::-1], np.full(len(tri), MAT["outline1"]), w)

human = {b: {"node": INDEX[b]} for b in BONES if not b.startswith("lock")}
bind = lambda k: {"morphTargetBinds": [{"node": node, "index": SHAPE_NAMES.index(k), "weight": 1.0} for node in SHAPED]}
gaze = lambda out: {"inputMaxValue": 40.0, "outputScale": out}
gltf["extensions"] = {
    "VRMC_vrm": {
        "specVersion": "1.0",
        "meta": {"name": "Lucy", "version": "1", "authors": ["Adwerd.Jr. (model)", "Kaoz (hands)"], "licenseUrl": "https://vrm.dev/licenses/1.0/", "otherLicenseUrl": "https://creativecommons.org/licenses/by-nc/4.0/",
                 "creditNotation": "required", "commercialUsage": "personalNonProfit", "allowRedistribution": True, "modification": "allowModification",
                 "thirdPartyLicenses": "Body: LUCY (EDGERUNNER) by Adwerd Jr., CC BY-NC 4.0. Hands: Lucy [VRoid] [CyberPunk] by Kaoz, no commercial, violent or sexual use."},
        "humanoid": {"humanBones": human},
        "expressions": {"preset": {k: bind(k) for k in SHAPE_NAMES if k not in OWN}, "custom": {k: bind(k) for k in OWN}},
        "lookAt": {"offsetFromHeadBone": ((FACE - J["head"]) @ HEAD).tolist(), "type": "bone", "rangeMapHorizontalInner": gaze(9.0), "rangeMapHorizontalOuter": gaze(9.0),
                   "rangeMapVerticalDown": gaze(6.0), "rangeMapVerticalUp": gaze(6.0)}},
    "VRMC_springBone": {"specVersion": "1.0", "springs": [
        {"name": name, "joints": [{"node": INDEX[f"{name}{i}"], "hitRadius": .01, "stiffness": 1.1, "gravityPower": .12, "gravityDir": [0, -1, 0], "dragForce": .45} for i in range(len(c))]}
        for name, c in SPRINGS.items()]}}


def quaternion(m):
    w = np.sqrt(max(0, 1 + np.trace(m))) / 2
    if w > 1e-4:
        return [(m[2, 1] - m[1, 2]) / 4 / w, (m[0, 2] - m[2, 0]) / 4 / w, (m[1, 0] - m[0, 1]) / 4 / w, w]
    k = np.linalg.eigh(m + m.T)[1][:, -1]
    return [*k, 0]


# The pose she was modelled in, as turns away from the T-pose. The page stands her in it.
MODELLED = ["hips", "spine", "chest", "upperChest", *(s + b for s in ("left", "right") for b in ("UpperLeg", "LowerLeg", "Foot"))]
SOLE = {s: float(-((boot[own] - J[s + "Foot"]) @ Q[s + "Foot"])[:, 1].min()) for s, own in (("right", boot[:, 0] < .008), ("left", boot[:, 0] >= .008))}
print("ankles above the floor", SOLE)
gltf["scenes"][0]["extras"] = {"soles": SOLE, "stand": {b: [float(x) for x in quaternion((Q[PARENT[b]].T if PARENT[b] else np.eye(3)) @ Q[b])] for b in MODELLED}}
gltf["buffers"] = [{"byteLength": len(blob)}]
text = json.dumps(gltf, separators=(",", ":")).encode(); text += b" " * (-len(text) % 4); blob.extend(b"\0" * (-len(blob) % 4))
gltf_len = 12 + 8 + len(text) + 8 + len(blob)
OUT.write_bytes(struct.pack("<4sII", b"glTF", 2, gltf_len) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
print("wrote", OUT.name, "%.1f MB" % (gltf_len / 1e6), "bones", len(BONES), "height of hips %.3f" % T["hips"][1])
