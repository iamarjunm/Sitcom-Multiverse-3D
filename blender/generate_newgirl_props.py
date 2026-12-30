"""
Headless Blender 5.3.1 procedural asset generator for New Girl Loft 4D hero props.
Creates 6 crisp, beveled, smooth-shaded, metric .glb files in public/models/:
  1. ng_douchebag_jar.glb  (0.22 x 0.22 x 0.30 m)
  2. ng_ferguson_cat.glb   (0.46 x 0.46 x 0.34 m)
  3. ng_urinal.glb         (0.42 x 0.34 x 0.72 m)
  4. ng_ukulele.glb        (0.22 x 0.08 x 0.56 m)
  5. ng_cookie_box.glb     (0.26 x 0.26 x 0.14 m)
  6. ng_swuit_rack.glb     (0.54 x 0.34 x 1.62 m)

Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python blender/generate_newgirl_props.py
"""

import math
import os
import sys
import traceback

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
OUT_DIR = os.path.join(PROJECT_DIR, "public", "models")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def set_smooth(obj):
    if obj.type != "MESH" or obj.data is None:
        return
    mesh = obj.data
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()


def add_uv_box_projection(obj, scale=1.0):
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    for poly in mesh.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            if az >= ax and az >= ay:
                uv_layer[li].uv = (v.x * scale + 0.5, v.y * scale + 0.5)
            elif ax >= ay:
                uv_layer[li].uv = (v.y * scale + 0.5, v.z * scale + 0.5)
            else:
                uv_layer[li].uv = (v.x * scale + 0.5, v.z * scale + 0.5)


def make_mat(name, base_color=(0.8, 0.8, 0.8, 1.0), roughness=0.5, metallic=0.0, alpha=1.0, ior=1.45, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["IOR"].default_value = ior
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_image_mat(name, rgb_float, roughness=0.65, metallic=0.0):
    img_name = f"{name}_img"
    if img_name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[img_name])
    h, w, _ = rgb_float.shape
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(rgb_float, 0.0, 1.0)
    rgba = np.ascontiguousarray(rgba, dtype=np.float32)
    img = bpy.data.images.new(name=img_name, width=w, height=h, alpha=False, float_buffer=False)
    # CRITICAL in Blender 5.3: set colorspace BEFORE foreach_set pixels!
    img.colorspace_settings.name = "sRGB"
    img.pixels.foreach_set(rgba.ravel())
    img.update()
    img.pack()

    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


FONT_5X7 = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "J": ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
}


def draw_text(arr, text, x0, y0, scale, color):
    h, w, _ = arr.shape
    cx = int(x0)
    for ch in text.upper():
        glyph = FONT_5X7.get(ch, FONT_5X7[" "])
        for r, row in enumerate(glyph):
            gy = int(y0) + (6 - r) * scale
            for c, bit in enumerate(row):
                if bit == "1":
                    gx = cx + c * scale
                    arr[max(0, gy):min(h, gy + scale), max(0, gx):min(w, gx + scale)] = color
        cx += 6 * scale


def add_box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    set_smooth(obj)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), verts=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    set_smooth(obj)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_sphere(name, radius, loc, mat, scale=(1, 1, 1), segs=20, rings=14):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    set_smooth(obj)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_torus(name, major_r, minor_r, loc, mat, rot=(0, 0, 0), maj_seg=24, min_seg=10):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=maj_seg,
        minor_segments=min_seg,
        major_radius=major_r,
        minor_radius=minor_r,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def normalize_and_export(objs, filename):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    # Compute world bbox of selected objects (Blender Z-up!)
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            mins.x = min(mins.x, wc.x)
            mins.y = min(mins.y, wc.y)
            mins.z = min(mins.z, wc.z)
            maxs.x = max(maxs.x, wc.x)
            maxs.y = max(maxs.y, wc.y)
            maxs.z = max(maxs.z, wc.z)

    cx = (mins.x + maxs.x) * 0.5
    cy = (mins.y + maxs.y) * 0.5
    shift = Vector((-cx, -cy, -mins.z))
    for o in objs:
        o.location += shift

    os.makedirs(OUT_DIR, exist_ok=True)
    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_materials="EXPORT",
        export_texcoords=True,
        export_draco_mesh_compression_enable=False,
    )
    sz = os.path.getsize(out_path)
    print(f"[OK] {filename}: {sz:,} bytes  dims=({maxs.x-mins.x:.3f}, {maxs.y-mins.y:.3f}, {maxs.z-mins.z:.3f})m")


def build_douchebag_jar():
    """Apothecary glass jar (~0.22 x 0.22 x 0.30m) with bail wire, green bills, coins, sticky notes & crisp label."""
    reset_scene()
    objs = []
    glass = make_mat("jar_glass", (0.86, 0.96, 0.92, 1.0), roughness=0.06, metallic=0.04, alpha=0.32, ior=1.52)
    wire = make_mat("jar_wire", (0.76, 0.78, 0.80, 1.0), roughness=0.22, metallic=0.92)
    gasket = make_mat("jar_gasket", (0.86, 0.42, 0.22, 1.0), roughness=0.65)
    bill_a = make_mat("jar_bill_a", (0.28, 0.54, 0.30, 1.0), roughness=0.82)
    bill_b = make_mat("jar_bill_b", (0.38, 0.64, 0.36, 1.0), roughness=0.82)
    coin = make_mat("jar_coin", (0.85, 0.68, 0.28, 1.0), roughness=0.28, metallic=0.9)
    sticky = make_mat("jar_sticky", (0.98, 0.52, 0.68, 1.0), roughness=0.85)

    # Label texture (clean masking tape look)
    lbl = np.full((128, 256, 3), [0.95, 0.91, 0.80], dtype=np.float32)
    lbl[:6, :] = [0.76, 0.70, 0.56]
    lbl[-6:, :] = [0.76, 0.70, 0.56]
    draw_text(lbl, "DOUCHEBAG", 16, 70, 4, [0.10, 0.11, 0.12])
    draw_text(lbl, "JAR", 84, 24, 5, [0.58, 0.16, 0.14])
    label_mat = make_image_mat("jar_label", lbl, roughness=0.86)

    # Lathed apothecary jar profile
    profile = [
        (0.0, 0.0), (0.088, 0.0), (0.102, 0.015), (0.108, 0.055),
        (0.108, 0.175), (0.095, 0.215), (0.078, 0.238), (0.084, 0.256),
        (0.076, 0.262), (0.068, 0.242),
    ]
    bm = bmesh.new()
    seg = 28
    rings = []
    for r, z in profile:
        if r == 0.0:
            v = bm.verts.new((0.0, 0.0, z))
            rings.append([v])
        else:
            ring = []
            for i in range(seg):
                a = i * math.tau / seg
                ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
            rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        if len(r0) == 1:
            for i in range(seg):
                bm.faces.new([r0[0], r1[(i + 1) % seg], r1[i]])
        else:
            for i in range(seg):
                bm.faces.new([r0[i], r0[(i + 1) % seg], r1[(i + 1) % seg], r1[i]])
    mesh = bpy.data.meshes.new("JarBody")
    bm.to_mesh(mesh)
    bm.free()
    body = bpy.data.objects.new("JarBody", mesh)
    bpy.context.collection.objects.link(body)
    body.data.materials.append(glass)
    set_smooth(body)
    objs.append(body)

    # Gasket ring + hinged glass dome lid + steel bail wire
    objs.append(add_torus("JarGasket", 0.080, 0.008, (0, 0, 0.258), gasket))
    objs.append(add_sphere("JarLid", 0.080, (0, 0, 0.266), glass, scale=(1.0, 1.0, 0.38)))
    objs.append(add_cyl("JarLidKnob", 0.022, 0.020, (0, 0, 0.295), glass, verts=18))
    objs.append(add_torus("JarNeckRing", 0.084, 0.004, (0, 0, 0.244), wire))
    objs.append(add_torus("JarBailClamp", 0.072, 0.0038, (0.048, 0, 0.232), wire, rot=(0, math.radians(72), 0)))
    objs.append(add_cyl("JarBailLever", 0.0035, 0.068, (0.095, 0, 0.205), wire, rot=(0, math.radians(18), 0), verts=10))

    # Crumpled green dollar bills inside jar
    for i in range(18):
        ang = i * 2.399
        rad = 0.012 + (i % 5) * 0.011
        z = 0.028 + i * 0.0095
        b = add_box(
            f"Bill_{i}",
            (0.068, 0.036, 0.005),
            (math.cos(ang) * rad, math.sin(ang) * rad, z),
            bill_a if i % 2 == 0 else bill_b,
            rot=(math.sin(i * 1.9) * 0.45, math.cos(i * 1.3) * 0.45, ang),
        )
        objs.append(b)
    # Brass coins resting along bottom rim
    for i in range(10):
        ang = i * 0.62
        objs.append(add_cyl(f"Coin_{i}", 0.012, 0.003, (math.cos(ang) * 0.062, math.sin(ang) * 0.062, 0.015 + (i % 3) * 0.004), coin, verts=12))
    # Pink sticky note stuck inside/side
    objs.append(add_box("StickyNote", (0.044, 0.003, 0.044), (0.052, -0.095, 0.165), sticky, rot=(0.06, -0.1, 0.48)))

    # Curved masking-tape front label facing +Y in Blender (-> -Z / +Z in glTF, centered at front)
    bm2 = bmesh.new()
    segs = 14
    uv_l = bm2.loops.layers.uv.new("UVMap")
    r_lbl = 0.1105
    z0, z1 = 0.105, 0.162
    ang_span = math.radians(66)
    vs_bot, vs_top = [], []
    for i in range(segs + 1):
        t = i / segs
        a = -math.pi / 2 + (t - 0.5) * ang_span
        vs_bot.append(bm2.verts.new((math.cos(a) * r_lbl, math.sin(a) * r_lbl, z0)))
        vs_top.append(bm2.verts.new((math.cos(a) * r_lbl, math.sin(a) * r_lbl, z1)))
    for i in range(segs):
        t0, t1 = i / segs, (i + 1) / segs
        f = bm2.faces.new([vs_bot[i], vs_bot[i + 1], vs_top[i + 1], vs_top[i]])
        for loop, uv in zip(f.loops, [(t0, 0), (t1, 0), (t1, 1), (t0, 1)]):
            loop[uv_l].uv = uv
    lm = bpy.data.meshes.new("JarLabel")
    bm2.to_mesh(lm)
    bm2.free()
    lbl_obj = bpy.data.objects.new("JarLabel", lm)
    bpy.context.collection.objects.link(lbl_obj)
    lbl_obj.data.materials.append(label_mat)
    set_smooth(lbl_obj)
    objs.append(lbl_obj)

    normalize_and_export(objs, "ng_douchebag_jar.glb")


def build_ferguson_cat():
    """Sculpted brown-and-white tabby cat (Furguson) on tufted burgundy velvet cushion with gold bell collar."""
    reset_scene()
    objs = []
    cushion_mat = make_mat("ferg_cushion", (0.48, 0.10, 0.16, 1.0), roughness=0.88)
    trim_mat = make_mat("ferg_trim", (0.85, 0.68, 0.28, 1.0), roughness=0.45, metallic=0.65)
    fur_brown = make_mat("ferg_brown", (0.34, 0.24, 0.17, 1.0), roughness=0.92)
    fur_stripe = make_mat("ferg_stripe", (0.18, 0.12, 0.08, 1.0), roughness=0.94)
    fur_white = make_mat("ferg_white", (0.92, 0.89, 0.84, 1.0), roughness=0.92)
    nose_pink = make_mat("ferg_nose", (0.86, 0.50, 0.52, 1.0), roughness=0.55)
    eye_green = make_mat("ferg_eye", (0.28, 0.72, 0.30, 1.0), roughness=0.14)
    pupil = make_mat("ferg_pupil", (0.04, 0.04, 0.05, 1.0), roughness=0.12)
    collar = make_mat("ferg_collar", (0.78, 0.16, 0.18, 1.0), roughness=0.5)

    # Tufted velvet cushion base
    objs.append(add_cyl("CushionBase", 0.23, 0.075, (0, 0, 0.038), cushion_mat, verts=28))
    objs.append(add_torus("CushionPiping", 0.228, 0.009, (0, 0, 0.072), trim_mat, maj_seg=28))
    objs.append(add_torus("CushionPipingBot", 0.228, 0.008, (0, 0, 0.008), trim_mat, maj_seg=28))

    # Seated plump tabby cat body (facing -Y so glTF +Z faces outward)
    objs.append(add_sphere("CatBody", 0.095, (0, 0.025, 0.145), fur_brown, scale=(0.95, 1.12, 1.08)))
    objs.append(add_sphere("CatChest", 0.068, (0, -0.045, 0.165), fur_white, scale=(0.9, 0.72, 0.96)))
    # Front paws
    for sx in (-0.038, 0.038):
        objs.append(add_cyl(f"CatLeg_{sx}", 0.024, 0.09, (sx, -0.068, 0.125), fur_brown, verts=14))
        objs.append(add_sphere(f"CatPaw_{sx}", 0.026, (sx, -0.088, 0.088), fur_white, scale=(1.0, 1.22, 0.65)))
    # Back haunches
    for sx in (-0.062, 0.062):
        objs.append(add_sphere(f"CatHaunch_{sx}", 0.056, (sx, 0.042, 0.12), fur_brown, scale=(0.82, 1.15, 0.92)))

    # Tabby stripe bands across back
    for sz in (0.14, 0.175, 0.205):
        objs.append(add_torus(f"Stripe_{sz}", 0.086, 0.009, (0, 0.035, sz), fur_stripe, rot=(math.radians(24), 0, 0), maj_seg=18))

    # Rounded head + white muzzle + green eyes + ears
    head_c = (0, -0.042, 0.268)
    objs.append(add_sphere("CatHead", 0.068, head_c, fur_brown, scale=(1.08, 0.96, 0.94)))
    objs.append(add_sphere("CatMuzzle", 0.032, (0, -0.095, 0.252), fur_white, scale=(1.2, 0.72, 0.78)))
    objs.append(add_sphere("CatNose", 0.009, (0, -0.114, 0.260), nose_pink, scale=(1.2, 0.8, 0.85)))
    for sx in (-0.028, 0.028):
        objs.append(add_sphere(f"CatEye_{sx}", 0.014, (sx, -0.094, 0.278), eye_green, scale=(1.0, 0.6, 1.05)))
        objs.append(add_sphere(f"CatPupil_{sx}", 0.007, (sx, -0.102, 0.278), pupil, scale=(0.55, 0.5, 1.1)))
        # Triangular ears
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.028, radius2=0.004, depth=0.052, location=(sx * 1.68, -0.032, 0.328), rotation=(0.12, sx * -2.8, math.radians(45)))
        ear = bpy.context.active_object
        ear.name = f"CatEar_{sx}"
        ear.data.materials.append(fur_brown)
        set_smooth(ear)
        objs.append(ear)

    # Collar + gold bell
    objs.append(add_torus("CatCollar", 0.055, 0.009, (0, -0.032, 0.222), collar, rot=(math.radians(16), 0, 0)))
    objs.append(add_sphere("CatBell", 0.014, (0, -0.088, 0.208), trim_mat))

    # Curled fluffy tail wrapped around side of cushion
    for i in range(9):
        t = i / 8.0
        a = -0.3 + t * 2.2
        r = 0.145
        objs.append(add_sphere(f"Tail_{i}", 0.022 - t * 0.004, (math.cos(a) * r, math.sin(a) * r * 0.8 + 0.05, 0.095 + math.sin(t * 2.4) * 0.012), fur_brown if i % 2 == 0 else fur_stripe))

    normalize_and_export(objs, "ng_ferguson_cat.glb")


def build_urinal():
    """Commercial white ceramic wall-hung urinal (0.42 x 0.34 x 0.72m) with chrome flushometer & handle."""
    reset_scene()
    objs = []
    porcelain = make_mat("urinal_porcelain", (0.95, 0.96, 0.94, 1.0), roughness=0.14, metallic=0.02)
    drain_dark = make_mat("urinal_drain", (0.14, 0.16, 0.18, 1.0), roughness=0.45, metallic=0.6)
    chrome = make_mat("urinal_chrome", (0.86, 0.88, 0.91, 1.0), roughness=0.16, metallic=0.95)

    # Rear wall mount flange plate (flush at back y = 0.17)
    objs.append(add_box("BackPlate", (0.36, 0.08, 0.56), (0, 0.13, 0.28), porcelain, bevel=0.028))
    # Outer vertical privacy wings (iconic commercial ceramic side cheeks)
    for sx in (-0.17, 0.17):
        objs.append(add_box(f"SideWing_{sx}", (0.045, 0.22, 0.44), (sx, 0.04, 0.29), porcelain, bevel=0.018))
    # Rounded scooped bottom basin protruding forward toward -Y
    objs.append(add_cyl("BasinLip", 0.18, 0.18, (0, -0.02, 0.11), porcelain, verts=24))
    objs.append(add_box("BasinBridge", (0.36, 0.16, 0.18), (0, 0.06, 0.11), porcelain, bevel=0.025))
    objs.append(add_cyl("BasinInterior", 0.125, 0.05, (0, -0.015, 0.185), make_mat("urinal_inner", (0.88, 0.91, 0.92, 1.0), roughness=0.18), verts=22))
    # Chrome drain strainer grid at bottom of basin
    objs.append(add_cyl("Strainer", 0.045, 0.012, (0, 0.01, 0.205), chrome, verts=16))
    objs.append(add_cyl("StrainerHole", 0.032, 0.015, (0, 0.01, 0.206), drain_dark, verts=16))
    # Top ceramic shoulder
    objs.append(add_box("TopCap", (0.36, 0.14, 0.08), (0, 0.1, 0.54), porcelain, bevel=0.02))

    # Chrome spud flange + vertical flushometer pipe + valve cylinder + supply arm + lever handle
    objs.append(add_cyl("SpudFlange", 0.034, 0.024, (0, 0.09, 0.585), chrome, verts=18))
    objs.append(add_cyl("FlushPipe", 0.016, 0.18, (0, 0.09, 0.67), chrome, verts=16))
    objs.append(add_cyl("ValveBody", 0.036, 0.075, (0, 0.09, 0.72), chrome, verts=18))
    objs.append(add_cyl("SupplyArm", 0.020, 0.11, (0, 0.14, 0.72), chrome, rot=(math.pi / 2, 0, 0), verts=14))
    objs.append(add_cyl("WallEscutcheon", 0.040, 0.016, (0, 0.17, 0.72), chrome, rot=(math.pi / 2, 0, 0), verts=18))
    objs.append(add_cyl("FlushHandle", 0.008, 0.09, (0.06, 0.09, 0.72), chrome, rot=(0, math.pi / 2, 0), verts=10))
    objs.append(add_sphere("HandleTip", 0.013, (0.105, 0.09, 0.72), chrome, segs=12, rings=8))

    normalize_and_export(objs, "ng_urinal.glb")


def build_ukulele():
    """Jess's honey-wood soprano ukulele (0.22 x 0.08 x 0.56m) standing upright on a tiny display cradle."""
    reset_scene()
    objs = []
    honey = make_mat("uke_honey", (0.76, 0.49, 0.24, 1.0), roughness=0.32, metallic=0.04)
    rosewood = make_mat("uke_rosewood", (0.24, 0.14, 0.09, 1.0), roughness=0.44)
    cream = make_mat("uke_cream", (0.94, 0.90, 0.80, 1.0), roughness=0.5)
    dark_hole = make_mat("uke_hole", (0.06, 0.04, 0.03, 1.0), roughness=0.9)
    nylon = make_mat("uke_string", (0.92, 0.92, 0.95, 1.0), roughness=0.32, metallic=0.2)
    chrome = make_mat("uke_chrome", (0.86, 0.86, 0.88, 1.0), roughness=0.2, metallic=0.92)

    # Figure-8 soprano body
    objs.append(add_cyl("UkeLowerBout", 0.096, 0.064, (0, 0, 0.10), honey, rot=(math.pi / 2, 0, 0), verts=26))
    objs.append(add_cyl("UkeUpperBout", 0.072, 0.064, (0, 0, 0.21), honey, rot=(math.pi / 2, 0, 0), verts=24))
    objs.append(add_box("UkeWaist", (0.125, 0.062, 0.08), (0, 0, 0.155), honey, bevel=0.01))
    # Sound hole & cream rosette ring
    objs.append(add_torus("UkeRosette", 0.036, 0.004, (0, -0.033, 0.195), cream, rot=(math.pi / 2, 0, 0), maj_seg=24))
    objs.append(add_cyl("UkeSoundHole", 0.031, 0.008, (0, -0.031, 0.195), dark_hole, rot=(math.pi / 2, 0, 0), verts=20))
    # Bridge + saddle
    objs.append(add_box("UkeBridge", (0.078, 0.014, 0.022), (0, -0.034, 0.085), rosewood, bevel=0.003))
    objs.append(add_box("UkeSaddle", (0.056, 0.018, 0.005), (0, -0.036, 0.092), cream))
    # Neck + rosewood fretboard + brass frets
    objs.append(add_box("UkeNeck", (0.038, 0.024, 0.25), (0, -0.008, 0.365), honey, bevel=0.006))
    objs.append(add_box("UkeFretboard", (0.042, 0.008, 0.24), (0, -0.023, 0.36), rosewood))
    for i in range(10):
        fz = 0.255 + i * 0.021
        objs.append(add_box(f"Fret_{i}", (0.043, 0.004, 0.0025), (0, -0.028, fz), chrome))
    # Headstock + 4 tuning pegs
    objs.append(add_box("UkeHead", (0.056, 0.016, 0.085), (0, -0.004, 0.525), honey, rot=(0.12, 0, 0), bevel=0.004))
    for sx, sz in [(-0.034, 0.51), (-0.034, 0.545), (0.034, 0.51), (0.034, 0.545)]:
        objs.append(add_cyl(f"Peg_{sx}_{sz}", 0.009, 0.024, (sx, -0.004, sz), cream, rot=(0, math.pi / 2, 0), verts=10))
    # 4 delicate nylon strings
    for i in range(4):
        sx = -0.014 + i * 0.0093
        objs.append(add_cyl(f"String_{i}", 0.0014, 0.42, (sx, -0.034, 0.305), nylon, verts=6))

    normalize_and_export(objs, "ng_ukulele.glb")


def build_cookie_box():
    """Open cream bakery box with red-white twine & chunky chocolate-chip cookie ('Gave me cookie, got you cookie!')."""
    reset_scene()
    objs = []
    box_mat = make_mat("cookie_box_cream", (0.95, 0.92, 0.85, 1.0), roughness=0.78)
    twine = make_mat("cookie_twine", (0.78, 0.16, 0.18, 1.0), roughness=0.88)
    dough = make_mat("cookie_dough", (0.74, 0.50, 0.25, 1.0), roughness=0.86)
    chip = make_mat("cookie_chip", (0.16, 0.09, 0.06, 1.0), roughness=0.52)

    # Crisp label texture on top flap interior/front
    lbl = np.full((128, 256, 3), [0.95, 0.92, 0.85], dtype=np.float32)
    lbl[8:14, 8:-8] = [0.78, 0.16, 0.18]
    lbl[-14:-8, 8:-8] = [0.78, 0.16, 0.18]
    draw_text(lbl, "COOKIE!", 52, 46, 5, [0.46, 0.22, 0.12])
    lid_mat = make_image_mat("cookie_lid_label", lbl, roughness=0.8)

    # Lower bakery tray box
    objs.append(add_box("BoxBase", (0.24, 0.24, 0.016), (0, 0, 0.008), box_mat, bevel=0.004))
    objs.append(add_box("WallN", (0.24, 0.014, 0.08), (0, 0.113, 0.045), box_mat))
    objs.append(add_box("WallS", (0.24, 0.014, 0.08), (0, -0.113, 0.045), box_mat))
    objs.append(add_box("WallW", (0.014, 0.24, 0.08), (-0.113, 0, 0.045), box_mat))
    objs.append(add_box("WallE", (0.014, 0.24, 0.08), (0.113, 0, 0.045), box_mat))
    # Hinged lid tilted back open so giant chocolate-chip cookie shines!
    lid = add_box("BoxLid", (0.248, 0.248, 0.014), (0, 0.165, 0.138), lid_mat, rot=(math.radians(-62), 0, 0), bevel=0.004)
    objs.append(lid)
    # Red twine band across front edge
    objs.append(add_box("TwineX", (0.252, 0.010, 0.010), (0, -0.121, 0.048), twine))
    objs.append(add_box("TwineY", (0.010, 0.252, 0.010), (0, 0, 0.086), twine))

    # Giant chunky chocolate chip cookie nestled inside + smaller cookie
    objs.append(add_cyl("BigCookie", 0.084, 0.026, (0.0, -0.01, 0.032), dough, verts=22))
    chip_offsets = [(-0.04, 0.02), (0.02, 0.035), (0.048, -0.012), (-0.01, -0.04), (0.01, 0.0), (-0.045, -0.035), (0.032, 0.048)]
    for i, (cx, cy) in enumerate(chip_offsets):
        objs.append(add_sphere(f"Chip_{i}", 0.012, (cx, cy, 0.046), chip, scale=(1.1, 1.0, 0.55), segs=10, rings=8))
    objs.append(add_cyl("SmallCookie", 0.048, 0.020, (0.055, 0.048, 0.050), dough, rot=(0.35, -0.25, 0.2), verts=18))

    normalize_and_export(objs, "ng_cookie_box.glb")


def build_swuit_rack():
    """Schmidt's heather-grey sweatpant-blazer 'Swuit' (0.54 x 0.34 x 1.62m) on tailor bust & mahogany tripod."""
    reset_scene()
    objs = []
    mahogany = make_mat("swuit_mahogany", (0.28, 0.14, 0.09, 1.0), roughness=0.38)
    brass = make_mat("swuit_brass", (0.85, 0.68, 0.30, 1.0), roughness=0.24, metallic=0.92)
    fleece = make_mat("swuit_fleece", (0.58, 0.60, 0.63, 1.0), roughness=0.94)
    fleece_dark = make_mat("swuit_fleece_dark", (0.44, 0.46, 0.50, 1.0), roughness=0.95)
    shirt_white = make_mat("swuit_shirt", (0.94, 0.94, 0.92, 1.0), roughness=0.78)
    drawstring = make_mat("swuit_string", (0.88, 0.88, 0.86, 1.0), roughness=0.85)

    # Mahogany tripod base + center pole + finial
    for i in range(3):
        a = i * math.tau / 3 + math.radians(30)
        objs.append(add_box(f"TripodLeg_{i}", (0.048, 0.30, 0.042), (math.cos(a) * 0.14, math.sin(a) * 0.14, 0.09), mahogany, rot=(math.radians(28), 0, a - math.pi / 2), bevel=0.008))
    objs.append(add_cyl("TripodHub", 0.048, 0.14, (0, 0, 0.16), mahogany, verts=16))
    objs.append(add_cyl("CenterPole", 0.022, 0.88, (0, 0, 0.56), mahogany, verts=16))
    objs.append(add_cyl("BrassCollar", 0.032, 0.035, (0, 0, 0.96), brass, verts=16))

    # Tailor torso wearing heather-grey "Swuit" blazer-hoodie hybrid
    objs.append(add_box("SwuitTorso", (0.42, 0.22, 0.56), (0, 0, 1.24), fleece, bevel=0.055))
    objs.append(add_cyl("ShoulderL", 0.095, 0.14, (-0.19, 0, 1.44), fleece, rot=(0, math.pi / 2, 0), verts=16))
    objs.append(add_cyl("ShoulderR", 0.095, 0.14, (0.19, 0, 1.44), fleece, rot=(0, math.pi / 2, 0), verts=16))
    # Blazer sleeves hanging casually
    objs.append(add_cyl("SleeveL", 0.068, 0.44, (-0.23, 0, 1.20), fleece, rot=(0, -0.08, 0), verts=16))
    objs.append(add_cyl("SleeveR", 0.068, 0.44, (0.23, 0, 1.20), fleece, rot=(0, 0.08, 0), verts=16))
    objs.append(add_cyl("CuffL", 0.060, 0.055, (-0.245, 0, 0.98), fleece_dark, verts=14))
    objs.append(add_cyl("CuffR", 0.060, 0.055, (0.245, 0, 0.98), fleece_dark, verts=14))
    # White V-neck undershirt peeking through tailored sweatshirt lapels
    objs.append(add_box("ShirtFront", (0.12, 0.04, 0.28), (0, -0.105, 1.38), shirt_white, bevel=0.01))
    objs.append(add_box("LapelL", (0.075, 0.032, 0.30), (-0.075, -0.115, 1.38), fleece_dark, rot=(0, 0.22, 0), bevel=0.008))
    objs.append(add_box("LapelR", (0.075, 0.032, 0.30), (0.075, -0.115, 1.38), fleece_dark, rot=(0, -0.22, 0), bevel=0.008))
    # Blazer buttons + kangaroo sweatpant pocket patch
    for bz in (1.19, 1.11):
        objs.append(add_cyl(f"Button_{bz}", 0.013, 0.012, (0.025, -0.122, bz), brass, rot=(math.pi / 2, 0, 0), verts=12))
    objs.append(add_box("PocketPatch", (0.24, 0.025, 0.13), (0, -0.114, 1.06), fleece_dark, bevel=0.01))
    # Iconic hoodie drawstrings!
    for sx in (-0.04, 0.04):
        objs.append(add_cyl(f"Drawstring_{sx}", 0.005, 0.19, (sx, -0.122, 1.41), drawstring, verts=8))
    # Ribbed waistband hem & matching wood/brass neck finial
    objs.append(add_box("WaistHem", (0.40, 0.21, 0.055), (0, 0, 0.96), fleece_dark, bevel=0.015))
    objs.append(add_cyl("NeckCap", 0.068, 0.06, (0, 0, 1.54), mahogany, verts=18))
    objs.append(add_sphere("NeckFinial", 0.036, (0, 0, 1.595), brass))

    normalize_and_export(objs, "ng_swuit_rack.glb")


def main():
    builders = [
        ("ng_douchebag_jar", build_douchebag_jar),
        ("ng_ferguson_cat", build_ferguson_cat),
        ("ng_urinal", build_urinal),
        ("ng_ukulele", build_ukulele),
        ("ng_cookie_box", build_cookie_box),
        ("ng_swuit_rack", build_swuit_rack),
    ]
    failed = []
    for name, fn in builders:
        try:
            fn()
        except Exception:
            failed.append(name)
            print(f"[FAIL] {name}")
            traceback.print_exc()
    if failed:
        print(f"FAILED: {failed}")
        sys.exit(1)
    print("ALL 6 NEW GIRL PROPS EXPORTED SUCCESSFULLY.")


if __name__ == "__main__":
    main()
