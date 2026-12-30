"""
Headless Blender 5.3.1 procedural asset generator for The Big Bang Theory (Apt 4A & 4B) hero props.
Creates 5 crisp, beveled, smooth-shaded, metric .glb files in public/models/:
  1. tbbt_glass_coffee_table.glb  (~0.96 x 0.96 x 0.44 m)
  2. tbbt_penny_sofa.glb          (~1.88 x 0.88 x 0.72 m)
  3. tbbt_penny_dresser.glb       (~1.12 x 0.52 x 1.38 m)
  4. tbbt_paper_lanterns.glb      (~0.85 x 0.85 x 1.15 m)
  5. tbbt_rubiks_cube.glb         (~0.16 x 0.16 x 0.22 m)

Note: Front faces -Y in Blender (which exports to +Z forward in Three.js Y-up).
Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python blender/generate_tbbt_props.py
"""

import math
import os
import sys
import traceback

import bpy
from mathutils import Vector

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


def make_mat(
    name,
    base_color=(0.8, 0.8, 0.8, 1.0),
    roughness=0.5,
    metallic=0.0,
    alpha=1.0,
    ior=1.45,
    emission=None,
    emission_strength=0.0,
):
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
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.0, segs=2):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = segs
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    set_smooth(obj)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    set_smooth(obj)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_cone(name, r1, r2, depth, loc, mat, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    set_smooth(obj)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_sphere(name, radius, loc, mat, scale=(1, 1, 1), segs=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    set_smooth(obj)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_torus(name, major_r, minor_r, loc, mat, rot=(0, 0, 0), maj_seg=28, min_seg=10):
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
        export_yup=True,
        export_apply=True,
    )
    size = os.path.getsize(out_path)
    print(f"[EXPORTED] {filename} ({size} bytes)")


def build_glass_coffee_table():
    """Apt 4A iconic round beveled glass-top coffee table on dark bronze pedestal."""
    reset_scene()
    bronze = make_mat("DarkBronze", (0.14, 0.11, 0.09, 1.0), roughness=0.34, metallic=0.82)
    brass = make_mat("AntiqueBrass", (0.68, 0.52, 0.25, 1.0), roughness=0.28, metallic=0.9)
    glass = make_mat("TintedGlass", (0.68, 0.80, 0.78, 1.0), roughness=0.06, metallic=0.05, alpha=0.46, ior=1.52)

    objs = []
    # Stepped circular pedestal base
    objs.append(add_cone("BasePlate", 0.30, 0.24, 0.036, (0, 0, 0.018), bronze, verts=32))
    objs.append(add_torus("BaseTrim", 0.285, 0.008, (0, 0, 0.012), brass, maj_seg=32))
    # Central turned column with accent collars
    objs.append(add_cyl("ColumnLower", 0.062, 0.16, (0, 0, 0.11), bronze, verts=24))
    objs.append(add_torus("CollarMid", 0.072, 0.014, (0, 0, 0.19), brass, maj_seg=24))
    objs.append(add_cyl("ColumnUpper", 0.052, 0.20, (0, 0, 0.30), bronze, verts=24))
    objs.append(add_cyl("TopHub", 0.095, 0.028, (0, 0, 0.405), bronze, verts=24))
    # Lower decorative shelf ring + 4 radial support struts
    objs.append(add_torus("ShelfRing", 0.26, 0.010, (0, 0, 0.19), bronze, maj_seg=32))
    objs.append(add_cyl("LowerGlass", 0.255, 0.010, (0, 0, 0.19), glass, verts=32))
    for i in range(4):
        a = (i * math.pi) / 2.0 + math.pi / 4.0
        objs.append(
            add_box(
                f"Arm_{i}",
                (0.36, 0.026, 0.018),
                (math.cos(a) * 0.22, math.sin(a) * 0.22, 0.408),
                bronze,
                rot=(0, 0, a),
                bevel=0.004,
            )
        )
        objs.append(add_cyl(f"Pad_{i}", 0.020, 0.010, (math.cos(a) * 0.38, math.sin(a) * 0.38, 0.419), brass, verts=12))
    # Thick round beveled glass tabletop + subtle dark metal rim
    objs.append(add_cyl("GlassTop", 0.48, 0.018, (0, 0, 0.431), glass, verts=48))
    objs.append(add_torus("GlassEdge", 0.48, 0.008, (0, 0, 0.431), brass, maj_seg=48))

    normalize_and_export(objs, "tbbt_glass_coffee_table.glb")


def build_penny_sofa():
    """Penny's iconic bright turquoise IKEA Klippan boxy loveseat with 3 colorful pillows."""
    reset_scene()
    teal = make_mat("KlippanTurquoise", (0.04, 0.48, 0.46, 1.0), roughness=0.86, metallic=0.0)
    teal_dark = make_mat("KlippanShadow", (0.03, 0.38, 0.37, 1.0), roughness=0.90, metallic=0.0)
    oak = make_mat("LightOakLeg", (0.64, 0.48, 0.30, 1.0), roughness=0.48, metallic=0.0)
    pink = make_mat("PillowPink", (0.85, 0.14, 0.46, 1.0), roughness=0.84)
    lime = make_mat("PillowLime", (0.42, 0.72, 0.14, 1.0), roughness=0.84)
    coral = make_mat("PillowCoral", (0.90, 0.32, 0.12, 1.0), roughness=0.84)

    objs = []
    # Tapered light-wood legs (front facing -Y)
    for lx in (-0.82, 0.82):
        for ly in (-0.32, 0.32):
            objs.append(add_cone(f"Leg_{lx}_{ly}", 0.022, 0.032, 0.11, (lx, ly, 0.055), oak, verts=12))
    # Lower deck frame
    objs.append(add_box("BaseFrame", (1.84, 0.84, 0.22), (0, 0, 0.21), teal_dark, bevel=0.025))
    # Boxy Klippan thick track arms & back
    objs.append(add_box("ArmL", (0.24, 0.86, 0.56), (-0.82, 0, 0.40), teal, bevel=0.04, segs=3))
    objs.append(add_box("ArmR", (0.24, 0.86, 0.56), (0.82, 0, 0.40), teal, bevel=0.04, segs=3))
    objs.append(add_box("BackRest", (1.86, 0.24, 0.59), (0, 0.31, 0.42), teal, bevel=0.045, segs=3))
    # Two boxy seat cushions
    objs.append(add_box("SeatL", (0.71, 0.66, 0.16), (-0.36, -0.09, 0.38), teal, bevel=0.04, segs=3))
    objs.append(add_box("SeatR", (0.71, 0.66, 0.16), (0.36, -0.09, 0.38), teal, bevel=0.04, segs=3))
    # 3 bright throw pillows angled against backrest
    objs.append(add_box("PillowPink", (0.38, 0.11, 0.34), (-0.54, 0.12, 0.58), pink, rot=(-0.28, 0.10, -0.18), bevel=0.045))
    objs.append(add_box("PillowLime", (0.36, 0.10, 0.30), (0.04, 0.14, 0.56), lime, rot=(-0.24, -0.06, 0.12), bevel=0.04))
    objs.append(add_box("PillowCoral", (0.38, 0.11, 0.34), (0.54, 0.12, 0.58), coral, rot=(-0.28, -0.10, 0.18), bevel=0.045))

    normalize_and_export(objs, "tbbt_penny_sofa.glb")


def build_penny_dresser():
    """Penny's curvy turquoise-blue dresser topped with her lime-green lamp & hot-pink drum shade."""
    reset_scene()
    dresser_blue = make_mat("DresserTurquoise", (0.09, 0.45, 0.56, 1.0), roughness=0.40, metallic=0.04)
    dresser_dark = make_mat("DresserTrim", (0.06, 0.33, 0.42, 1.0), roughness=0.46, metallic=0.05)
    brass = make_mat("AntiqueBrass", (0.72, 0.56, 0.24, 1.0), roughness=0.28, metallic=0.9)
    lamp_lime = make_mat("LampLimeCeramic", (0.44, 0.72, 0.14, 1.0), roughness=0.18, metallic=0.02)
    shade_pink = make_mat(
        "ShadeHotPink",
        (0.92, 0.14, 0.52, 1.0),
        roughness=0.82,
        emission=(0.95, 0.22, 0.55, 1.0),
        emission_strength=0.45,
    )
    bulb = make_mat("WarmBulb", (1.0, 0.92, 0.72, 1.0), roughness=0.2, emission=(1.0, 0.86, 0.55, 1.0), emission_strength=1.8)

    objs = []
    # Curved French-provincial legs
    for lx in (-0.49, 0.49):
        for ly in (-0.21, 0.21):
            objs.append(add_cone(f"Leg_{lx}_{ly}", 0.026, 0.044, 0.16, (lx, ly, 0.08), dresser_dark, verts=12))
    # Main curvy chest carcass (front faces -Y)
    objs.append(add_box("Body", (1.06, 0.46, 0.72), (0, 0, 0.50), dresser_blue, bevel=0.028, segs=3))
    objs.append(add_box("TopCap", (1.12, 0.52, 0.048), (0, 0, 0.88), dresser_blue, bevel=0.018, segs=3))
    objs.append(add_box("Apron", (1.04, 0.44, 0.06), (0, -0.01, 0.14), dresser_dark, bevel=0.018))
    # 4 wide beveled drawer fronts + antique brass pulls
    for idx, dz in enumerate((0.26, 0.43, 0.60, 0.76)):
        objs.append(add_box(f"Drawer_{idx}", (0.94, 0.032, 0.135), (0, -0.235, dz), dresser_blue, bevel=0.010))
        for px in (-0.24, 0.24):
            objs.append(add_cyl(f"Plate_{idx}_{px}", 0.022, 0.010, (px, -0.256, dz), brass, rot=(math.pi / 2, 0, 0), verts=12))
            objs.append(add_torus(f"Pull_{idx}_{px}", 0.020, 0.005, (px, -0.265, dz - 0.01), brass, rot=(math.pi / 2, 0, 0), maj_seg=12, min_seg=6))
    # Iconic Lime-Green Ceramic Lamp + Hot-Pink Drum Shade on top!
    lx, ly = 0.04, -0.02
    objs.append(add_cyl("LampBase", 0.088, 0.032, (lx, ly, 0.92), brass, verts=20))
    objs.append(add_sphere("LampUrn", 0.105, (lx, ly, 1.045), lamp_lime, scale=(1.0, 1.0, 1.15)))
    objs.append(add_cyl("LampNeck", 0.026, 0.10, (lx, ly, 1.175), brass, verts=16))
    objs.append(add_cone("PinkShade", 0.19, 0.165, 0.23, (lx, ly, 1.32), shade_pink, verts=28))
    objs.append(add_sphere("Bulb", 0.042, (lx, ly, 1.29), bulb, segs=14, rings=10))

    normalize_and_export(objs, "tbbt_penny_dresser.glb")


def build_paper_lanterns():
    """Trio of staggered ribbed rice-paper Chinese lanterns for Penny's bedroom."""
    reset_scene()
    cord = make_mat("WhiteCord", (0.90, 0.90, 0.88, 1.0), roughness=0.7)
    rib = make_mat("WireRib", (0.76, 0.72, 0.65, 1.0), roughness=0.5, metallic=0.2)
    yellow = make_mat("LanternYellow", (0.98, 0.82, 0.22, 1.0), roughness=0.82, emission=(1.0, 0.82, 0.28, 1.0), emission_strength=0.65)
    orange = make_mat("LanternOrange", (0.96, 0.44, 0.18, 1.0), roughness=0.82, emission=(1.0, 0.48, 0.20, 1.0), emission_strength=0.65)
    blue = make_mat("LanternBlue", (0.58, 0.76, 0.96, 1.0), roughness=0.82, emission=(0.62, 0.80, 1.0, 1.0), emission_strength=0.55)

    specs = [
        ("Yellow", -0.22, -0.05, 0.28, 0.185, yellow),
        ("Orange", 0.18, -0.14, 0.56, 0.195, orange),
        ("Blue", 0.08, 0.24, 0.80, 0.160, blue),
    ]
    objs = []
    top_z = 1.15
    for name, x, y, cz, rad, mat in specs:
        objs.append(add_sphere(f"Globe_{name}", rad, (x, y, cz), mat, scale=(1.0, 1.0, 0.92), segs=24, rings=16))
        # Subtle horizontal wire ribs around paper globe
        for dz_frac in (-0.45, 0.0, 0.45):
            r_ring = rad * math.sqrt(max(0.1, 1.0 - dz_frac * dz_frac)) * 1.008
            objs.append(add_torus(f"Rib_{name}_{dz_frac}", r_ring, 0.004, (x, y, cz + dz_frac * rad * 0.88), rib, maj_seg=24, min_seg=6))
        # Top/bottom collars and white cord reaching ceiling
        objs.append(add_cyl(f"TopCap_{name}", rad * 0.24, 0.014, (x, y, cz + rad * 0.91), rib, verts=16))
        objs.append(add_cyl(f"BotCap_{name}", rad * 0.22, 0.014, (x, y, cz - rad * 0.91), rib, verts=16))
        cord_len = max(0.08, top_z - (cz + rad * 0.91))
        objs.append(add_cyl(f"Cord_{name}", 0.005, cord_len, (x, y, cz + rad * 0.91 + cord_len * 0.5), cord, verts=8))

    normalize_and_export(objs, "tbbt_paper_lanterns.glb")


def build_rubiks_cube():
    """Iconic TBBT Rubik's Cube tissue box with glossy 3x3 colored tiles & emerging tissue."""
    reset_scene()
    black = make_mat("CubeBlack", (0.04, 0.04, 0.05, 1.0), roughness=0.28, metallic=0.1)
    tissue_mat = make_mat("WhiteTissue", (0.97, 0.97, 0.95, 1.0), roughness=0.92)
    colors = [
        make_mat("TileRed", (0.86, 0.12, 0.12, 1.0), roughness=0.22),
        make_mat("TileBlue", (0.10, 0.34, 0.86, 1.0), roughness=0.22),
        make_mat("TileYellow", (0.96, 0.82, 0.10, 1.0), roughness=0.22),
        make_mat("TileGreen", (0.10, 0.64, 0.22, 1.0), roughness=0.22),
        make_mat("TileOrange", (0.94, 0.40, 0.06, 1.0), roughness=0.22),
        make_mat("TileWhite", (0.95, 0.95, 0.94, 1.0), roughness=0.22),
    ]

    s = 0.15
    h = s * 0.5
    tile_s = 0.041
    step = 0.046
    objs = []
    objs.append(add_box("CubeCore", (s, s, s), (0, 0, h), black, bevel=0.008))

    faces = [
        ((0, -h - 0.002, 0), (math.pi / 2, 0, 0), 0),   # -Y front
        ((0, h + 0.002, 0), (math.pi / 2, 0, 0), 2),    # +Y back
        ((h + 0.002, 0, 0), (0, math.pi / 2, 0), 1),    # +X right
        ((-h - 0.002, 0, 0), (0, math.pi / 2, 0), 3),   # -X left
        ((0, 0, s + 0.002), (0, 0, 0), 4),              # +Z top
    ]
    for f_idx, (base, rot, offset) in enumerate(faces):
        for r in (-1, 0, 1):
            for c in (-1, 0, 1):
                if f_idx == 4 and r == 0 and c == 0:
                    continue  # Top center slot left open for tissue
                mat = colors[abs(r * 3 + c * 2 + offset + 6) % len(colors)]
                if f_idx in (0, 1):
                    loc = (c * step, base[1], h + r * step)
                    sz = (tile_s, 0.005, tile_s)
                elif f_idx in (2, 3):
                    loc = (base[0], c * step, h + r * step)
                    sz = (0.005, tile_s, tile_s)
                else:
                    loc = (c * step, r * step, base[2])
                    sz = (tile_s, tile_s, 0.005)
                objs.append(add_box(f"T_{f_idx}_{r}_{c}", sz, loc, mat, bevel=0.002, segs=1))

    # Sculpted fluffy tissue flare rising out of top center slot
    objs.append(add_cone("TissueBase", 0.018, 0.052, 0.068, (0, 0, s + 0.036), tissue_mat, rot=(0.14, 0.12, 0.0), verts=10))
    objs.append(add_cone("TissueTip", 0.044, 0.014, 0.032, (0.008, 0.006, s + 0.068), tissue_mat, rot=(-0.22, 0.18, 0.3), verts=9))

    normalize_and_export(objs, "tbbt_rubiks_cube.glb")


def main():
    builders = [
        ("tbbt_glass_coffee_table", build_glass_coffee_table),
        ("tbbt_penny_sofa", build_penny_sofa),
        ("tbbt_penny_dresser", build_penny_dresser),
        ("tbbt_paper_lanterns", build_paper_lanterns),
        ("tbbt_rubiks_cube", build_rubiks_cube),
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
    print("ALL 5 TBBT PROPS EXPORTED SUCCESSFULLY.")


if __name__ == "__main__":
    main()
