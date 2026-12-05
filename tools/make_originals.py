# Original low-poly props for Vibe Tribe, built in Blender so they can be handed
# over with the project (no third-party license). Run:
#   blender -b --factory-startup --python tools/make_originals.py -- <out_dir>
import bpy, bmesh, math, sys, os
from mathutils import Vector

OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "_raw/original"
os.makedirs(OUT, exist_ok=True)

PALETTE = {
    "canvas": (0x10, 0x15, 0x1D), "outline": (0xF4, 0xF1, 0xE9), "sign": (0xF2, 0xC0, 0x6B),
    "screen": (0x72, 0xC6, 0xBD), "shadow": (0x56, 0x66, 0x75), "dark": (0x1E, 0x25, 0x30),
    "metal": (0x8A, 0x96, 0xA3), "red": (0xD9, 0x5D, 0x4F),
}
_mats = {}

def mat(name):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    r, g, b = (c / 255 for c in PALETTE[name])
    srgb = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (srgb(r), srgb(g), srgb(b), 1)
    bsdf.inputs["Roughness"].default_value = 0.7
    if name in ("screen", "sign"):
        bsdf.inputs["Emission Color"].default_value = (srgb(r), srgb(g), srgb(b), 1)
        bsdf.inputs["Emission Strength"].default_value = 0.6
    _mats[name] = m
    return m

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()

def finish(obj, m):
    obj.data.materials.append(mat(m))
    return obj

def box(name, size, loc, m, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier="bevel")
    return finish(o, m)

def cyl(name, r, depth, loc, m, rot=(0, 0, 0), verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    return finish(o, m)

def tube(name, pts, radius, m, sides=10):
    """Swept tube along a polyline (used for the arch and phone cord)."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 3
    curve.use_fill_caps = True
    sp = curve.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, co in zip(sp.points, pts):
        p.co = (*co, 1)
    o = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target="MESH")
    return finish(bpy.context.object, m)

def export(name):
    # Join, put origin at bottom-center, export GLB.
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    for p in o.data.polygons:
        p.use_smooth = False
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    xs = [v.co.x for v in o.data.vertices]; ys = [v.co.y for v in o.data.vertices]; zs = [v.co.z for v in o.data.vertices]
    off = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs)))
    for v in o.data.vertices:
        v.co -= off
    path = os.path.join(OUT, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True)
    print("WROTE", path, "dims", tuple(round(d, 3) for d in o.dimensions))

# --- Tribe Center arch: a chunky gilded U, the world's first landmark ---------
reset()
pts = []
w, h = 0.9, 1.5
for i in range(0, 9):
    pts.append((-w, 0, h * i / 8 * 0.62))
for i in range(0, 25):
    a = math.pi - math.pi * i / 24
    pts.append((w * math.cos(a), 0, h * 0.62 + w * math.sin(a) * 0.95))
for i in range(8, -1, -1):
    pts.append((w, 0, h * i / 8 * 0.62))
# rectangular-ish cross section: two parallel tubes + a bridge reads as a stone arch
tube("arch_front", [(x, -0.12, z) for x, y, z in pts], 0.16, "sign")
tube("arch_back", [(x, 0.12, z) for x, y, z in pts], 0.16, "sign")
tube("arch_core", pts, 0.2, "sign")
box("foot_l", (0.55, 0.6, 0.12), (-w, 0, 0.06), "outline", 0.02)
box("foot_r", (0.55, 0.6, 0.12), (w, 0, 0.06), "outline", 0.02)
box("keystone", (0.3, 0.5, 0.32), (0, 0, h * 0.62 + w * 0.95 + 0.02), "outline", 0.03)
export("tribe_arch")

# --- Studio video camera (sits on Quaternius' CC0 tripod or on its own) -------
reset()
box("body", (0.62, 0.3, 0.34), (0, 0, 0.17), "dark", 0.03)
cyl("lens", 0.11, 0.26, (0.43, 0, 0.18), "metal", rot=(0, math.pi / 2, 0))
cyl("lens_glass", 0.085, 0.02, (0.565, 0, 0.18), "screen", rot=(0, math.pi / 2, 0))
box("hood", (0.08, 0.3, 0.26), (0.6, 0, 0.18), "dark", 0.01)
cyl("reel_a", 0.13, 0.06, (-0.12, 0, 0.47), "dark", rot=(math.pi / 2, 0, 0))
cyl("reel_b", 0.13, 0.06, (0.16, 0, 0.47), "dark", rot=(math.pi / 2, 0, 0))
box("handle", (0.4, 0.06, 0.05), (0.02, 0, 0.37), "metal")
box("viewfinder", (0.16, 0.1, 0.12), (-0.38, 0.1, 0.28), "metal", 0.01)
cyl("rec_light", 0.03, 0.02, (0.2, -0.16, 0.28), "red", rot=(math.pi / 2, 0, 0))
export("video_camera")

# --- Business desk phone (Hey Quad) -----------------------------------------
reset()
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.09))
base = bpy.context.object
base.scale = (0.5, 0.42, 0.18)
bpy.ops.object.transform_apply(scale=True)
bm = bmesh.new(); bm.from_mesh(base.data)
for v in bm.verts:  # slope the top towards the user
    if v.co.z > 0.1 and v.co.y < 0:
        v.co.z -= 0.08
bm.to_mesh(base.data); bm.free()
finish(base, "dark")
box("screen", (0.2, 0.1, 0.01), (0.08, 0.05, 0.18), "screen")
for i in range(3):
    for j in range(3):
        box(f"key{i}{j}", (0.05, 0.045, 0.02), (-0.13 + i * 0.065, -0.04 - j * 0.055, 0.155 - j * 0.02), "outline", 0.005)
# handset resting along the left side
box("cradle", (0.14, 0.4, 0.04), (-0.32, 0, 0.12), "dark", 0.01)
box("handset", (0.11, 0.46, 0.06), (-0.32, 0, 0.17), "shadow", 0.02)
box("ear", (0.14, 0.11, 0.08), (-0.32, 0.2, 0.2), "shadow", 0.02)
box("mouth", (0.14, 0.11, 0.08), (-0.32, -0.2, 0.2), "shadow", 0.02)
cord = [(-0.38, -0.22 + 0.01 * i, 0.1 - 0.03 * math.sin(i * 0.8)) for i in range(0, 10)]
tube("cord", cord, 0.012, "shadow")
cyl("ai_led", 0.025, 0.02, (0.2, -0.13, 0.15), "sign")
export("desk_phone")

# --- Whiteboard on wheels (NovaFront / CoLateral) ----------------------------
reset()
box("board", (1.2, 0.05, 0.78), (0, 0, 1.0), "outline", 0.01)
box("frame_t", (1.24, 0.07, 0.04), (0, 0, 1.4), "metal")
box("frame_b", (1.24, 0.07, 0.04), (0, 0, 0.6), "metal")
box("tray", (0.9, 0.12, 0.03), (0, -0.06, 0.6), "metal")
for x in (-0.62, 0.62):
    box(f"leg{x}", (0.04, 0.04, 1.4), (x, 0, 0.72), "metal")
    box(f"foot{x}", (0.05, 0.5, 0.04), (x, 0, 0.06), "metal")
    for y in (-0.22, 0.22):
        cyl(f"wheel{x}{y}", 0.04, 0.03, (x, y, 0.04), "dark", rot=(0, math.pi / 2, 0))
# a sketched chart on the board
box("bar1", (0.08, 0.01, 0.15), (-0.35, -0.03, 0.75), "screen")
box("bar2", (0.08, 0.01, 0.28), (-0.2, -0.03, 0.81), "screen")
box("bar3", (0.08, 0.01, 0.42), (-0.05, -0.03, 0.88), "sign")
box("note", (0.22, 0.01, 0.16), (0.32, -0.03, 1.18), "sign")
export("whiteboard")

# --- The mainframe: the clickable terminal every room shares ------------------
reset()
box("tower", (0.5, 0.42, 1.1), (0, 0, 0.55), "dark", 0.03)
box("screen_bezel", (0.44, 0.04, 0.32), (0, -0.21, 0.82), "shadow", 0.01)
box("screen", (0.38, 0.02, 0.26), (0, -0.23, 0.82), "screen")
for i in range(5):
    cyl(f"led{i}", 0.018, 0.02, (-0.16 + i * 0.08, -0.215, 0.6), "sign" if i % 2 else "screen", rot=(math.pi / 2, 0, 0))
for i in range(4):
    box(f"vent{i}", (0.36, 0.01, 0.025), (0, -0.215, 0.18 + i * 0.06), "shadow")
box("keyboard", (0.4, 0.18, 0.04), (0, -0.4, 0.47), "outline", 0.01)
box("shelf", (0.46, 0.22, 0.03), (0, -0.33, 0.44), "shadow")
export("mainframe")
