# Headless Blender scene for the HeyMia device stage. Usage: python3 scene.py <what> <samples> <scale>
import bpy, bmesh, sys, json, math, os
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

OUT = os.path.dirname(os.path.abspath(__file__))
what = sys.argv[1] if len(sys.argv) > 1 else "hero"
samples = int(sys.argv[2]) if len(sys.argv) > 2 else 64
scale = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.render.threads_mode = "FIXED"
scene.render.threads = 2
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Punchy"
except Exception:
    try: scene.view_settings.look = "Punchy"
    except Exception: pass
world = bpy.data.worlds.new("w"); scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)

def mat(name, base, metallic=0.0, rough=0.4, coat=0.0, coat_rough=0.05, emission=None, strength=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    for k in ("Coat Weight", "Coat"):
        if k in b.inputs: b.inputs[k].default_value = coat; break
    if "Coat Roughness" in b.inputs: b.inputs["Coat Roughness"].default_value = coat_rough
    if emission:
        for k in ("Emission Color", "Emission"):
            if k in b.inputs: b.inputs[k].default_value = (*emission, 1); break
        b.inputs["Emission Strength"].default_value = strength
    return m

def rounded_prism(name, w, h, r, depth, segs=14):
    # rounded rectangle in XZ (centred on x, bottom at z=0), extruded along +Y from 0 to depth
    bm = bmesh.new()
    pts = []
    for cx, cz, a0 in ((w/2-r, h-r, 0), (-w/2+r, h-r, 90), (-w/2+r, r, 180), (w/2-r, r, 270)):
        for i in range(segs + 1):
            a = math.radians(a0 + 90 * i / segs)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    front = [bm.verts.new((x, 0, z)) for x, z in pts]
    back = [bm.verts.new((x, depth, z)) for x, z in pts]
    bm.faces.new(list(reversed(front)))
    bm.faces.new(back)
    n = len(pts)
    for i in range(n):
        bm.faces.new((front[i], front[(i+1) % n], back[(i+1) % n], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = len(p.vertices) == 4
    return ob

def bevel(ob, width, segs=3):
    m = ob.modifiers.new("bevel", "BEVEL"); m.width = width; m.segments = segs
    m.limit_method = "ANGLE"; m.angle_limit = math.radians(50); m.harden_normals = True
    return m

def box(name, size, loc):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.active_object; ob.name = name; ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    bevel(ob, min(size) * 0.3, 3)
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def area(name, loc, target, size, power, color=(1, 1, 1), size_y=None):
    l = bpy.data.lights.new(name, "AREA"); l.energy = power; l.color = color
    l.shape = "RECTANGLE" if size_y else "SQUARE"; l.size = size
    if size_y: l.size_y = size_y
    ob = bpy.data.objects.new(name, l); scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob

def camera(loc, target, lens, fstop, focus):
    c = bpy.data.cameras.new("cam"); c.lens = lens; c.sensor_width = 36
    c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus
    ob = bpy.data.objects.new("cam", c); scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    scene.camera = ob
    bpy.context.view_layer.update()
    return ob

def proj(cam, p):
    v = world_to_camera_view(scene, cam, Vector(p))
    return [round(v.x, 6), round(1 - v.y, 6)]

W, H, R, D = 0.72, 1.5, 0.112, 0.078

def phone(yaw, lean):
    root = bpy.data.objects.new("root", None); scene.collection.objects.link(root)
    metal = mat("frame", (0.62, 0.63, 0.66), metallic=1, rough=0.3)
    glass = mat("glass", (0.004, 0.004, 0.005), rough=0.035, coat=1, coat_rough=0.02)
    lens = mat("lens", (0.0, 0.0, 0.0), rough=0.02, coat=1)
    lensring = mat("lensring", (0.05, 0.05, 0.055), metallic=1, rough=0.25)
    body = rounded_prism("body", W, H, R, D); body.location.y = -D/2
    bevel(body, 0.014, 4); body.data.materials.append(metal)
    g = 0.011  # frame lip around the glass
    front = rounded_prism("front", W - 2*g, H - 2*g, R - g, 0.006); front.location = (0, -D/2 - 0.0035, g)
    bevel(front, 0.0025, 2); front.data.materials.append(glass)
    backg = rounded_prism("back", W - 2*g, H - 2*g, R - g, 0.006); backg.location = (0, D/2 - 0.0025, g)
    bevel(backg, 0.0025, 2); backg.data.materials.append(mat("backglass", (0.02, 0.02, 0.022), rough=0.28, coat=0.6))
    # front camera: a small lens under the glass
    bpy.ops.mesh.primitive_cylinder_add(radius=0.013, depth=0.002, vertices=40, location=(0, -D/2 - 0.0042, H - 0.075), rotation=(math.radians(90), 0, 0))
    cam_l = bpy.context.active_object; cam_l.data.materials.append(lensring)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.008, depth=0.0024, vertices=40, location=(0, -D/2 - 0.0044, H - 0.075), rotation=(math.radians(90), 0, 0))
    cam_i = bpy.context.active_object; cam_i.data.materials.append(lens)
    parts = [body, front, backg, cam_l, cam_i]
    parts.append(box("power", (0.012, 0.03, 0.17), (W/2 + 0.002, 0, 1.0)))
    parts.append(box("vol", (0.012, 0.03, 0.26), (-W/2 - 0.002, 0, 1.02)))
    parts.append(box("key", (0.012, 0.03, 0.07), (-W/2 - 0.002, 0, 1.24)))
    for p in parts[5:]: p.data.materials.append(metal)
    for p in parts: p.parent = root
    col = bpy.data.collections.new("phone"); scene.collection.children.link(col)
    for p in parts: col.objects.link(p)
    root["col"] = col.name
    col2 = bpy.data.collections.new("metal"); scene.collection.children.link(col2)
    for p in parts:
        if p is not front: col2.objects.link(p)
    root.rotation_euler = (math.radians(-lean), 0, math.radians(yaw))
    root.location = (0, 0, 0.004)
    bpy.context.view_layer.update()
    m = 0.03  # screen inset from the body edge
    y = -D/2 - 0.0066
    local = [(-W/2 + m, y, H - m), (W/2 - m, y, H - m), (W/2 - m, y, m), (-W/2 + m, y, m)]
    world_pts = [root.matrix_world @ Vector(p) for p in local]
    return root, world_pts

def floor():
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    f = bpy.context.active_object
    f.data.materials.append(mat("floor", (0.006, 0.006, 0.007), rough=0.14, coat=0.3, coat_rough=0.05))
    return f

SHOTS = {
    # name: (yaw, lean, cam loc, target, lens, res)
    "hero": (-24, 5, (0.0, -6.3, 1.36), (0.0, 0, 0.72), 80, (1500, 1150)),
    "front": (9, 4, (0.0, -7.4, 1.2), (0.0, 0, 0.74), 85, (900, 1200)),
    "close": (28, 6, (0.0, -6.4, 0.62), (0.0, 0, 0.66), 70, (1500, 1050)),
}

def stage(name):
    yaw, lean, cloc, ctar, lens, res = SHOTS[name]
    root, pts = phone(yaw, lean)
    floor()
    area("key", (-3.2, -4.6, 4.2), (0, 0, 0.8), 3.4, 520)
    col = bpy.data.collections[root["col"]]
    for l in (area("rim", (2.6, 3.4, 2.6), (0, 0, 0.9), 0.7, 1500, size_y=4.0),
              area("rim2", (-3.0, 3.0, 1.6), (0, 0, 0.8), 0.5, 420, size_y=3.0),
              area("kick", (2.8, -2.2, 0.5), (0, 0, 0.6), 0.6, 320, color=(1.0, 0.78, 0.58)),
              area("sheen", (2.2, -5.5, 2.4), (0, 0, 0.9), 0.5, 160, size_y=3.5)):
        l.light_linking.receiver_collection = bpy.data.collections["metal"] if l.name in ("kick", "sheen") else col
    focus = (Vector(cloc) - Vector((0, 0, 0.75))).length
    cam = camera(cloc, ctar, lens, 2.8, focus)
    scene.render.resolution_x = int(res[0] * scale); scene.render.resolution_y = int(res[1] * scale)
    scene.render.film_transparent = False
    meta = {
        "w": res[0], "h": res[1],
        "screen": [proj(cam, p) for p in pts],
        "mirror": [proj(cam, (p.x, p.y, -p.z)) for p in pts],
        "floor": [[[x, y], proj(cam, (x, y, 0))] for x, y in ((-2, -3), (2, -3), (2, 3), (-2, 3))],
        "base": proj(cam, (0, 0, 0)),
        "body": [proj(cam, root.matrix_world @ Vector((x, y, z))) for x in (-W/2 - 0.01, W/2 + 0.01) for y in (-D/2 - 0.01, D/2 + 0.01) for z in (0, H)],
    }
    json.dump(meta, open(f"{OUT}/{name}.json", "w"))
    if samples == 0: return
    scene.render.filepath = f"{OUT}/{name}.png"
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)

def token(name, rx, rz):
    silver = mat("rim", (0.78, 0.79, 0.82), metallic=1, rough=0.22)
    dark = mat("edge", (0.16, 0.16, 0.17), metallic=1, rough=0.35)
    root = bpy.data.objects.new("root", None); scene.collection.objects.link(root)
    # annulus rim: outer cylinder with the face cut through, so the real logo shows from the page
    bm = bmesh.new()
    seg = 96; ro, ri, t = 1.0, 0.8, 0.26
    rings = []
    for r, y in ((ro, -t/2), (ri, -t/2), (ri, t/2), (ro, t/2)):
        rings.append([bm.verts.new((r * math.cos(2*math.pi*i/seg), y, r * math.sin(2*math.pi*i/seg))) for i in range(seg)])
    for a in range(4):
        A, B = rings[a], rings[(a+1) % 4]
        for i in range(seg):
            bm.faces.new((A[i], A[(i+1) % seg], B[(i+1) % seg], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("ring"); bm.to_mesh(me); bm.free()
    ring = bpy.data.objects.new("ring", me); scene.collection.objects.link(ring)
    for p in me.polygons: p.use_smooth = True
    bevel(ring, 0.03, 3); ring.data.materials.append(silver)
    ring.parent = root
    root.rotation_euler = (math.radians(rx), 0, math.radians(rz))
    bpy.context.view_layer.update()
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.42, 0.43, 0.46, 1)
    area("key", (-2.5, -4, 3.5), (0, 0, 0), 3, 420)
    area("fill", (1.5, -6, -1.0), (0, 0, 0), 5, 380)
    area("top", (0, -1.5, 5), (0, 0, 0), 4, 500)
    area("rim", (2.5, 3.0, 2.0), (0, 0, 0), 0.8, 900, size_y=3)
    area("kick", (2.5, -2, -1.5), (0, 0, 0), 0.6, 60, color=(1.0, 0.8, 0.6))
    cam = camera((0, -9, 0), (0, 0, 0), 80, 16, 9)
    scene.render.resolution_x = scene.render.resolution_y = int(420 * scale)
    scene.render.film_transparent = True
    yb = t/2 * 0.2  # logo plane sits just behind the front of the rim
    sq = [(-ri, -yb, ri), (ri, -yb, ri), (ri, -yb, -ri), (-ri, -yb, -ri)]
    meta = {"face": [proj(cam, root.matrix_world @ Vector(p)) for p in sq]}
    json.dump(meta, open(f"{OUT}/{name}.json", "w"))
    scene.render.filepath = f"{OUT}/{name}.png"
    scene.render.image_settings.file_format = "PNG"; scene.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)

TOKENS = {"token-a": (-14, 26), "token-b": (12, -32), "token-c": (-22, -10)}
if what in SHOTS: stage(what)
elif what in TOKENS: token(what, *TOKENS[what])
