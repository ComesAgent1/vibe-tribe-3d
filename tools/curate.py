# Normalizes every prop in catalog.json: real-world meters, origin at bottom-center,
# +Y up, one GLB per prop, then writes models/manifest.json. Run from repo root:
#   blender -b --factory-startup --python tools/curate.py
import bpy, json, os, shutil
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "_raw")
OUT = os.path.join(ROOT, "models")
cat = json.load(open(os.path.join(ROOT, "tools", "catalog.json"), encoding="utf-8"))

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def import_file(path):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.context.scene.objects if o not in before]

def world_bbox(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs if o.type == "MESH" for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi

def roots(objs):
    return [o for o in objs if o.parent is None]

manifest = []
for p in cat["props"]:
    if p.get("raw"):
        # Skinned characters: Blender's bbox ignores the armature, so ship them as-is
        # (native height ~0.78 m) and scale in the engine.
        folder = os.path.join(OUT, p["room"]); os.makedirs(folder, exist_ok=True)
        shutil.copy(os.path.join(RAW, p["src"]), os.path.join(folder, p["id"] + ".glb"))
        tex = os.path.join(os.path.dirname(os.path.join(RAW, p["src"])), "Textures")
        if os.path.isdir(tex):  # these GLBs reference Textures/colormap.png externally
            shutil.copytree(tex, os.path.join(folder, "Textures"), dirs_exist_ok=True)
        pack = cat["packs"][p["pack"]]
        manifest.append({"id": p["id"], "room": p["room"], "file": f"{p['room']}/{p['id']}.glb", "size_m": p["native_size"],
                         "tags": p["tags"], "author": pack["author"], "license": pack["license"], "source": pack["url"], "animated": True})
        print("OK raw", p["id"]); continue
    clear()
    srcs = p.get("parts") or [p["src"]]
    groups = []
    z = 0.0
    for s in srcs:
        objs = import_file(os.path.normpath(os.path.join(RAW, s)))
        bpy.context.view_layer.update()
        lo, hi = world_bbox(objs)
        # Stack multi-part props (rocket) on top of each other, centered.
        for r in roots(objs):
            r.location += Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, z - lo.z))
        bpy.context.view_layer.update()
        z += hi.z - lo.z
        groups += objs
    bpy.context.view_layer.update()
    lo, hi = world_bbox(groups)
    k = p["scale"] if "scale" in p else (p["width"] / max(hi.x - lo.x, hi.y - lo.y)) if "width" in p else p["height"] / max(hi.z - lo.z, 1e-6)
    # Parent everything under one empty, scale + recenter it.
    pivot = bpy.data.objects.new(p["id"], None)
    bpy.context.collection.objects.link(pivot)
    for r in roots(groups):
        r.parent = pivot
    pivot.scale = (k, k, k)
    pivot.location = Vector((-(lo.x + hi.x) / 2 * k, -(lo.y + hi.y) / 2 * k, -lo.z * k))
    bpy.context.view_layer.update()
    lo2, hi2 = world_bbox(groups)
    folder = os.path.join(OUT, p["room"])
    os.makedirs(folder, exist_ok=True)
    out = os.path.join(folder, p["id"] + ".glb")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, export_apply=True)
    pack = cat["packs"][p["pack"]]
    size = [round(hi2.x - lo2.x, 3), round(hi2.z - lo2.z, 3), round(hi2.y - lo2.y, 3)]  # x, y(up), z in glTF axes
    manifest.append({
        "id": p["id"], "room": p["room"], "file": f"{p['room']}/{p['id']}.glb", "size_m": size,
        "tags": p["tags"], "author": p.get("author", pack["author"]), "license": pack["license"],
        "source": p.get("url", pack["url"]), "animated": bool(bpy.data.actions),
    })
    print("OK", p["id"], size)

json.dump({"units": "meters, +Y up, origin bottom-center", "props": manifest},
          open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8"), indent=2)
print("MANIFEST", len(manifest))
