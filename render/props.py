# Extra HeyMia renders built on scene.py: tier stacks, the keypad key and the "talk" phone angle.
# Usage: python3 props.py <stack-1..5 | key | talk> <samples> <scale>
import sys, os, random
HERE = os.path.dirname(os.path.abspath(__file__))
what_, samples_, scale_ = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "64", sys.argv[3] if len(sys.argv) > 3 else "1"
sys.argv = [sys.argv[0], "none", samples_, scale_]
exec(open(f"{HERE}/scene.py").read())

STACKS = {"stack-1": 1, "stack-2": 2, "stack-3": 4, "stack-4": 7, "stack-5": 11}

def stack(name, n):
    random.seed(n * 7 + 3)
    silver = mat("coin", (0.74, 0.75, 0.78), metallic=1, rough=0.24)
    glass = mat("face", (0.004, 0.004, 0.005), rough=0.05, coat=1, coat_rough=0.02)
    t = 0.1
    ox = oy = 0.0
    for i in range(n):
        if i:
            ox = max(-0.035, min(0.035, ox + random.uniform(-0.022, 0.022)))
            oy = max(-0.035, min(0.035, oy + random.uniform(-0.022, 0.022)))
        bpy.ops.mesh.primitive_cylinder_add(radius=0.5, depth=t - 0.004, vertices=128, location=(ox, oy, 0.002 + t / 2 + i * t))
        c = bpy.context.active_object
        for p in c.data.polygons: p.use_smooth = True
        bevel(c, 0.016, 4); c.data.materials.append(silver)
    top = 0.002 + n * t
    bpy.ops.mesh.primitive_cylinder_add(radius=0.405, depth=0.006, vertices=128, location=(ox, oy, top - 0.0015))
    f = bpy.context.active_object
    for p in f.data.polygons: p.use_smooth = True
    bevel(f, 0.002, 2); f.data.materials.append(glass)
    floor()
    area("key", (-3.2, -4.6, 4.2), (0, 0, 0.5), 3.4, 420)
    area("rim", (2.6, 3.4, 2.6), (0, 0, 0.6), 0.7, 1300, size_y=4.0)
    area("rim2", (-3.0, 3.0, 1.6), (0, 0, 0.5), 0.5, 380, size_y=3.0)
    area("kick", (2.8, -2.2, 0.5), (0, 0, 0.4), 0.6, 240, color=(1.0, 0.78, 0.58))
    area("sheen", (2.0, -5.5, 2.6), (0, 0, 0.6), 0.5, 120, size_y=3.5)
    cloc = (0.0, -6.0, 2.25)
    cam = camera(cloc, (0, 0, 0.42), 80, 8, (Vector(cloc) - Vector((0, 0, 0.5))).length)
    res = (600, 900)
    scene.render.resolution_x = int(res[0] * scale); scene.render.resolution_y = int(res[1] * scale)
    scene.render.film_transparent = False
    h = 0.25
    z = top + 0.002
    meta = {
        "n": n,
        "face": [proj(cam, (ox + x, oy + y, z)) for x, y in ((-h, h), (h, h), (h, -h), (-h, -h))],
        "top": proj(cam, (ox, oy, z)),
        "base": proj(cam, (0, -0.5, 0)),
        "crown": proj(cam, (ox, oy + 0.5, z)),
    }
    json.dump(meta, open(f"{OUT}/{name}.json", "w"))
    if samples == 0: return
    scene.render.filepath = f"{OUT}/{name}.png"
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)

def key():
    metal = mat("frame", (0.62, 0.63, 0.66), metallic=1, rough=0.3)
    glass = mat("glass", (0.012, 0.012, 0.014), rough=0.12, coat=1, coat_rough=0.04)
    S, r, d, g = 1.0, 0.24, 0.2, 0.03
    body = rounded_prism("kbody", S, S, r, d); bevel(body, 0.03, 4); body.data.materials.append(metal)
    front = rounded_prism("kfront", S - 2*g, S - 2*g, r - g, 0.01); front.location = (0, -0.006, g)
    bevel(front, 0.004, 2); front.data.materials.append(glass)
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.05, 0.055, 1)
    area("key", (-2.5, -4, 4.0), (0, 0, 0.5), 3, 260)
    area("top", (0, -1.2, 4.5), (0, 0, 0.5), 3, 520)
    area("rim", (2.5, 2.0, 2.4), (0, 0, 0.5), 0.8, 500, size_y=3)
    area("kick", (2.6, -2, -0.6), (0, 0, 0.5), 0.6, 50, color=(1.0, 0.8, 0.6))
    cam = camera((0, -3.5, 0.58), (0, 0, 0.5), 80, 16, 3.5)
    scene.render.resolution_x = scene.render.resolution_y = int(520 * scale)
    scene.render.film_transparent = True
    m = g + 0.012
    y = -0.012
    meta = {"face": [proj(cam, p) for p in ((-S/2 + m, y, S - m), (S/2 - m, y, S - m), (S/2 - m, y, m), (-S/2 + m, y, m))]}
    json.dump(meta, open(f"{OUT}/key.json", "w"))
    scene.render.filepath = f"{OUT}/key.png"
    scene.render.image_settings.file_format = "PNG"; scene.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)

SHOTS["talk"] = (21, 10, (0.0, -6.5, 1.75), (0.0, 0, 0.7), 80, (1200, 1150))
if what_ in STACKS: stack(what_, STACKS[what_])
elif what_ == "key": key()
elif what_ == "talk": stage("talk")
