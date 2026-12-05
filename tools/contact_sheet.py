# Renders every normalized prop in a labelled grid to check scale/orientation.
#   blender -b --factory-startup --python tools/contact_sheet.py
import bpy, json, os, math
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
man = json.load(open(os.path.join(ROOT, "models", "manifest.json")))
bpy.ops.wm.read_factory_settings(use_empty=True)
cols, gap = 10, 3.2
for i, p in enumerate(man["props"]):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "models", p["file"]))
    x, y = (i % cols) * gap, -(i // cols) * gap
    for o in set(bpy.context.scene.objects) - before:
        if o.parent is None:
            o.location.x += x; o.location.y += y
    bpy.ops.object.text_add(location=(x - 1.2, y - 1.3, 0))
    t = bpy.context.object; t.data.body = p["id"]; t.data.size = 0.32
# 1.8 m reference figure height marker: a thin pole at the first slot
bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=1.8, location=(-1.4, 0, 0.9))
rows = math.ceil(len(man["props"]) / cols)
cx, cy = (cols - 1) * gap / 2, -(rows - 1) * gap / 2
bpy.ops.object.camera_add(location=(cx + 30, cy - 30, 34))
cam = bpy.context.object; cam.data.type = "ORTHO"; cam.data.ortho_scale = cols * gap * 1.25
cam.rotation_euler = (math.radians(60), 0, math.radians(45))
bpy.context.scene.camera = cam
bpy.ops.object.light_add(type="SUN", location=(0, 0, 10)); bpy.context.object.rotation_euler = (math.radians(40), math.radians(-30), 0)
bpy.context.object.data.energy = 3
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "TEXTURE"
sc.display.shading.show_object_outline = True
sc.render.resolution_x, sc.render.resolution_y = 2000, 1400
sc.render.filepath = os.path.join(ROOT, "_shots", "contact.png")
bpy.ops.render.render(write_still=True)
print("RENDERED", sc.render.filepath)
