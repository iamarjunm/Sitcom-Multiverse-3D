"""
Headless Blender 5.3.1 procedural asset generator for Stage 99 Floor 2 Sitcom Memorabilia Museum.
Creates 6 crisp, beveled, smooth-shaded, metric .glb files in public/models/:
  1. museum_vitrine.glb              (~0.76 x 0.76 x 1.78 m, velvet display deck top at y = 0.96 m)
  2. museum_jello_stapler.glb        (~0.32 x 0.32 x 0.16 m)
  3. museum_central_perk_couch.glb   (~0.58 x 0.32 x 0.34 m)
  4. museum_heist_crown.glb          (~0.28 x 0.28 x 0.26 m)
  5. museum_yellow_umbrella.glb      (~0.48 x 0.48 x 0.62 m)
  6. museum_golden_pineapple.glb     (~0.24 x 0.24 x 0.42 m)

Note: Front faces -Y in Blender (which exports to +Z forward in Three.js Y-up).
Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python blender/generate_museum_props.py
"""

import math
import os
import sys
import traceback

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
OUT_DIR = os.path.join(PROJECT_DIR, "public", "models")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def set_smooth(obj, smooth=True):
    if obj.type != "MESH" or obj.data is None:
        return
    mesh = obj.data
    if len(mesh.polygons) > 0:
        mesh.polygons.foreach_set("use_smooth", [smooth] * len(mesh.polygons))
    mesh.update()


def add_uv_box_projection(obj, scale=2.0):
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
    coat_weight=0.0,
    coat_roughness=0.1,
    sheen_weight=0.0,
):
    mat = bpy.data.materials.new(name=name)
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior
    if "Coat Weight" in bsdf.inputs and coat_weight > 0.0:
        bsdf.inputs["Coat Weight"].default_value = coat_weight
        if "Coat Roughness" in bsdf.inputs:
            bsdf.inputs["Coat Roughness"].default_value = coat_roughness
    if "Sheen Weight" in bsdf.inputs and sheen_weight > 0.0:
        bsdf.inputs["Sheen Weight"].default_value = sheen_weight
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
        if hasattr(mat, "surface_render_method"):
            try:
                mat.surface_render_method = "BLENDED"
            except Exception:
                pass
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def link_mesh_obj(name, bm, mat, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, uv_scale=2.0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    set_smooth(obj, smooth=smooth)
    add_uv_box_projection(obj, scale=uv_scale)
    return obj


def add_box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.0, segs=2, smooth=True):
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
    set_smooth(obj, smooth=smooth)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), verts=24, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    set_smooth(obj, smooth=smooth)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_cone(name, r1, r2, depth, loc, mat, rot=(0, 0, 0), verts=24, smooth=True):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    set_smooth(obj, smooth=smooth)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_sphere(name, radius, loc, mat, scale=(1, 1, 1), rot=(0, 0, 0), segs=24, rings=16, smooth=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    set_smooth(obj, smooth=smooth)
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
    set_smooth(obj, smooth=True)
    add_uv_box_projection(obj, scale=2.0)
    return obj


def add_gem(name, radius, loc, mat, scale=(1.0, 1.0, 0.7), rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=radius)
    for v in bm.verts:
        v.co.x *= scale[0]
        v.co.y *= scale[1]
        v.co.z *= scale[2]
    return link_mesh_obj(name, bm, mat, loc=loc, rot=rot, smooth=False, uv_scale=4.0)


def normalize_and_export(objs, filename):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    bpy.context.view_layer.update()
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

    dims = maxs - mins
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
    print(f"[EXPORTED] {filename} ({size} bytes) | dims={dims.x:.3f}x{dims.y:.3f}x{dims.z:.3f} m")


def build_museum_vitrine():
    """Museum glass display vitrine: dark walnut plinth, brass corner columns, velvet deck strictly at z=0.96 m."""
    reset_scene()
    walnut = make_mat("DarkWalnut", (0.14, 0.085, 0.05, 1.0), roughness=0.34, metallic=0.04, coat_weight=0.35, coat_roughness=0.22)
    walnut_dark = make_mat("WalnutRecess", (0.09, 0.055, 0.032, 1.0), roughness=0.40, metallic=0.04)
    brass = make_mat("BrushedBrass", (0.80, 0.62, 0.28, 1.0), roughness=0.24, metallic=0.94)
    velvet = make_mat("MuseumVelvet", (0.12, 0.06, 0.08, 1.0), roughness=0.92, sheen_weight=0.85)
    glass = make_mat("CrystalGlass", (0.84, 0.94, 0.98, 1.0), roughness=0.04, metallic=0.06, alpha=0.17, ior=1.52)
    led = make_mat("VitrineLED", (1.0, 0.93, 0.78, 1.0), roughness=0.15, emission=(1.0, 0.91, 0.70, 1.0), emission_strength=2.6)

    objs = []
    # Stepped dark walnut plinth base (total base footprint 0.76 x 0.76 m)
    objs.append(add_box("BaseFoot", (0.76, 0.76, 0.055), (0, 0, 0.0275), walnut_dark, bevel=0.008, segs=2))
    objs.append(add_box("BaseKickBrass", (0.72, 0.72, 0.022), (0, 0, 0.066), brass, bevel=0.004, segs=2))
    objs.append(add_box("BaseTier", (0.70, 0.70, 0.045), (0, 0, 0.099), walnut, bevel=0.007, segs=2))

    # Main cabinet plinth column
    objs.append(add_box("PlinthBody", (0.64, 0.64, 0.72), (0, 0, 0.48), walnut, bevel=0.010, segs=2))

    # Inset decorative wainscot panel & brass inlay border on all 4 faces
    for idx in range(4):
        ang = idx * (math.pi * 0.5)
        rot = (0, 0, ang)
        nx, ny = math.sin(ang), -math.cos(ang)
        objs.append(add_box(f"PanelBorder_{idx}", (0.48, 0.016, 0.54), (nx * 0.320, ny * 0.320, 0.48), brass, rot=rot, bevel=0.003, segs=1))
        objs.append(add_box(f"PanelInset_{idx}", (0.44, 0.018, 0.50), (nx * 0.323, ny * 0.323, 0.48), walnut_dark, rot=rot, bevel=0.005, segs=2))

    # Small brass front plaque bezel (-Y front)
    objs.append(add_box("FrontPlaqueFrame", (0.20, 0.012, 0.068), (0, -0.327, 0.80), brass, bevel=0.003, segs=1))
    objs.append(add_box("FrontPlaqueFace", (0.175, 0.010, 0.048), (0, -0.331, 0.80), walnut_dark, bevel=0.002, segs=1))

    # Stepped upper crown cornice & brass rail collar
    objs.append(add_box("UpperNeck", (0.69, 0.69, 0.036), (0, 0, 0.858), walnut_dark, bevel=0.006, segs=2))
    objs.append(add_box("UpperCrown", (0.75, 0.75, 0.056), (0, 0, 0.904), walnut, bevel=0.009, segs=3))
    objs.append(add_box("DeckBrassRim", (0.73, 0.73, 0.018), (0, 0, 0.941), brass, bevel=0.004, segs=2))

    # Beveled velvet display deck — TOP SURFACE STRICTLY AT z = 0.960 m!
    objs.append(add_box("VelvetDeck", (0.65, 0.65, 0.030), (0, 0, 0.945), velvet, bevel=0.008, segs=3))

    # 4 chamfered brushed-brass corner columns rising from deck to canopy
    col_off = 0.338
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * col_off, sy * col_off
            objs.append(add_box(f"Col_{sx}_{sy}", (0.028, 0.028, 0.79), (x, y, 1.335), brass, bevel=0.006, segs=2))
            objs.append(add_cyl(f"ColFoot_{sx}_{sy}", 0.024, 0.018, (x, y, 0.953), brass, verts=16))
            objs.append(add_cyl(f"ColCap_{sx}_{sy}", 0.024, 0.018, (x, y, 1.721), brass, verts=16))

    # Crystal glass display hood panes (inset neatly inside columns)
    glass_h = 0.76
    glass_cz = 0.96 + glass_h * 0.5
    glass_w = 0.65
    glass_t = 0.008
    objs.append(add_box("GlassFront", (glass_w, glass_t, glass_h), (0, -0.338, glass_cz), glass, bevel=0.001, segs=1))
    objs.append(add_box("GlassBack", (glass_w, glass_t, glass_h), (0, 0.338, glass_cz), glass, bevel=0.001, segs=1))
    objs.append(add_box("GlassLeft", (glass_t, glass_w, glass_h), (-0.338, 0, glass_cz), glass, bevel=0.001, segs=1))
    objs.append(add_box("GlassRight", (glass_t, glass_w, glass_h), (0.338, 0, glass_cz), glass, bevel=0.001, segs=1))
    objs.append(add_box("GlassTop", (0.65, 0.65, 0.008), (0, 0, 1.724), glass, bevel=0.001, segs=1))

    # Stepped brass + dark walnut upper canopy cap (top at z = 1.78 m)
    objs.append(add_box("CapBrassRim", (0.73, 0.73, 0.018), (0, 0, 1.737), brass, bevel=0.004, segs=2))
    objs.append(add_box("CapWalnut", (0.75, 0.75, 0.034), (0, 0, 1.763), walnut, bevel=0.007, segs=2))

    # 4 recessed miniature warm museum downlight bezels underneath the canopy
    for sx in (-1, 1):
        for sy in (-1, 1):
            lx, ly = sx * 0.22, sy * 0.22
            objs.append(add_cyl(f"SpotBezel_{sx}_{sy}", 0.024, 0.014, (lx, ly, 1.726), brass, verts=16))
            objs.append(add_cyl(f"SpotLens_{sx}_{sy}", 0.016, 0.008, (lx, ly, 1.720), led, verts=16))

    normalize_and_export(objs, "museum_vitrine.glb")


def build_jello_stapler():
    """The Office: White porcelain plate + translucent scalloped amber Jell-O dome encasing a red Swingline stapler."""
    reset_scene()
    porcelain = make_mat("WhitePorcelain", (0.96, 0.95, 0.92, 1.0), roughness=0.14, coat_weight=0.8, coat_roughness=0.06)
    gold_trim = make_mat("PlateGoldRim", (0.84, 0.66, 0.30, 1.0), roughness=0.22, metallic=0.92)
    jello = make_mat(
        "AmberJello",
        (0.98, 0.60, 0.06, 1.0),
        roughness=0.07,
        metallic=0.0,
        alpha=0.42,
        ior=1.36,
        emission=(0.98, 0.56, 0.05, 1.0),
        emission_strength=0.18,
        coat_weight=0.9,
        coat_roughness=0.04,
    )
    red_enamel = make_mat("SwinglineRed", (0.78, 0.06, 0.07, 1.0), roughness=0.16, metallic=0.18, coat_weight=0.85, coat_roughness=0.08)
    chrome = make_mat("StaplerChrome", (0.84, 0.86, 0.90, 1.0), roughness=0.16, metallic=0.96)
    rubber = make_mat("DarkRubber", (0.06, 0.06, 0.07, 1.0), roughness=0.82)

    objs = []
    # Sculpted porcelain plate profile (lathed bmesh, diameter 0.32 m)
    profile = [
        (0.0, 0.005),
        (0.095, 0.005),
        (0.102, 0.0),
        (0.112, 0.0),
        (0.118, 0.009),
        (0.156, 0.022),
        (0.160, 0.026),
        (0.154, 0.029),
        (0.110, 0.016),
        (0.0, 0.016),
    ]
    bm = bmesh.new()
    segs = 44
    rings = []
    for r, z in profile:
        if r == 0.0:
            v = bm.verts.new((0.0, 0.0, z))
            rings.append([v])
        else:
            ring = [bm.verts.new((math.cos(2 * math.pi * i / segs) * r, math.sin(2 * math.pi * i / segs) * r, z)) for i in range(segs)]
            rings.append(ring)
    for k in range(len(rings) - 1):
        a, b = rings[k], rings[k + 1]
        if len(a) == 1:
            for i in range(segs):
                bm.faces.new((a[0], b[(i + 1) % segs], b[i]))
        elif len(b) == 1:
            for i in range(segs):
                bm.faces.new((a[i], a[(i + 1) % segs], b[0]))
        else:
            for i in range(segs):
                ni = (i + 1) % segs
                bm.faces.new((a[i], a[ni], b[ni], b[i]))
    objs.append(link_mesh_obj("PorcelainPlate", bm, porcelain, uv_scale=3.0))
    objs.append(add_torus("PlateGoldRing", 0.154, 0.0022, (0, 0, 0.0285), gold_trim, maj_seg=44, min_seg=8))

    # Sculpted iconic Red Swingline Stapler inside Jell-O (rotated slightly for museum angle)
    stapler_parts = []
    stapler_parts.append(add_box("StaplerRubberBase", (0.168, 0.044, 0.010), (0, 0, 0.024), rubber, bevel=0.003, segs=2))
    stapler_parts.append(add_box("StaplerBaseMetal", (0.164, 0.040, 0.012), (0, 0, 0.032), red_enamel, bevel=0.003, segs=2))
    stapler_parts.append(add_box("StaplerAnvil", (0.044, 0.026, 0.006), (-0.056, 0, 0.039), chrome, bevel=0.001, segs=1))
    stapler_parts.append(add_box("StaplerHinge", (0.038, 0.034, 0.038), (0.060, 0, 0.054), red_enamel, bevel=0.005, segs=2))
    stapler_parts.append(add_cyl("StaplerPivotPin", 0.006, 0.040, (0.064, 0, 0.062), chrome, rot=(math.pi / 2, 0, 0), verts=14))
    # Chrome staple channel rail slightly angled up
    stapler_parts.append(add_box("StaplerRail", (0.146, 0.028, 0.016), (-0.004, 0, 0.052), chrome, rot=(0, -0.11, 0), bevel=0.002, segs=2))
    # Iconic contoured red Swingline top arm
    stapler_parts.append(add_box("StaplerTopArm", (0.164, 0.036, 0.026), (-0.008, 0, 0.072), red_enamel, rot=(0, -0.13, 0), bevel=0.009, segs=3))
    stapler_parts.append(add_box("StaplerTipPad", (0.056, 0.038, 0.014), (-0.062, 0, 0.088), red_enamel, rot=(0, -0.05, 0), bevel=0.005, segs=3))
    stapler_parts.append(add_box("StaplerBadgePlate", (0.028, 0.010, 0.004), (-0.066, 0, 0.095), chrome, bevel=0.001, segs=1))

    rot_m = Matrix.Rotation(0.32, 4, "Z")
    for p in stapler_parts:
        p.matrix_world = rot_m @ p.matrix_world
        objs.append(p)

    # Translucent scalloped Amber Jell-O dome encasing the stapler
    bm_j = bmesh.new()
    j_rings = 16
    j_segs = 48
    flutes = 12
    ring_verts = []
    for ri in range(j_rings):
        t = ri / (j_rings - 1)  # 0 at bottom, 1 near top
        angle_v = t * math.pi * 0.49
        base_r = 0.122 * math.cos(angle_v) + 0.004 * (1.0 - t)
        z = 0.016 + 0.136 * math.sin(angle_v)
        # Stronger scalloped gelatin ribs around sides, fading toward smooth glossy apex
        flute_amp = 0.010 * (1.0 - t * t)
        row = []
        for si in range(j_segs):
            a = 2.0 * math.pi * si / j_segs
            r = base_r + flute_amp * math.cos(a * flutes)
            row.append(bm_j.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        ring_verts.append(row)
    top_center = bm_j.verts.new((0.0, 0.0, 0.156))
    bot_center = bm_j.verts.new((0.0, 0.0, 0.016))
    for ri in range(j_rings - 1):
        r0, r1 = ring_verts[ri], ring_verts[ri + 1]
        for si in range(j_segs):
            ns = (si + 1) % j_segs
            bm_j.faces.new((r0[si], r0[ns], r1[ns], r1[si]))
    for si in range(j_segs):
        ns = (si + 1) % j_segs
        bm_j.faces.new((ring_verts[-1][si], ring_verts[-1][ns], top_center))
        bm_j.faces.new((ring_verts[0][ns], ring_verts[0][si], bot_center))
    objs.append(link_mesh_obj("AmberJelloDome", bm_j, jello, uv_scale=3.0))
    # Subtle glistening gelatin puddle lip at base of mold
    objs.append(add_torus("JelloPuddleRim", 0.126, 0.004, (0, 0, 0.018), jello, maj_seg=36, min_seg=8))

    normalize_and_export(objs, "museum_jello_stapler.glb")


def build_central_perk_couch():
    """Friends: Sculpted tufted velvet burnt-orange Central Perk miniature sofa diorama on dark mahogany base."""
    reset_scene()
    mahogany = make_mat("DarkMahogany", (0.16, 0.065, 0.038, 1.0), roughness=0.30, coat_weight=0.45, coat_roughness=0.18)
    brass = make_mat("DioramaBrass", (0.80, 0.62, 0.28, 1.0), roughness=0.25, metallic=0.92)
    velvet = make_mat("CentralPerkOrange", (0.74, 0.28, 0.06, 1.0), roughness=0.88, sheen_weight=0.92)
    velvet_deep = make_mat("CentralPerkDeep", (0.52, 0.18, 0.035, 1.0), roughness=0.92, sheen_weight=0.85)
    trim_gold = make_mat("FringeGold", (0.82, 0.62, 0.22, 1.0), roughness=0.72)
    pillow_teal = make_mat("PillowTeal", (0.08, 0.44, 0.46, 1.0), roughness=0.86, sheen_weight=0.75)
    pillow_mustard = make_mat("PillowMustard", (0.84, 0.64, 0.14, 1.0), roughness=0.86, sheen_weight=0.75)

    objs = []
    # Stepped mahogany display plinth base (~0.56 x 0.30 m)
    objs.append(add_box("BasePlinth", (0.56, 0.30, 0.028), (0, 0, 0.014), mahogany, bevel=0.006, segs=2))
    objs.append(add_box("BaseBrassFillet", (0.54, 0.28, 0.006), (0, 0, 0.030), brass, bevel=0.002, segs=1))
    # Front nameplate plaque (-Y)
    objs.append(add_box("Plaque", (0.14, 0.008, 0.018), (0, -0.151, 0.014), brass, bevel=0.002, segs=1))

    # 4 turned mahogany bun feet
    for sx in (-0.20, 0.20):
        for sy in (-0.08, 0.08):
            objs.append(add_cone(f"Foot_{sx}_{sy}", 0.014, 0.018, 0.034, (sx, sy, 0.049), mahogany, verts=16))

    # Lower velvet skirt deck + fringed gold bottom welt
    objs.append(add_box("LowerSkirt", (0.46, 0.22, 0.056), (0, 0, 0.088), velvet_deep, bevel=0.010, segs=2))
    objs.append(add_box("FringeTrim", (0.466, 0.226, 0.008), (0, 0, 0.064), trim_gold, bevel=0.002, segs=1))

    # 3 plush beveled seat cushions
    for i, cx in enumerate((-0.125, 0.0, 0.125)):
        objs.append(add_box(f"SeatCushion_{i}", (0.126, 0.176, 0.058), (cx, -0.024, 0.132), velvet, bevel=0.018, segs=3))

    # Rolled Victorian scrolled armrests (front faces -Y)
    for sx in (-1, 1):
        ax = sx * 0.225
        objs.append(add_box(f"ArmBase_{sx}", (0.062, 0.22, 0.118), (ax, 0.0, 0.152), velvet, rot=(0, sx * 0.14, 0), bevel=0.016, segs=3))
        objs.append(add_cyl(f"ArmRoll_{sx}", 0.036, 0.226, (ax + sx * 0.018, 0.0, 0.214), velvet, rot=(math.pi / 2, 0, 0), verts=20))
        # Carved mahogany scroll cap rosette on front face
        objs.append(add_cyl(f"ArmWoodCap_{sx}", 0.026, 0.012, (ax + sx * 0.018, -0.116, 0.214), mahogany, rot=(math.pi / 2, 0, 0), verts=18))
        objs.append(add_torus(f"ArmPiping_{sx}", 0.034, 0.0035, (ax + sx * 0.018, -0.112, 0.214), trim_gold, rot=(math.pi / 2, 0, 0), maj_seg=20, min_seg=6))

    # High arched camelback tufted backrest
    objs.append(add_box("BackMain", (0.43, 0.072, 0.185), (0, 0.076, 0.215), velvet, bevel=0.024, segs=3))
    objs.append(add_sphere("BackArchCenter", 0.145, (0, 0.076, 0.242), velvet, scale=(1.02, 0.28, 0.56), segs=24, rings=14))
    # Carved mahogany crest arch rail peaking gracefully at center
    for i in range(13):
        t = (i / 12.0) * 2.0 - 1.0  # -1..1
        rx = t * 0.215
        rz = 0.288 + (1.0 - t * t) * 0.034
        tilt = math.atan2(-2.0 * t * 0.034, 0.215)
        objs.append(add_box(f"Crest_{i}", (0.044, 0.026, 0.018), (rx, 0.095, rz), mahogany, rot=(0, -tilt, 0), bevel=0.005, segs=2))

    # Real button-tufting grid on backrest front
    tuft_rows = [
        (0.242, [-0.14, -0.07, 0.0, 0.07, 0.14]),
        (0.194, [-0.105, -0.035, 0.035, 0.105]),
    ]
    for ri, (tz, xs) in enumerate(tuft_rows):
        for ci, tx in enumerate(xs):
            objs.append(add_sphere(f"TuftDimple_{ri}_{ci}", 0.011, (tx, 0.041, tz), velvet_deep, scale=(1.0, 0.45, 1.0), segs=10, rings=8))
            objs.append(add_sphere(f"TuftBtn_{ri}_{ci}", 0.0055, (tx, 0.039, tz), trim_gold, scale=(1.0, 0.5, 1.0), segs=10, rings=6))

    # 2 cozy angled throw pillows
    objs.append(add_box("PillowTeal", (0.088, 0.032, 0.088), (-0.155, 0.002, 0.195), pillow_teal, rot=(-0.28, 0.35, -0.22), bevel=0.013, segs=3))
    objs.append(add_box("PillowMustard", (0.084, 0.030, 0.082), (0.158, 0.004, 0.192), pillow_mustard, rot=(-0.26, -0.32, 0.24), bevel=0.012, segs=3))

    normalize_and_export(objs, "museum_central_perk_couch.glb")


def build_heist_crown():
    """Brooklyn 99: Jeweled golden Halloween Heist Crown + tilted gold NYPD 99th Precinct badge on crimson velvet cushion."""
    reset_scene()
    crimson = make_mat("CrimsonVelvet", (0.48, 0.035, 0.065, 1.0), roughness=0.90, sheen_weight=0.95)
    gold = make_mat("HeistGold", (0.94, 0.72, 0.22, 1.0), roughness=0.18, metallic=0.96)
    gold_cord = make_mat("GoldCord", (0.86, 0.66, 0.24, 1.0), roughness=0.52, metallic=0.65)
    navy = make_mat("NYPDNavy", (0.05, 0.12, 0.30, 1.0), roughness=0.22, coat_weight=0.75)
    ruby = make_mat("Ruby", (0.88, 0.05, 0.16, 1.0), roughness=0.06, metallic=0.05, emission=(0.85, 0.06, 0.14, 1.0), emission_strength=0.35)
    sapphire = make_mat("Sapphire", (0.08, 0.34, 0.94, 1.0), roughness=0.06, metallic=0.05, emission=(0.12, 0.42, 0.96, 1.0), emission_strength=0.35)
    emerald = make_mat("Emerald", (0.06, 0.72, 0.28, 1.0), roughness=0.06, metallic=0.05, emission=(0.08, 0.76, 0.30, 1.0), emission_strength=0.32)
    diamond = make_mat("Diamond", (0.92, 0.96, 1.0, 1.0), roughness=0.03, metallic=0.12, emission=(0.86, 0.94, 1.0, 1.0), emission_strength=0.45)

    objs = []
    # Pillowed crimson velvet display cushion (~0.26 x 0.26 x 0.088 m)
    bm_c = bmesh.new()
    bmesh.ops.create_cube(bm_c, size=1.0)
    bmesh.ops.subdivide_edges(bm_c, edges=bm_c.edges, cuts=6, use_grid_fill=True)
    for v in bm_c.verts:
        nx, ny, nz = v.co.x * 2.0, v.co.y * 2.0, v.co.z * 2.0  # -1..1
        puff = max(0.0, 1.0 - 0.34 * (nx * nx + ny * ny))
        # Taper softly toward seam equator
        pinch = 0.88 + 0.12 * abs(nz)
        v.co.x = nx * 0.122 * pinch
        v.co.y = ny * 0.122 * pinch
        v.co.z = 0.044 + nz * (0.022 + 0.028 * puff)
    objs.append(link_mesh_obj("VelvetCushion", bm_c, crimson, uv_scale=3.0))

    # Golden braided equator piping + 4 golden corner tassels
    for s in range(4):
        ang = s * math.pi * 0.5
        rot = (0, 0, ang)
        objs.append(add_cyl(f"Piping_{s}", 0.0055, 0.214, (math.sin(ang) * 0.106, -math.cos(ang) * 0.106, 0.044), gold_cord, rot=(0, math.pi / 2, ang), verts=10))
    for sx in (-1, 1):
        for sy in (-1, 1):
            objs.append(add_sphere(f"TasselKnot_{sx}_{sy}", 0.010, (sx * 0.118, sy * 0.118, 0.044), gold_cord, segs=12, rings=8))
            objs.append(add_cone(f"TasselSkirt_{sx}_{sy}", 0.013, 0.005, 0.028, (sx * 0.128, sy * 0.128, 0.028), gold_cord, rot=(sy * -0.45, sx * 0.45, 0), verts=12))

    # Jeweled Golden Halloween Heist Crown tilted slightly back (+Y) to showcase inner velvet cap
    crown_objs = []
    # Main circlet band + lower/upper bead rims
    crown_objs.append(add_cyl("CrownBand", 0.072, 0.044, (0, 0, 0.022), gold, verts=32))
    # Hollow upper lip effect using crimson inner dome cap
    crown_objs.append(add_sphere("CrownInnerCap", 0.066, (0, 0, 0.042), crimson, scale=(1.0, 1.0, 0.85), segs=24, rings=14))
    crown_objs.append(add_torus("CrownBotRim", 0.073, 0.0055, (0, 0, 0.006), gold, maj_seg=32, min_seg=10))
    crown_objs.append(add_torus("CrownTopRim", 0.074, 0.005, (0, 0, 0.043), gold, maj_seg=32, min_seg=10))

    # 8 flaring gothic crown points topped with gold pearl orbs + alternating crown gems
    gem_mats = [ruby, sapphire, emerald, diamond]
    for i in range(8):
        a = (i / 8.0) * math.pi * 2.0
        px, py = math.cos(a) * 0.074, math.sin(a) * 0.074
        # Point spikes alternate taller/shorter for royal silhouette
        h_spike = 0.095 if i % 2 == 0 else 0.068
        r_tip = 0.085 if i % 2 == 0 else 0.081
        tx, ty = math.cos(a) * r_tip, math.sin(a) * r_tip
        crown_objs.append(add_cone(f"Spike_{i}", 0.021, 0.004, h_spike, (px, py, 0.042 + h_spike * 0.45), gold, rot=(-math.sin(a) * 0.16, math.cos(a) * 0.16, 0), verts=8))
        crown_objs.append(add_sphere(f"Pearl_{i}", 0.0085 if i % 2 == 0 else 0.0065, (tx, ty, 0.042 + h_spike * 0.92), gold, segs=12, rings=8))
        # Jewel set inside miniature bezel on band
        gx, gy = math.cos(a) * 0.075, math.sin(a) * 0.075
        crown_objs.append(add_cyl(f"Bezel_{i}", 0.011, 0.008, (gx, gy, 0.024), gold, rot=(math.pi / 2, 0, a + math.pi / 2), verts=10))
        crown_objs.append(add_gem(f"Gem_{i}", 0.009, (math.cos(a) * 0.079, math.sin(a) * 0.079, 0.024), gem_mats[i % 4], scale=(0.9, 1.0, 0.72), rot=(math.pi / 2, 0, a + math.pi / 2)))
    # Top cross orb finial
    crown_objs.append(add_sphere("CrownTopOrb", 0.012, (0, 0, 0.104), gold, segs=14, rings=10))
    crown_objs.append(add_box("CrownCrossV", (0.006, 0.006, 0.028), (0, 0, 0.124), gold, bevel=0.001, segs=1))
    crown_objs.append(add_box("CrownCrossH", (0.020, 0.006, 0.006), (0, 0, 0.126), gold, bevel=0.001, segs=1))

    crown_m = Matrix.Translation((0.0, 0.018, 0.082)) @ Matrix.Rotation(-0.08, 4, "X")
    for co in crown_objs:
        co.matrix_world = crown_m @ co.matrix_world
        objs.append(co)

    # Tilted Gold NYPD 99th Precinct Detective Badge propped in front (-Y)
    badge_pts = [
        (0.0, 0.040),
        (0.024, 0.032),
        (0.032, 0.010),
        (0.028, -0.018),
        (0.014, -0.034),
        (0.0, -0.042),
        (-0.014, -0.034),
        (-0.028, -0.018),
        (-0.032, 0.010),
        (-0.024, 0.032),
    ]
    bm_b = bmesh.new()
    front = [bm_b.verts.new((px, -0.005, pz)) for px, pz in badge_pts]
    back = [bm_b.verts.new((px, 0.005, pz)) for px, pz in badge_pts]
    bm_b.faces.new(front)
    bm_b.faces.new(list(reversed(back)))
    n = len(badge_pts)
    for i in range(n):
        ni = (i + 1) % n
        bm_b.faces.new((front[i], back[i], back[ni], front[ni]))
    badge_obj = link_mesh_obj("NYPDBadgeBody", bm_b, gold, smooth=False, uv_scale=4.0)
    b_objs = [
        badge_obj,
        add_box("BadgeBannerTop", (0.044, 0.004, 0.011), (0, -0.006, 0.019), navy, bevel=0.001, segs=1),
        add_box("BadgeBannerBot", (0.036, 0.004, 0.010), (0, -0.006, -0.020), navy, bevel=0.001, segs=1),
        add_cyl("BadgeSeal", 0.013, 0.004, (0, -0.0065, 0.0), gold, rot=(math.pi / 2, 0, 0), verts=16),
        add_cyl("BadgeSealInner", 0.009, 0.0045, (0, -0.007, 0.0), navy, rot=(math.pi / 2, 0, 0), verts=16),
    ]
    badge_m = Matrix.Translation((-0.026, -0.088, 0.098)) @ Matrix.Rotation(0.42, 4, "X") @ Matrix.Rotation(-0.18, 4, "Z")
    for bo in b_objs:
        bo.matrix_world = badge_m @ bo.matrix_world
        objs.append(bo)

    normalize_and_export(objs, "museum_heist_crown.glb")


def build_yellow_umbrella():
    """HIMYM: Iconic yellow umbrella angled gracefully in ornate brass stand + miniature golden slap-bet trophy."""
    reset_scene()
    brass = make_mat("AntiqueBrass", (0.78, 0.59, 0.25, 1.0), roughness=0.26, metallic=0.93)
    brass_dark = make_mat("BrassDark", (0.48, 0.35, 0.14, 1.0), roughness=0.34, metallic=0.88)
    wood = make_mat("HandleWalnut", (0.24, 0.12, 0.055, 1.0), roughness=0.32, coat_weight=0.45)
    yellow = make_mat(
        "IconicYellowCanopy",
        (0.98, 0.80, 0.06, 1.0),
        roughness=0.42,
        metallic=0.0,
        emission=(0.96, 0.76, 0.04, 1.0),
        emission_strength=0.14,
        sheen_weight=0.4,
    )
    rib_metal = make_mat("UmbrellaRib", (0.20, 0.18, 0.16, 1.0), roughness=0.36, metallic=0.82)
    marble = make_mat("TrophyMarble", (0.12, 0.13, 0.15, 1.0), roughness=0.22, coat_weight=0.6)
    gold = make_mat("SlapTrophyGold", (0.95, 0.74, 0.20, 1.0), roughness=0.18, metallic=0.96)

    objs = []
    # Ornate round antique brass umbrella stand at (-0.03, 0.01)
    sx, sy = -0.035, 0.01
    objs.append(add_cone("StandFoot", 0.118, 0.095, 0.026, (sx, sy, 0.013), brass_dark, verts=28))
    objs.append(add_cyl("StandDrum", 0.088, 0.21, (sx, sy, 0.131), brass, verts=28))
    objs.append(add_torus("StandRimTop", 0.092, 0.010, (sx, sy, 0.236), brass, maj_seg=28, min_seg=10))
    objs.append(add_torus("StandRimMid", 0.090, 0.006, (sx, sy, 0.135), brass_dark, maj_seg=28, min_seg=8))
    objs.append(add_torus("StandRimBot", 0.092, 0.007, (sx, sy, 0.032), brass, maj_seg=28, min_seg=8))
    # Side brass lion-ring handles
    for side in (-1, 1):
        objs.append(add_sphere(f"RingBoss_{side}", 0.012, (sx + side * 0.092, sy, 0.175), brass_dark, segs=10, rings=8))
        objs.append(add_torus(f"SideRing_{side}", 0.024, 0.0045, (sx + side * 0.098, sy, 0.156), brass, rot=(0, math.pi / 2, 0), maj_seg=18, min_seg=8))

    # Iconic Yellow Umbrella angled gracefully upward inside stand
    umb_objs = []
    # Turned wooden shaft + curved J-hook handle (actually protruding up from ferrule end tilted nicely)
    umb_objs.append(add_cyl("UmbShaft", 0.008, 0.44, (0, 0, 0.23), wood, verts=12))
    umb_objs.append(add_cyl("UmbFerrule", 0.010, 0.034, (0, 0, 0.455), brass, verts=12))
    umb_objs.append(add_cone("UmbTip", 0.008, 0.002, 0.048, (0, 0, 0.495), brass, verts=12))
    # Runner collar ring beneath canopy
    umb_objs.append(add_cyl("UmbRunner", 0.014, 0.020, (0, 0, 0.345), brass, verts=12))

    # Sculpted 10-panel scalloped open yellow canopy (thickened thin double-sided bmesh!)
    bm_u = bmesh.new()
    panels = 10
    sub_per_panel = 3
    segs = panels * sub_per_panel
    rings = 7
    canopy_r = 0.215
    top_z = 0.445
    drop_z = 0.092

    top_rows = []
    bot_rows = []
    for ri in range(1, rings + 1):
        t = ri / rings
        r_base = canopy_r * t
        z_base = top_z - drop_z * (t ** 1.65)
        t_row = []
        b_row = []
        for si in range(segs):
            a = 2.0 * math.pi * si / segs
            p_phase = (si % sub_per_panel) / sub_per_panel
            # Subtle scallop inward/upward arch between ribs
            scallop_arch = math.sin(p_phase * math.pi)
            r = r_base * (1.0 - 0.045 * t * scallop_arch)
            z = z_base + 0.016 * t * scallop_arch
            x, y = math.cos(a) * r, math.sin(a) * r
            t_row.append(bm_u.verts.new((x, y, z + 0.0025)))
            b_row.append(bm_u.verts.new((x, y, z - 0.0025)))
        top_rows.append(t_row)
        bot_rows.append(b_row)

    apex_t = bm_u.verts.new((0, 0, top_z + 0.004))
    apex_b = bm_u.verts.new((0, 0, top_z - 0.002))
    for si in range(segs):
        ns = (si + 1) % segs
        bm_u.faces.new((apex_t, top_rows[0][si], top_rows[0][ns]))
        bm_u.faces.new((apex_b, bot_rows[0][ns], bot_rows[0][si]))
    for ri in range(rings - 1):
        for si in range(segs):
            ns = (si + 1) % segs
            bm_u.faces.new((top_rows[ri][si], top_rows[ri + 1][si], top_rows[ri + 1][ns], top_rows[ri][ns]))
            bm_u.faces.new((bot_rows[ri][ns], bot_rows[ri + 1][ns], bot_rows[ri + 1][si], bot_rows[ri][si]))
    # Stitch outer rim closed
    for si in range(segs):
        ns = (si + 1) % segs
        bm_u.faces.new((top_rows[-1][si], bot_rows[-1][si], bot_rows[-1][ns], top_rows[-1][ns]))
    umb_objs.append(link_mesh_obj("YellowCanopy", bm_u, yellow, uv_scale=2.5))

    # 10 underside metal stretcher ribs + perimeter ball tips
    for p in range(panels):
        a = 2.0 * math.pi * p / panels
        rx, ry = math.cos(a) * 0.11, math.sin(a) * 0.11
        umb_objs.append(add_cyl(f"Rib_{p}", 0.0026, 0.21, (rx, ry, 0.376), rib_metal, rot=(math.sin(a) * 1.24, -math.cos(a) * 1.24, 0), verts=6))
        umb_objs.append(add_sphere(f"RibTip_{p}", 0.0045, (math.cos(a) * canopy_r, math.sin(a) * canopy_r, top_z - drop_z), brass, segs=8, rings=6))

    # Curved wooden J-handle resting slightly visible above rim (lower handle inside stand bottom)
    umb_m = Matrix.Translation((sx, sy, 0.09)) @ Matrix.Rotation(-0.22, 4, "Y") @ Matrix.Rotation(0.14, 4, "X")
    for uo in umb_objs:
        uo.matrix_world = umb_m @ uo.matrix_world
        objs.append(uo)

    # Miniature Golden Slap-Bet Trophy beside the umbrella stand (+X, -Y)
    tx, ty = 0.145, -0.095
    objs.append(add_box("TrophyBase", (0.092, 0.092, 0.028), (tx, ty, 0.014), marble, bevel=0.004, segs=2))
    objs.append(add_box("TrophyPlaque", (0.064, 0.006, 0.014), (tx, ty - 0.047, 0.014), gold, bevel=0.001, segs=1))
    objs.append(add_cyl("TrophyStem", 0.012, 0.042, (tx, ty, 0.049), gold, verts=16))
    objs.append(add_torus("TrophyCollar", 0.022, 0.0045, (tx, ty, 0.032), gold, maj_seg=18, min_seg=8))
    objs.append(add_torus("TrophyWreath", 0.038, 0.0055, (tx, ty, 0.108), gold, rot=(math.pi / 2, 0, 0), maj_seg=24, min_seg=8))
    # Sculpted golden palm ("SLAP!") inside wreath
    objs.append(add_box("SlapPalm", (0.030, 0.010, 0.034), (tx, ty, 0.100), gold, bevel=0.004, segs=2))
    for fi, (fx, fh, fr) in enumerate(((-0.011, 0.024, 0.05), (-0.0035, 0.029, 0.02), (0.004, 0.026, -0.02), (0.0115, 0.020, -0.06))):
        objs.append(add_box(f"SlapFinger_{fi}", (0.0065, 0.007, fh), (tx + fx, ty, 0.120 + fh * 0.26), gold, rot=(0, fr, 0), bevel=0.0025, segs=2))
    objs.append(add_box("SlapThumb", (0.007, 0.007, 0.020), (tx - 0.019, ty, 0.104), gold, rot=(0, 0.65, 0), bevel=0.0025, segs=2))

    normalize_and_export(objs, "museum_yellow_umbrella.glb")


def build_golden_pineapple():
    """Psych: Detailed faceted golden pineapple with layered sculpted emerald leaves + brass detective magnifying glass."""
    reset_scene()
    walnut = make_mat("CoasterWalnut", (0.14, 0.08, 0.045, 1.0), roughness=0.34, coat_weight=0.38)
    brass = make_mat("DetectiveBrass", (0.80, 0.62, 0.26, 1.0), roughness=0.22, metallic=0.95)
    gold_fruit = make_mat(
        "GoldenPineapple",
        (0.95, 0.72, 0.14, 1.0),
        roughness=0.24,
        metallic=0.88,
        emission=(0.55, 0.36, 0.02, 1.0),
        emission_strength=0.12,
    )
    gold_core = make_mat("PineappleGroove", (0.58, 0.38, 0.05, 1.0), roughness=0.45, metallic=0.72)
    leaf_emerald = make_mat("LeafEmerald", (0.06, 0.50, 0.18, 1.0), roughness=0.42, metallic=0.08, coat_weight=0.32)
    leaf_dark = make_mat("LeafDeepGreen", (0.04, 0.36, 0.13, 1.0), roughness=0.48, metallic=0.06)
    lens_glass = make_mat("LensGlass", (0.86, 0.96, 1.0, 1.0), roughness=0.03, metallic=0.08, alpha=0.32, ior=1.52)

    objs = []
    # Stepped octagonal dark walnut & brass museum coaster base
    objs.append(add_cyl("BaseCoaster", 0.098, 0.022, (0, 0.015, 0.011), walnut, verts=8, smooth=False))
    objs.append(add_torus("BaseBrassRim", 0.094, 0.004, (0, 0.015, 0.023), brass, maj_seg=32, min_seg=8))

    # Golden Pineapple ovoid body with real raised faceted diamond scales!
    px, py = 0.0, 0.02
    base_z = 0.024
    body_h = 0.195
    max_r = 0.072
    objs.append(add_sphere("PineappleCore", max_r * 0.93, (px, py, base_z + body_h * 0.48), gold_core, scale=(1.0, 1.0, 1.38), segs=22, rings=16))

    bm_s = bmesh.new()
    rows = 9
    cols = 14
    for r in range(rows):
        v = (r + 0.5) / rows  # 0..1
        z_c = base_z + 0.018 + v * (body_h - 0.032)
        profile = math.sin(v * math.pi * 0.92 + 0.14)
        rad = max_r * (0.45 + 0.55 * profile)
        phase = (math.pi / cols) * (r % 2)
        for c in range(cols):
            a = 2.0 * math.pi * c / cols + phase
            cx, cy = px + math.cos(a) * rad, py + math.sin(a) * rad
            nx, ny = math.cos(a), math.sin(a)
            tx, ty = -math.sin(a), math.cos(a)
            dw = 0.017 * (0.72 + 0.35 * profile)
            dh = 0.018
            # 4 diamond perimeter corners + proud faceted center apex
            p_top = bm_s.verts.new((cx, cy, z_c + dh))
            p_bot = bm_s.verts.new((cx, cy, z_c - dh))
            p_l = bm_s.verts.new((cx - tx * dw, cy - ty * dw, z_c))
            p_r = bm_s.verts.new((cx + tx * dw, cy + ty * dw, z_c))
            p_tip = bm_s.verts.new((cx + nx * 0.012, cy + ny * 0.012, z_c + 0.002))
            bm_s.faces.new((p_top, p_l, p_tip))
            bm_s.faces.new((p_top, p_tip, p_r))
            bm_s.faces.new((p_bot, p_tip, p_l))
            bm_s.faces.new((p_bot, p_r, p_tip))
    objs.append(link_mesh_obj("PineappleFacets", bm_s, gold_fruit, smooth=False, uv_scale=4.0))
    objs.append(add_cyl("PineappleCrownCollar", 0.030, 0.018, (px, py, base_z + body_h - 0.002), gold_core, verts=16))

    # 24 layered sculpted arched emerald leaves across 3 spiraling concentric tiers
    tiers = [
        (6, 0.012, 0.165, 0.18, 0.019, leaf_emerald),
        (9, 0.024, 0.155, 0.48, 0.022, leaf_dark),
        (9, 0.033, 0.125, 0.82, 0.024, leaf_emerald),
    ]
    for ti, (count, r_off, length, splay, width, mat) in enumerate(tiers):
        for i in range(count):
            a = 2.0 * math.pi * i / count + ti * 0.42
            bm_l = bmesh.new()
            segs_l = 5
            rows_l = []
            for s in range(segs_l + 1):
                u = s / segs_l
                w = width * math.sin((1.0 - u * 0.92) * math.pi * 0.5) * (0.45 + 0.55 * (1.0 - u))
                # Arch gracefully outward
                out = u * length * math.sin(splay) + u * u * 0.024
                up = u * length * math.cos(splay) - u * u * 0.018
                v_l = bm_l.verts.new((-w, out, up))
                v_m = bm_l.verts.new((0.0, out - 0.004, up + 0.002))
                v_r = bm_l.verts.new((w, out, up))
                rows_l.append((v_l, v_m, v_r))
            for s in range(segs_l):
                a0, a1, a2 = rows_l[s]
                b0, b1, b2 = rows_l[s + 1]
                bm_l.faces.new((a0, a1, b1, b0))
                bm_l.faces.new((a1, a2, b2, b1))
            leaf = link_mesh_obj(
                f"Leaf_{ti}_{i}",
                bm_l,
                mat,
                loc=(px + math.cos(a) * r_off, py + math.sin(a) * r_off, base_z + body_h - 0.005),
                rot=(0, 0, a - math.pi * 0.5),
                smooth=True,
                uv_scale=4.0,
            )
            mod = leaf.modifiers.new("Solidify", "SOLIDIFY")
            mod.thickness = 0.003
            bpy.context.view_layer.objects.active = leaf
            bpy.ops.object.modifier_apply(modifier=mod.name)
            objs.append(leaf)

    # Brass Detective Magnifying Glass resting against the pineapple coaster (-Y front)
    mag_objs = [
        add_torus("MagRim", 0.040, 0.0055, (0, 0, 0.046), brass, maj_seg=28, min_seg=10),
        add_cyl("MagLens", 0.036, 0.006, (0, 0, 0.046), lens_glass, verts=24),
        add_cyl("MagFerrule", 0.007, 0.024, (0, -0.052, 0.046), brass, rot=(math.pi / 2, 0, 0), verts=14),
        add_cone("MagHandle", 0.010, 0.007, 0.078, (0, -0.100, 0.046), walnut, rot=(-math.pi / 2, 0, 0), verts=16),
        add_sphere("MagEndCap", 0.0105, (0, -0.141, 0.046), brass, segs=12, rings=8),
    ]
    mag_m = Matrix.Translation((0.062, -0.060, 0.060)) @ Matrix.Rotation(0.95, 4, "X") @ Matrix.Rotation(-0.42, 4, "Z") @ Matrix.Rotation(0.24, 4, "Y")
    for mo in mag_objs:
        mo.matrix_world = mag_m @ mo.matrix_world
        objs.append(mo)

    normalize_and_export(objs, "museum_golden_pineapple.glb")


def main():
    builders = [
        ("museum_vitrine", build_museum_vitrine),
        ("museum_jello_stapler", build_jello_stapler),
        ("museum_central_perk_couch", build_central_perk_couch),
        ("museum_heist_crown", build_heist_crown),
        ("museum_yellow_umbrella", build_yellow_umbrella),
        ("museum_golden_pineapple", build_golden_pineapple),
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
    print("ALL 6 MUSEUM PROPS EXPORTED SUCCESSFULLY.")


if __name__ == "__main__":
    main()
