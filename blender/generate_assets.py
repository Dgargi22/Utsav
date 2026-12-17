"""
Utsav - Phase 1: low-poly festival asset generator (Blender, bpy).

Run inside Blender (Scripting > Run Script) or headless:
  blender --background --python generate_assets.py -- --out "C:\\Utsav\\BlenderAssets"

Output dir can be set by: OUTPUT_DIR below, env var UTSAV_OUTPUT_DIR, or "-- --out PATH".
Only objects/meshes/materials/files created by this script (prefix "UTSAV_", fbx/, manifest, .blend)
are touched on rerun. 1 Blender unit = 1 meter. Asset front faces -Y. Origin = ground level.
"""
import bpy
import bmesh
import os
import sys
import json
import math
import random
import datetime
from contextlib import contextmanager
from mathutils import Vector, Euler, Matrix

# ------------------------------------------------------------------ CONFIG
OUTPUT_DIR = os.environ.get("UTSAV_OUTPUT_DIR", r"C:\Utsav\BlenderAssets")
BLEND_NAME = "UTSAV_Assets.blend"
MANIFEST_NAME = "asset_manifest.json"
PREFIX = "UTSAV_"
CATEGORIES = {"common": "UTSAV_Common", "christmas": "UTSAV_Christmas", "newyear": "UTSAV_NewYear"}

if "--" in sys.argv:
    _extra = sys.argv[sys.argv.index("--") + 1:]
    if "--out" in _extra and _extra.index("--out") + 1 < len(_extra):
        OUTPUT_DIR = _extra[_extra.index("--out") + 1]

PI = math.pi
PALETTE = {
    "wood": (0.55, 0.35, 0.18), "wood_dark": (0.33, 0.20, 0.10), "cream": (0.93, 0.87, 0.72),
    "white": (0.95, 0.95, 0.97), "red": (0.80, 0.08, 0.08), "green": (0.10, 0.55, 0.20),
    "dark_green": (0.04, 0.30, 0.12), "blue": (0.10, 0.30, 0.80), "navy": (0.05, 0.07, 0.25),
    "teal": (0.00, 0.55, 0.55), "yellow": (1.00, 0.80, 0.10), "orange": (0.95, 0.45, 0.05),
    "gold": (0.95, 0.70, 0.12), "silver": (0.75, 0.78, 0.82), "grey": (0.45, 0.46, 0.50),
    "dark": (0.10, 0.10, 0.12), "black": (0.02, 0.02, 0.02), "skin": (0.90, 0.68, 0.52),
    "pink": (0.95, 0.25, 0.55), "purple": (0.45, 0.12, 0.70), "cyan": (0.10, 0.80, 0.95),
    "brown": (0.30, 0.17, 0.08), "stone": (0.60, 0.58, 0.55),
}


# ------------------------------------------------------------------ HELPERS
def get_material(name):
    mname = PREFIX + name
    mat = bpy.data.materials.get(mname) or bpy.data.materials.new(mname)
    r, g, b = PALETTE[name]
    mat.diffuse_color = (r, g, b, 1.0)
    try:
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
            bsdf.inputs["Roughness"].default_value = 0.9
    except Exception:
        pass
    return mat


class MeshBuilder:
    """Accumulates primitives into one bmesh. box/cyl positions are bottom-centre; sph is centre."""

    def __init__(self):
        self.bm = bmesh.new()
        self.mats = []
        self.gz = 0.0

    def _mi(self, name):
        if name not in self.mats:
            self.mats.append(name)
        return self.mats.index(name)

    @contextmanager
    def spin(self, angle):
        old = self.gz
        self.gz = old + angle
        try:
            yield
        finally:
            self.gz = old

    def _emit(self, pts, pos, rot, faces, mat):
        m = Euler(rot, 'XYZ').to_matrix()
        g = Matrix.Rotation(self.gz, 3, 'Z')
        p0 = Vector(pos)
        vs = [self.bm.verts.new(g @ (m @ Vector(p) + p0)) for p in pts]
        mi = self._mi(mat)
        for f in faces:
            face = self.bm.faces.new([vs[i] for i in f])
            face.material_index = mi

    def box(self, mat, pos, size, rot=(0, 0, 0), center=False):
        sx, sy, sz = size[0] / 2, size[1] / 2, size[2] / 2
        z0, z1 = (-sz, sz) if center else (0, 2 * sz)
        pts = [(-sx, -sy, z0), (sx, -sy, z0), (sx, sy, z0), (-sx, sy, z0),
               (-sx, -sy, z1), (sx, -sy, z1), (sx, sy, z1), (-sx, sy, z1)]
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self._emit(pts, pos, rot, faces, mat)

    def cyl(self, mat, pos, r, h, seg=8, r2=None, rot=(0, 0, 0)):
        r2 = r if r2 is None else r2
        pts = [(r * math.cos(2 * PI * i / seg), r * math.sin(2 * PI * i / seg), 0) for i in range(seg)]
        faces = [tuple(range(seg - 1, -1, -1))]
        if r2 > 1e-6:
            pts += [(r2 * math.cos(2 * PI * i / seg), r2 * math.sin(2 * PI * i / seg), h) for i in range(seg)]
            for i in range(seg):
                j = (i + 1) % seg
                faces.append((i, j, seg + j, seg + i))
            faces.append(tuple(range(seg, 2 * seg)))
        else:
            pts.append((0, 0, h))
            for i in range(seg):
                faces.append((i, (i + 1) % seg, seg))
        self._emit(pts, pos, rot, faces, mat)

    def sph(self, mat, pos, r, sc=(1, 1, 1), seg=8, rings=5, rot=(0, 0, 0)):
        sx, sy, sz = r * sc[0], r * sc[1], r * sc[2]
        pts = [(0, 0, sz)]
        for k in range(1, rings):
            phi = PI * k / rings
            for i in range(seg):
                a = 2 * PI * i / seg
                pts.append((sx * math.sin(phi) * math.cos(a), sy * math.sin(phi) * math.sin(a), sz * math.cos(phi)))
        pts.append((0, 0, -sz))
        last = len(pts) - 1
        faces = []
        for i in range(seg):
            faces.append((0, 1 + i, 1 + (i + 1) % seg))
        for k in range(rings - 2):
            a0 = 1 + k * seg
            a1 = a0 + seg
            for i in range(seg):
                j = (i + 1) % seg
                faces.append((a0 + i, a1 + i, a1 + j, a0 + j))
        b0 = 1 + (rings - 2) * seg
        for i in range(seg):
            faces.append((b0 + i, last, b0 + (i + 1) % seg))
        # fix pole winding consistency is handled by recalc_face_normals in finish()
        self._emit(pts, pos, rot, faces, mat)

    def gable(self, mat, pos, sx, sy, h, rot=(0, 0, 0)):
        """Triangular prism: cross-section width sx (X), length sy (Y), ridge height h."""
        x, y = sx / 2, sy / 2
        pts = [(-x, -y, 0), (x, -y, 0), (0, -y, h), (-x, y, 0), (x, y, 0), (0, y, h)]
        faces = [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (0, 2, 5, 3)]
        self._emit(pts, pos, rot, faces, mat)

    def rod(self, mat, p0, p1, t=0.06):
        a, b = Vector(p0), Vector(p1)
        d = b - a
        if d.length < 1e-6:
            return
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        self.box(mat, tuple((a + b) / 2), (t, t, d.length), rot=tuple(q.to_euler()), center=True)

    def finish(self, name):
        bm = self.bm
        if not bm.verts:
            raise RuntimeError("empty asset")
        minz = min(v.co.z for v in bm.verts)
        if abs(minz) > 1e-6:
            bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, 0, -minz))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        xs = [v.co.x for v in bm.verts]
        ys = [v.co.y for v in bm.verts]
        zs = [v.co.z for v in bm.verts]
        bounds = {"min_x": min(xs), "max_x": max(xs), "min_y": min(ys), "max_y": max(ys), "height": max(zs)}
        mesh = bpy.data.meshes.new(PREFIX + name)
        bm.to_mesh(mesh)
        bm.free()
        for m in self.mats:
            mesh.materials.append(get_material(m))
        mesh.update()
        return mesh, bounds


ASSETS = []


def asset(cat, name):
    def deco(fn):
        ASSETS.append((cat, name, fn))
        return fn
    return deco


# ------------------------------------------------------------------ SHARED PARTS
def stall_frame(b, w, d, h):
    """Open-front market stall: platform, 4 posts, back wall, counter. Wall front face y = d/2-0.11, counter top z = 1.06."""
    b.box("wood_dark", (0, 0, 0), (w + 0.2, d + 0.2, 0.1))
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box("wood_dark", (sx * (w / 2 - 0.08), sy * (d / 2 - 0.08), 0.1), (0.16, 0.16, h - 0.1))
    b.box("wood", (0, d / 2 - 0.06, 0.1), (w - 0.2, 0.1, h - 0.1))
    b.box("wood", (0, -d / 2 + 0.4, 0.1), (w - 0.2, 0.6, 0.9))
    b.box("cream", (0, -d / 2 + 0.4, 1.0), (w, 0.8, 0.06))


def gift(b, pos, size, box_mat, rib_mat="gold", rz=0.0):
    x, y, z = pos
    w, d, h = size
    rot = (0, 0, rz)
    b.box(box_mat, pos, size, rot)
    b.box(rib_mat, pos, (w * 0.16, d + 0.02, h + 0.02), rot)
    b.box(rib_mat, pos, (w + 0.02, d * 0.16, h + 0.02), rot)
    b.sph(rib_mat, (x, y, z + h + 0.04), min(w, d) * 0.14, seg=6, rings=4)


def candy_post(b, x, y, z0, h, r=0.1, n=6):
    sh = h / n
    for i in range(n):
        b.cyl("red" if i % 2 == 0 else "white", (x, y, z0 + i * sh), r, sh)


def arch(b, mat, R, zc, n=10, thick=0.3, depth=0.4):
    chord = 2 * R * math.sin(PI / (2 * n)) * 1.12
    for i in range(n):
        th = (i + 0.5) * PI / n
        b.box(mat, (R * math.cos(th), 0, zc + R * math.sin(th)), (chord, depth, thick),
              rot=(0, PI / 2 - th, 0), center=True)


def gate(b, banner, arrow):
    b.box("dark", (0, 0, 0), (3.9, 1.4, 0.04))
    for s in (-1, 1):
        b.box("stone", (s * 2.2, 0, 0), (0.7, 0.7, 0.3))
        b.box("cream", (s * 2.2, 0, 0.3), (0.5, 0.5, 2.9))
        b.box("stone", (s * 2.2, 0, 3.2), (0.7, 0.7, 0.2))
        b.sph("yellow", (s * 2.2, 0, 3.6), 0.22, seg=6, rings=4)
        b.cyl("grey", (s * 0.8, 0, 0.04), 0.06, 1.0)
    b.box("wood_dark", (0, 0, 2.7), (4.4, 0.5, 0.6))
    b.box(banner, (0, 0, 3.3), (3.6, 0.2, 0.8))
    b.box("white", (0, -0.12, 3.6), (1.8, 0.04, 0.2))
    b.box("white", (arrow * 0.95, -0.12, 3.7), (0.32, 0.04, 0.32), rot=(0, PI / 4, 0), center=True)


# ------------------------------------------------------------------ COMMON
@asset("common", "FoodStall")
def food_stall(b):
    stall_frame(b, 3.2, 2.2, 2.4)
    for i in range(8):
        c = "red" if i % 2 == 0 else "white"
        x = -1.575 + i * 0.45
        b.box(c, (x, 0, 2.4), (0.45, 2.8, 0.1))
        b.box(c, (x, -1.37, 2.1), (0.45, 0.06, 0.3))
    b.cyl("grey", (-1.0, -0.7, 1.06), 0.25, 0.3)
    b.cyl("dark", (-1.0, -0.7, 1.36), 0.26, 0.05)
    for i in range(3):
        b.cyl("white", (0.1 + i * 0.5, -0.8, 1.06), 0.17, 0.03)
        b.sph("orange", (0.1 + i * 0.5, -0.8, 1.17), 0.1, seg=6, rings=4)
    for i in range(3):
        b.cyl("yellow", (1.2, -0.5 - i * 0.2, 1.06), 0.06, 0.12, seg=6)
    b.box("dark", (0.8, 0.95, 1.3), (1.2, 0.08, 0.7))
    b.box("yellow", (0.8, 0.90, 1.85), (1.0, 0.02, 0.08))
    b.box("red", (0.8, 0.90, 1.45), (0.7, 0.02, 0.08))


@asset("common", "ShoppingStall")
def shopping_stall(b):
    w, d, h = 3.0, 2.2, 2.4
    stall_frame(b, w, d, h)
    b.gable("teal", (0, 0, h), 2.8, 3.4, 0.9, rot=(0, 0, PI / 2))
    b.sph("yellow", (0, 0, h + 0.95), 0.1, seg=6, rings=4)
    cols = ["red", "yellow", "blue", "pink", "green", "orange"]
    for k, z in enumerate((0.5, 1.1, 1.7)):
        b.box("wood_dark", (0, 0.79, z), (w - 0.4, 0.4, 0.05))
        for i in range(5):
            b.box(cols[(i + k) % 6], (-1.1 + i * 0.55, 0.79, z + 0.05), (0.32, 0.25, 0.3))
    b.box("grey", (0, -0.2, 2.15), (w - 0.3, 0.04, 0.04))
    for s in (-1, 1):
        b.box("grey", (s * (w / 2 - 0.3), -0.2, 2.15), (0.03, 0.03, 0.25))
    for i in range(4):
        b.box(cols[(i * 2) % 6], (-0.9 + i * 0.6, -0.2, 1.55), (0.32, 0.04, 0.6))
    for i in range(3):
        b.box(cols[i + 2], (-0.8 + i * 0.8, -0.75, 1.06), (0.4, 0.3, 0.25))


@asset("common", "PerformanceStage")
def performance_stage(b):
    b.box("dark", (0, 0, 0), (8, 5, 1.0))
    b.box("wood", (0, 0, 1.0), (7.8, 4.8, 0.06))
    b.box("grey", (0, -3.25, 0), (2.0, 0.5, 0.25))
    b.box("grey", (0, -2.75, 0), (2.0, 0.5, 0.5))
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box("silver", (sx * 3.9, sy * 2.2, 1.06), (0.3, 0.3, 4.44))
    b.box("dark", (0, 0, 5.5), (8.6, 5.0, 0.2))
    b.box("purple", (0, -2.45, 5.0), (8.6, 0.1, 0.5))
    b.box("navy", (0, 2.3, 1.06), (7.4, 0.15, 3.8))
    b.box("cyan", (0, 2.2, 1.6), (5.6, 0.06, 2.6))
    for sx in (-1, 1):
        b.box("black", (sx * 3.2, -1.2, 1.06), (0.9, 0.8, 1.5))
        b.cyl("grey", (sx * 3.2, -1.6, 1.8), 0.28, 0.05, rot=(PI / 2, 0, 0))
    for x in (-3, -1.5, 0, 1.5, 3):
        b.cyl("dark", (x, -1.9, 5.2), 0.15, 0.3)
        b.sph("yellow", (x, -1.9, 5.15), 0.12, seg=6, rings=4)


@asset("common", "EntranceGate")
def entrance_gate(b):
    gate(b, "green", 1)


@asset("common", "ExitGate")
def exit_gate(b):
    gate(b, "red", -1)


@asset("common", "FirstAidBooth")
def first_aid_booth(b):
    b.box("grey", (0, 0, 0), (2.6, 2.6, 0.1))
    b.box("white", (0, 0, 0.1), (2.4, 2.4, 2.3))
    b.box("red", (0, 0, 2.4), (2.8, 2.8, 0.15))
    b.box("red", (-0.55, -1.22, 1.1), (0.3, 0.04, 1.0))
    b.box("red", (-0.55, -1.22, 1.45), (1.0, 0.04, 0.3))
    b.box("blue", (0.7, -1.22, 0.1), (0.8, 0.04, 1.8))
    b.box("cyan", (0.7, -1.22, 1.1), (0.5, 0.05, 0.5))
    b.box("white", (0, 0, 2.55), (0.9, 0.9, 0.12))
    b.box("red", (0, 0, 2.67), (0.2, 0.7, 0.04))
    b.box("red", (0, 0, 2.67), (0.7, 0.2, 0.04))


@asset("common", "RestBench")
def rest_bench(b):
    for s in (-1, 1):
        b.box("dark", (s * 0.8, 0, 0), (0.08, 0.5, 0.45))
        b.box("dark", (s * 0.8, 0.22, 0), (0.08, 0.06, 0.9))
    for y in (-0.17, 0.0, 0.17):
        b.box("wood", (0, y, 0.45), (1.8, 0.14, 0.05))
    b.box("wood", (0, 0.24, 0.6), (1.8, 0.04, 0.12))
    b.box("wood", (0, 0.24, 0.8), (1.8, 0.04, 0.12))


@asset("common", "StreetLamp")
def street_lamp(b):
    b.cyl("dark", (0, 0, 0), 0.18, 0.3, r2=0.1)
    b.cyl("grey", (0, 0, 0.3), 0.06, 3.9)
    b.cyl("dark", (0, 0, 4.1), 0.1, 0.1)
    b.sph("yellow", (0, 0, 4.4), 0.22, seg=8, rings=5)
    b.cyl("dark", (0, 0, 4.55), 0.32, 0.25, r2=0.0)


@asset("common", "Barricade")
def barricade(b):
    for s in (-1, 1):
        b.rod("grey", (s * 0.85, -0.3, 0), (s * 0.85, 0.0, 1.1), 0.07)
        b.rod("grey", (s * 0.85, 0.3, 0), (s * 0.85, 0.0, 1.1), 0.07)
    for k, z in enumerate((0.55, 0.9)):
        for i in range(5):
            b.box("red" if (i + k) % 2 == 0 else "white", (-0.8 + i * 0.4, 0, z), (0.4, 0.05, 0.22))


@asset("common", "DirectionSignboard")
def direction_signboard(b):
    b.box("grey", (0, 0, 0), (0.5, 0.5, 0.08))
    b.cyl("grey", (0, 0, 0.08), 0.05, 2.5)
    b.sph("dark", (0, 0, 2.62), 0.07, seg=6, rings=4)
    b.box("green", (0.5, -0.08, 1.85), (1.0, 0.06, 0.3))
    b.box("green", (1.0, -0.08, 2.0), (0.21, 0.06, 0.21), rot=(0, PI / 4, 0), center=True)
    b.box("blue", (-0.5, -0.08, 1.4), (1.0, 0.06, 0.3))
    b.box("blue", (-1.0, -0.08, 1.55), (0.21, 0.06, 0.21), rot=(0, PI / 4, 0), center=True)
    b.box("yellow", (0, -0.08, 2.1), (0.5, 0.06, 0.3))


@asset("common", "Pedestrian")
def pedestrian(b):
    for s in (-1, 1):
        b.box("navy", (s * 0.1, 0, 0.07), (0.15, 0.17, 0.73))
        b.box("black", (s * 0.1, -0.03, 0), (0.16, 0.26, 0.07))
        b.box("orange", (s * 0.28, 0, 0.8), (0.11, 0.13, 0.6))
        b.sph("skin", (s * 0.28, 0, 0.76), 0.06, seg=6, rings=4)
    b.box("orange", (0, 0, 0.8), (0.46, 0.24, 0.62))
    b.box("skin", (0, 0, 1.42), (0.1, 0.1, 0.07))
    b.sph("skin", (0, 0, 1.62), 0.14, seg=8, rings=5)
    b.sph("dark", (0, 0.01, 1.7), 0.15, sc=(1, 1, 0.6), seg=8, rings=4)


# ------------------------------------------------------------------ CHRISTMAS
@asset("christmas", "ChristmasTree")
def christmas_tree(b):
    b.cyl("red", (0, 0, 0), 0.4, 0.35, r2=0.3)
    b.cyl("brown", (0, 0, 0.3), 0.15, 0.3)
    tiers = [(0.5, 1.8, 1.5), (1.6, 1.6, 1.1), (2.7, 1.4, 0.75)]
    cols = ["red", "gold", "blue", "pink"]
    for ti, (z0, h, r) in enumerate(tiers):
        b.cyl("green" if ti % 2 == 0 else "dark_green", (0, 0, z0), r, h, seg=8, r2=0.0)
        for i in range(6):
            t = 0.15 + 0.7 * ((i * 0.37 + ti * 0.21) % 1.0)
            rad = r * (1 - t) * 0.93
            a = i * PI / 3 + ti * 0.5
            b.sph(cols[(i + ti) % 4], (rad * math.cos(a), rad * math.sin(a), z0 + t * h), 0.1, seg=6, rings=4)
    b.box("gold", (0, 0, 4.25), (0.3, 0.3, 0.3), rot=(PI / 4, PI / 4, 0), center=True)


@asset("christmas", "ChristmasMarketStall")
def christmas_market_stall(b):
    w, d, h = 3.0, 2.2, 2.4
    stall_frame(b, w, d, h)
    b.gable("red", (0, 0, h), 2.8, 3.6, 1.0, rot=(0, 0, PI / 2))
    b.gable("white", (0, 0, h + 0.15), 2.8 * 0.85, 3.7, 0.95, rot=(0, 0, PI / 2))
    for i in range(9):
        b.sph("yellow", (-1.6 + i * 0.4, -1.4, 2.32), 0.07, seg=6, rings=4)
    b.cyl("dark_green", (0, 0.99, 1.7), 0.35, 0.08, rot=(PI / 2, 0, 0))
    b.sph("red", (0, 0.9, 1.7), 0.1, seg=6, rings=4)
    for x in (-1.0, 1.0):
        b.cyl("dark_green", (x, -0.6, 1.06), 0.2, 0.5, r2=0.0)
        b.cyl("brown", (x, -0.6, 1.06), 0.05, 0.08, seg=6)
    gift(b, (0.0, -0.7, 1.06), (0.4, 0.4, 0.3), "red", "gold")
    gift(b, (0.5, -0.8, 1.06), (0.3, 0.3, 0.25), "blue", "white", rz=0.4)
    for i in range(3):
        b.box("wood_dark", (-1.0 + i * 1.0, 0.8, 0.1), (0.5, 0.4, 0.4))


@asset("christmas", "GiftBoxes")
def gift_boxes(b):
    gift(b, (0, 0, 0), (1.0, 1.0, 0.7), "red", "gold")
    gift(b, (0.1, 0, 0.7), (0.7, 0.7, 0.5), "green", "white", rz=0.4)
    gift(b, (1.2, 0.3, 0), (0.7, 0.6, 0.5), "blue", "yellow", rz=-0.3)
    gift(b, (-1.0, -0.3, 0), (0.6, 0.6, 0.6), "purple", "silver", rz=0.2)
    gift(b, (0.9, -0.9, 0), (0.5, 0.5, 0.4), "pink", "white", rz=0.6)


@asset("christmas", "SantaPavilion")
def santa_pavilion(b):
    b.box("wood_dark", (0, 0, 0), (4.0, 3.5, 0.25))
    b.box("wood", (0, -2.05, 0), (1.4, 0.6, 0.12))
    for sx in (-1, 1):
        for sy in (-1, 1):
            candy_post(b, sx * 1.8, sy * 1.5, 0.25, 2.6, 0.1, 6)
    b.box("cream", (0, 1.5, 0.25), (3.6, 0.12, 2.6))
    b.gable("red", (0, 0, 2.85), 3.9, 4.4, 1.0, rot=(0, 0, PI / 2))
    b.gable("white", (0, 0, 3.0), 3.9 * 0.85, 4.5, 0.95, rot=(0, 0, PI / 2))
    for i in range(9):
        b.sph("yellow", (-2.0 + i * 0.5, -1.95, 2.8), 0.06, seg=6, rings=4)
    b.box("red", (0, 1.0, 0.25), (1.0, 0.8, 0.45))
    b.box("red", (0, 1.35, 0.7), (1.0, 0.15, 1.2))
    for s in (-1, 1):
        b.box("red", (s * 0.15, 0.55, 0.25), (0.2, 0.2, 0.45))
        b.box("black", (s * 0.15, 0.5, 0.25), (0.22, 0.32, 0.15))
    b.cyl("red", (0, 0.95, 0.7), 0.32, 0.7, r2=0.25)
    b.cyl("black", (0, 0.95, 0.95), 0.31, 0.1)
    b.sph("skin", (0, 0.95, 1.6), 0.2, seg=8, rings=5)
    b.sph("white", (0, 0.82, 1.5), 0.16, sc=(1, 0.7, 1), seg=8, rings=5)
    b.cyl("white", (0, 0.95, 1.7), 0.22, 0.07)
    b.cyl("red", (0, 0.95, 1.77), 0.2, 0.4, r2=0.0)
    b.sph("white", (0, 0.95, 2.2), 0.07, seg=6, rings=4)
    gift(b, (1.3, -1.0, 0.25), (0.5, 0.5, 0.4), "green", "gold")
    gift(b, (-1.3, -1.0, 0.25), (0.5, 0.5, 0.4), "blue", "white", rz=0.3)


@asset("christmas", "Snowman")
def snowman(b):
    b.sph("white", (0, 0, 0.6), 0.6, seg=8, rings=6)
    b.sph("white", (0, 0, 1.45), 0.42, seg=8, rings=6)
    b.sph("white", (0, 0, 2.1), 0.3, seg=8, rings=6)
    for s in (-1, 1):
        b.sph("black", (s * 0.1, -0.26, 2.18), 0.04, seg=5, rings=3)
        b.rod("brown", (s * 0.4, 0, 1.5), (s * 0.95, 0, 1.95), 0.05)
    b.cyl("orange", (0, -0.28, 2.08), 0.05, 0.3, seg=6, r2=0.0, rot=(PI / 2, 0, 0))
    for z in (1.3, 1.5, 1.7):
        b.sph("black", (0, -0.4, z), 0.04, seg=5, rings=3)
    b.cyl("red", (0, 0, 1.76), 0.34, 0.14)
    b.cyl("black", (0, 0, 2.38), 0.3, 0.03)
    b.cyl("black", (0, 0, 2.4), 0.18, 0.3)


@asset("christmas", "FestiveEntranceArch")
def festive_entrance_arch(b):
    R, zc = 2.0, 2.6
    for s in (-1, 1):
        b.box("wood_dark", (s * R, 0, 0), (0.7, 0.7, 0.2))
        candy_post(b, s * R, 0, 0.2, zc - 0.2, 0.2, 5)
        b.sph("red", (s * R, -0.2, zc + 0.1), 0.25, seg=6, rings=4)
    arch(b, "dark_green", R, zc, n=10, thick=0.35, depth=0.45)
    cols = ["red", "gold"]
    for i in range(10):
        th = (i + 0.5) * PI / 10
        b.sph(cols[i % 2], ((R + 0.02) * math.cos(th), -0.26, zc + (R + 0.02) * math.sin(th)), 0.11, seg=6, rings=4)
    b.box("gold", (0, 0, zc + R + 0.55), (0.45, 0.2, 0.45), rot=(0, PI / 4, 0), center=True)


# ------------------------------------------------------------------ NEW YEAR
@asset("newyear", "CountdownClockTower")
def countdown_clock_tower(b):
    b.box("stone", (0, 0, 0), (3.0, 3.0, 1.0))
    b.box("wood_dark", (0, -1.52, 0), (0.9, 0.05, 0.9))
    b.box("navy", (0, 0, 1.0), (2.0, 2.0, 5.0))
    b.box("gold", (0, 0, 6.0), (3.0, 3.0, 0.2))
    b.box("navy", (0, 0, 6.2), (2.8, 2.8, 2.6))
    b.box("gold", (0, 0, 8.8), (3.0, 3.0, 0.2))
    b.cyl("purple", (0, 0, 9.0), 2.2, 2.0, seg=4, r2=0.0, rot=(0, 0, PI / 4))
    b.cyl("gold", (0, 0, 10.9), 0.05, 0.8, seg=6)
    b.sph("gold", (0, 0, 11.8), 0.2, seg=6, rings=4)
    for f in range(4):
        with b.spin(f * PI / 2):
            b.cyl("white", (0, -1.4, 7.5), 1.0, 0.06, seg=12, rot=(PI / 2, 0, 0))
            for k in range(12):
                a = k * PI / 6
                b.box("black", (0.82 * math.sin(a), -1.46, 7.5 + 0.82 * math.cos(a)), (0.06, 0.03, 0.12),
                      rot=(0, a, 0), center=True)
            # 11:59 - one minute to midnight
            b.box("black", (0, -1.48, 7.5), (0.07, 0.04, 0.8), rot=(0, -0.105, 0))
            b.box("black", (0, -1.48, 7.5), (0.1, 0.04, 0.55), rot=(0, -0.009, 0))
            for i in range(5):
                b.sph("yellow", (-1.0 + i * 0.5, -1.5, 8.9), 0.07, seg=6, rings=4)


@asset("newyear", "CountdownStage")
def countdown_stage(b):
    b.box("dark", (0, 0, 0), (10, 6, 1.2))
    b.box("pink", (0, -3.04, 0.45), (10, 0.05, 0.14))
    b.box("grey", (0, -3.3, 0), (3.0, 0.6, 0.3))
    b.box("grey", (0, -2.7, 0), (3.0, 0.6, 0.6))
    for sx in (-1, 1):
        b.box("silver", (sx * 4.8, 2.3, 1.2), (0.5, 0.5, 5.3))
        b.box("black", (sx * 4.2, -1.5, 1.2), (1.0, 0.9, 1.6))
        b.cyl("grey", (sx * 4.2, -1.95, 2.0), 0.3, 0.05, rot=(PI / 2, 0, 0))
    b.box("silver", (0, 2.3, 6.5), (10.1, 0.5, 0.5))
    b.box("dark", (0, 2.45, 1.2), (9.0, 0.2, 4.6))
    b.box("cyan", (0, 2.33, 1.5), (8.2, 0.06, 4.0))
    b.cyl("gold", (0, 2.30, 3.5), 1.3, 0.06, seg=12, rot=(PI / 2, 0, 0))
    b.cyl("navy", (0, 2.24, 3.5), 1.1, 0.04, seg=12, rot=(PI / 2, 0, 0))
    for sx in (-1, 1):
        b.box("gold", (sx * 3.0, 2.27, 3.5), (0.7, 0.04, 0.7), rot=(0, PI / 4, 0), center=True)
    b.cyl("silver", (0, 2.3, 7.0), 0.06, 0.8, seg=6)
    b.sph("silver", (0, 2.3, 8.1), 0.6, seg=10, rings=7)
    for x in (-4, -2, 0, 2, 4):
        b.cyl("dark", (x, 2.3, 6.1), 0.15, 0.4)
        b.sph("yellow", (x, 2.3, 6.05), 0.12, seg=6, rings=4)


@asset("newyear", "CelebrationArch")
def celebration_arch(b):
    R, zc = 2.2, 2.8
    for s in (-1, 1):
        b.box("black", (s * R, 0, 0), (0.8, 0.8, 0.25))
        b.box("navy", (s * R, 0, 0.25), (0.5, 0.5, zc - 0.25))
        b.box("gold", (s * R, 0, 1.2), (0.58, 0.58, 0.12))
        b.box("gold", (s * R, 0, zc), (0.6, 0.6, 0.12))
    arch(b, "gold", R, zc, n=10, thick=0.35, depth=0.5)
    cols = ["pink", "cyan", "yellow", "purple", "orange"]
    for i in range(10):
        th = (i + 0.5) * PI / 10
        b.sph(cols[i % 5], ((R + 0.02) * math.cos(th), -0.3, zc + (R + 0.02) * math.sin(th)), 0.1, seg=6, rings=4)
    for i in range(9):
        th = (i + 1) * PI / 10
        ln = 0.4 + 0.25 * (i % 3)
        z = zc + (R - 0.15) * math.sin(th)
        b.box(cols[i % 5], ((R - 0.15) * math.cos(th), 0, z - ln), (0.06, 0.02, ln))
    b.box("pink", (0, 0, zc + R + 0.55), (0.45, 0.2, 0.45), rot=(0, PI / 4, 0), center=True)


@asset("newyear", "DecorativeLightPole")
def decorative_light_pole(b):
    b.cyl("dark", (0, 0, 0), 0.22, 0.25, r2=0.15)
    b.cyl("black", (0, 0, 0.25), 0.07, 3.75)
    b.sph("gold", (0, 0, 4.15), 0.18, seg=6, rings=4)
    b.box("gold", (0, 0, 4.5), (0.3, 0.3, 0.3), rot=(PI / 4, PI / 4, 0), center=True)
    cols = ["yellow", "pink", "cyan", "orange", "purple", "green"]
    for i in range(6):
        a = i * PI / 3
        prev = (0, 0, 4.0)
        for k in range(1, 6):
            t = k / 5
            rad = 0.15 + t * 1.1
            p = (rad * math.cos(a), rad * math.sin(a), 4.0 - 0.9 * t)
            b.rod("dark", prev, p, 0.02)
            b.sph(cols[(i + k) % 6], p, 0.07, seg=5, rings=3)
            prev = p


@asset("newyear", "BalloonDecoration")
def balloon_decoration(b):
    cols = ["red", "yellow", "blue", "pink", "green", "purple", "orange", "cyan", "gold"]
    b.cyl("dark", (0, 0, 0), 0.28, 0.15)
    for i in range(9):
        a = i * 2.4
        rad = 0.25 + 0.12 * (i % 3)
        zc = 1.9 + 0.3 * (i % 4) + 0.1 * (i // 4)
        c = (rad * math.cos(a), rad * math.sin(a), zc)
        b.sph(cols[i], c, 0.3, sc=(1, 1, 1.25), seg=8, rings=6)
        b.rod("white", (0, 0, 0.15), (c[0], c[1], zc - 0.37), 0.015)


@asset("newyear", "ConfettiBurst")
def confetti_burst(b):
    rnd = random.Random(2027)
    cols = ["red", "yellow", "cyan", "pink", "green", "orange", "purple", "gold", "white"]
    b.cyl("dark", (0, 0, 0), 0.45, 0.3, r2=0.35)
    b.cyl("silver", (0, 0, 0.3), 0.18, 0.45, r2=0.3)
    for i in range(90):
        d = rnd.uniform(0.5, 2.6)
        al = rnd.uniform(0.0, 0.85)
        be = rnd.uniform(0, 2 * PI)
        hz = d * math.sin(al)
        p = (hz * math.cos(be), hz * math.sin(be), max(0.1, 0.75 + d * math.cos(al) - 0.15 * hz * hz))
        b.box(cols[i % 9], p, (0.16, 0.09, 0.012),
              rot=(rnd.uniform(0, PI), rnd.uniform(0, PI), rnd.uniform(0, PI)), center=True)
    for i in range(50):
        r = rnd.uniform(0.6, 2.4)
        a = rnd.uniform(0, 2 * PI)
        b.box(cols[i % 9], (r * math.cos(a), r * math.sin(a), 0), (0.14, 0.08, 0.01),
              rot=(0, 0, rnd.uniform(0, PI)))


@asset("newyear", "NewYearPhotoBooth")
def new_year_photo_booth(b):
    b.box("dark", (0, 0, 0), (2.6, 1.9, 0.1))
    b.box("navy", (0, 0.9, 0.1), (2.6, 0.12, 2.5))
    for s in (-1, 1):
        b.box("navy", (s * 1.24, 0, 0.1), (0.12, 1.9, 2.5))
        b.box("gold", (s * 1.1, -0.98, 0.1), (0.5, 0.05, 2.2))
    b.box("purple", (0, 0, 2.6), (3.0, 2.4, 0.15))
    b.box("yellow", (0, -1.0, 2.75), (2.0, 0.12, 0.5))
    b.box("pink", (0, 0.1, 2.75), (0.5, 0.5, 0.3), rot=(0, 0, PI / 4))
    b.box("pink", (0, 0.5, 0.1), (1.6, 0.5, 0.45))
    b.box("black", (0, 0.77, 1.5), (0.3, 0.14, 0.25))
    b.cyl("grey", (0, 0.70, 1.625), 0.07, 0.06, seg=8, rot=(PI / 2, 0, 0))
    for i in range(3):
        b.box("white", (-1.32, -0.5 + i * 0.5, 1.2), (0.04, 0.35, 0.28))
        b.box("dark", (-1.34, -0.5 + i * 0.5, 1.24), (0.02, 0.28, 0.2))
    for i in range(7):
        b.sph(["yellow", "pink", "cyan"][i % 3], (-1.35 + i * 0.45, -1.2, 2.58), 0.07, seg=6, rings=4)
    b.box("gold", (0, 0, 3.4), (0.4, 0.2, 0.4), rot=(0, PI / 4, 0), center=True)


# ------------------------------------------------------------------ PIPELINE
def purge_previous():
    for o in [o for o in bpy.data.objects if o.name.startswith(PREFIX)]:
        bpy.data.objects.remove(o, do_unlink=True)
    for m in [m for m in bpy.data.meshes if m.name.startswith(PREFIX) and m.users == 0]:
        bpy.data.meshes.remove(m)


def get_collection(name, parent):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in parent.children:
        parent.children.link(c)
    return c


def export_fbx(obj, path):
    vl = bpy.context.view_layer
    for o in vl.objects:
        o.select_set(False)
    obj.select_set(True)
    vl.objects.active = obj
    res = bpy.ops.export_scene.fbx(
        filepath=path, use_selection=True, object_types={'MESH'}, global_scale=1.0,
        apply_unit_scale=True, apply_scale_options='FBX_SCALE_ALL',
        axis_forward='-Z', axis_up='Y', bake_space_transform=True,
        use_mesh_modifiers=True, mesh_smooth_type='FACE', path_mode='AUTO')
    obj.select_set(False)
    if 'FINISHED' not in res:
        raise RuntimeError("FBX export failed: %s" % path)


def r3(v):
    return round(float(v), 3)


def main():
    out = os.path.abspath(OUTPUT_DIR)
    os.makedirs(out, exist_ok=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    purge_previous()
    root = get_collection("UTSAV_Assets", scene.collection)
    colls = {k: get_collection(v, root) for k, v in CATEGORIES.items()}
    cursor = {k: 0.0 for k in CATEGORIES}
    row_y = {"common": 0.0, "christmas": 30.0, "newyear": 60.0}
    entries, failed = [], []

    for cat, name, fn in ASSETS:
        try:
            folder = os.path.join(out, "fbx", cat)
            os.makedirs(folder, exist_ok=True)
            b = MeshBuilder()
            fn(b)
            mesh, bd = b.finish(name)
            obj = bpy.data.objects.new("%s%s_%s" % (PREFIX, cat, name), mesh)
            colls[cat].objects.link(obj)
            export_fbx(obj, os.path.join(folder, name + ".fbx"))
            w = bd["max_x"] - bd["min_x"]
            d = bd["max_y"] - bd["min_y"]
            h = bd["height"]
            obj.location = (cursor[cat] - bd["min_x"], row_y[cat] - (bd["min_y"] + bd["max_y"]) / 2, 0.0)
            cursor[cat] += w + 2.0
            entries.append({
                "name": name,
                "category": cat,
                "file": "fbx/%s/%s.fbx" % (cat, name),
                "blender_object": obj.name,
                "size_blender_m": {"x": r3(w), "y": r3(d), "z": r3(h)},
                "size_unity_m": {"x": r3(w), "y": r3(h), "z": r3(d)},
                "triangles": sum(len(p.vertices) - 2 for p in mesh.polygons),
                "materials": list(b.mats),
            })
            print("[Utsav] OK  %s/%s  %.2f x %.2f x %.2f m" % (cat, name, w, d, h))
        except Exception as e:
            failed.append(name)
            print("[Utsav] FAILED %s/%s: %s" % (cat, name, e))

    manifest = {
        "project": "Utsav",
        "schema_version": 1,
        "generated_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "blender_version": bpy.app.version_string,
        "units": "meters",
        "scale": 1.0,
        "origin": "ground level (z=0), centred on design origin",
        "front_axis_blender": "-Y",
        "fbx_export": {"axis_forward": "-Z", "axis_up": "Y", "apply_scale_options": "FBX_SCALE_ALL",
                       "bake_space_transform": True},
        "blend_file": BLEND_NAME,
        "failed": failed,
        "assets": entries,
    }
    with open(os.path.join(out, MANIFEST_NAME), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, BLEND_NAME), copy=True)
    print("[Utsav] Done: %d exported, %d failed -> %s" % (len(entries), len(failed), out))


main()