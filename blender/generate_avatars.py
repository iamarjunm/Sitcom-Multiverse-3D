"""
Headless Blender 5.3.1 procedural asset generator for Stage 99 Online Multiplayer Avatars.
Sculpts 17 smooth-shaded, articulated, high-craft stylized .glb assets in public/models/avatars/:

Base Characters (2 distinct genders, shared pivot hierarchy for seamless animations & swaps):
  - avatar_male.glb    (~1.76 m tall, broad shoulders, tailored blazer/tee, jeans, sneakers)
  - avatar_female.glb  (~1.68 m tall, slender sculpted silhouette, cropped blazer/cardigan, top, boots)

Hair Styles (6 sculpted styles, parented to HeadPivot/HairSocket):
  - hair_classic.glb
  - hair_long_waves.glb
  - hair_ponytail.glb
  - hair_bob.glb
  - hair_curly.glb
  - hair_quiff.glb

Accessories (5 sculpted accessories, parented to HeadPivot/AccSocket):
  - acc_glasses.glb
  - acc_shades.glb
  - acc_beanie.glb
  - acc_crown.glb
  - acc_headphones.glb

Sitcom Handheld Props (4 sculpted props, parented to ArmR/HandPropSocket):
  - prop_mug.glb
  - prop_pineapple.glb
  - prop_umbrella.glb
  - prop_dundie.glb

Coordinate convention: Front faces -Y in Blender -> +Z forward in Three.js Y-up.
Character LEFT is +X, character RIGHT is -X (so HandPropSocket sits on ArmR at -X).
Feet grounded strictly at Z = 0 in Blender (y = 0 in Three.js).

Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python blender/generate_avatars.py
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
OUT_DIR = os.path.join(PROJECT_DIR, "public", "models", "avatars")
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def make_mat(name, color, roughness=0.55, metallic=0.0, coat=0.0, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs and coat > 0.0:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Alpha" in bsdf.inputs and alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def default_materials():
    return {
        "skin": make_mat("mat_skin", (0.88, 0.70, 0.56), roughness=0.46, coat=0.08),
        "shirt": make_mat("mat_shirt", (0.92, 0.94, 0.96), roughness=0.68),
        "jacket": make_mat("mat_jacket", (0.16, 0.24, 0.38), roughness=0.62),
        "pants": make_mat("mat_pants", (0.14, 0.17, 0.24), roughness=0.72),
        "shoes": make_mat("mat_shoes", (0.18, 0.20, 0.25), roughness=0.45, coat=0.12),
        "sole": make_mat("mat_shoe_sole", (0.94, 0.94, 0.92), roughness=0.58),
        "belt": make_mat("mat_belt", (0.16, 0.10, 0.06), roughness=0.38, coat=0.18),
        "buckle": make_mat("mat_buckle", (0.85, 0.68, 0.30), roughness=0.22, metallic=0.92),
        "hair": make_mat("mat_hair", (0.18, 0.11, 0.07), roughness=0.42, coat=0.20),
        "eye_white": make_mat("mat_eye_white", (0.97, 0.97, 0.98), roughness=0.12, coat=0.7),
        "eye_iris": make_mat("mat_eye_iris", (0.20, 0.42, 0.68), roughness=0.14, coat=0.8),
        "eye_pupil": make_mat("mat_eye_pupil", (0.03, 0.03, 0.04), roughness=0.08, coat=0.9),
        "brow": make_mat("mat_brow", (0.12, 0.08, 0.05), roughness=0.6),
        "lips": make_mat("mat_lips", (0.76, 0.42, 0.40), roughness=0.38, coat=0.22),
        "accent": make_mat("mat_accent", (0.92, 0.68, 0.18), roughness=0.32, metallic=0.35),
        "gold": make_mat("mat_gold", (0.92, 0.72, 0.22), roughness=0.20, metallic=0.95),
        "lens": make_mat("mat_lens", (0.65, 0.85, 0.98), roughness=0.08, alpha=0.35),
        "dark_lens": make_mat("mat_dark_lens", (0.04, 0.05, 0.07), roughness=0.08, metallic=0.3, coat=0.8),
        "green": make_mat("mat_leaf", (0.18, 0.50, 0.20), roughness=0.48),
        "coffee": make_mat("mat_coffee", (0.12, 0.06, 0.03), roughness=0.12, coat=0.8),
        "wood": make_mat("mat_wood", (0.34, 0.18, 0.08), roughness=0.42),
        "yellow": make_mat("mat_yellow", (0.98, 0.80, 0.08), roughness=0.35, coat=0.18),
        "marble": make_mat("mat_marble", (0.10, 0.10, 0.12), roughness=0.22, coat=0.4),
        "gem_red": make_mat("mat_gem_red", (0.85, 0.10, 0.16), roughness=0.08, metallic=0.1, emission=(0.85, 0.1, 0.16), emission_strength=0.25),
        "gem_green": make_mat("mat_gem_green", (0.10, 0.78, 0.34), roughness=0.08, metallic=0.1, emission=(0.1, 0.78, 0.34), emission_strength=0.25),
        "cheek": make_mat("mat_cheek", (0.88, 0.52, 0.48), roughness=0.65),
        "metal_dark": make_mat("mat_metal_dark", (0.12, 0.13, 0.16), roughness=0.28, metallic=0.85),
    }


def smooth_and_uv(obj, uv_scale=2.2):
    mesh = obj.data
    if len(mesh.polygons) > 0:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_data = mesh.uv_layers.active.data
    for poly in mesh.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            if az >= ax and az >= ay:
                uv_data[li].uv = (v.x * uv_scale + 0.5, v.y * uv_scale + 0.5)
            elif ax >= ay:
                uv_data[li].uv = (v.y * uv_scale + 0.5, v.z * uv_scale + 0.5)
            else:
                uv_data[li].uv = (v.x * uv_scale + 0.5, v.z * uv_scale + 0.5)
    mesh.update()


def finalize_mesh(name, bm, mat, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), subsurf=0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    obj.location = loc
    obj.rotation_euler = rot
    if subsurf > 0:
        mod = obj.modifiers.new("Subsurf", "SUBSURF")
        mod.levels = subsurf
        mod.render_levels = subsurf
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    smooth_and_uv(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def make_empty(name, parent=None, loc=(0, 0, 0), scale=(1, 1, 1)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.04
    e.location = loc
    e.scale = scale
    bpy.context.collection.objects.link(e)
    if parent is not None:
        e.parent = parent
    return e


def make_loft(name, rings, mat, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), cap_bottom=True, cap_top=True, subsurf=1, segs=16, pinch_front=0.0):
    """
    Create a smooth lofted organic tube from a list of rings:
      each ring = (z, rx, ry, cx, cy) or (z, rx, ry, cx, cy, front_bulge, back_bulge)
    Front is -Y.
    """
    bm = bmesh.new()
    vert_rings = []
    for r in rings:
        z, rx, ry, cx, cy = r[0], r[1], r[2], r[3], r[4]
        f_bulge = r[5] if len(r) > 5 else 0.0
        b_bulge = r[6] if len(r) > 6 else 0.0
        ring_verts = []
        for i in range(segs):
            ang = (i / segs) * 2.0 * math.pi
            sx = math.cos(ang)
            sy = math.sin(ang)
            extra = 0.0
            if sy < 0:
                extra = f_bulge * ((-sy) ** 1.6)
            else:
                extra = b_bulge * (sy ** 1.6)
            # Subtle squareness removal/pinch
            x = cx + sx * rx * (1.0 + pinch_front * (1.0 if sy < 0 else 0.0))
            y = cy + sy * (ry + extra)
            ring_verts.append(bm.verts.new((x, y, z)))
        vert_rings.append(ring_verts)

    for k in range(len(vert_rings) - 1):
        r0 = vert_rings[k]
        r1 = vert_rings[k + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    if cap_bottom and len(vert_rings[0]) >= 3:
        bm.faces.new(list(reversed(vert_rings[0])))
    if cap_top and len(vert_rings[-1]) >= 3:
        bm.faces.new(vert_rings[-1])

    return finalize_mesh(name, bm, mat, parent=parent, loc=loc, rot=rot, subsurf=subsurf)


def make_sphere_part(name, radii, loc, mat, parent=None, rot=(0, 0, 0), u_segs=14, v_segs=10):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u_segs, v_segments=v_segs, radius=1.0)
    for v in bm.verts:
        v.co.x *= radii[0]
        v.co.y *= radii[1]
        v.co.z *= radii[2]
    return finalize_mesh(name, bm, mat, parent=parent, loc=loc, rot=rot, subsurf=0)


def make_tube_along_curve(name, points_radii, mat, parent=None, segs=10, cap_ends=True):
    """
    Create a smooth tapered tube along 3D points [(Vector, rx, ry), ...]
    """
    bm = bmesh.new()
    rings = []
    n = len(points_radii)
    for idx, (pt, rx, ry) in enumerate(points_radii):
        if idx == 0:
            tangent = (points_radii[1][0] - pt).normalized()
        elif idx == n - 1:
            tangent = (pt - points_radii[idx - 1][0]).normalized()
        else:
            tangent = (points_radii[idx + 1][0] - points_radii[idx - 1][0]).normalized()
        up_ref = Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else Vector((1, 0, 0))
        side = tangent.cross(up_ref).normalized()
        binorm = side.cross(tangent).normalized()
        rv = []
        for s in range(segs):
            a = (s / segs) * 2.0 * math.pi
            p = pt + side * (math.cos(a) * rx) + binorm * (math.sin(a) * ry)
            rv.append(bm.verts.new(p))
        rings.append(rv)

    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))
    if cap_ends:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    return finalize_mesh(name, bm, mat, parent=parent, subsurf=0)


def build_jacket_shell(name, rings, mat, parent=None, segs=18, open_half_angle=0.38):
    """
    Open-front blazer/cardigan shell leaving a clean V/vertical strip on the front (-Y side)
    showing the inner shirt. Adds thickness via SOLIDIFY modifier.
    """
    bm = bmesh.new()
    # Angles in [0, 2*pi): front (-Y) is 1.5 * pi (270 deg).
    # Omit angles within open_half_angle of 1.5*pi (wider at top for lapels).
    vert_rings = []
    arc_steps = segs
    for idx, r in enumerate(rings):
        z, rx, ry, cx, cy, f_b, b_b, gap = r
        start_a = 1.5 * math.pi + gap
        end_a = 3.5 * math.pi - gap
        rv = []
        for i in range(arc_steps + 1):
            t = i / arc_steps
            ang = start_a + (end_a - start_a) * t
            sx, sy = math.cos(ang), math.sin(ang)
            extra = f_b * ((-sy) ** 1.5) if sy < 0 else b_b * (sy ** 1.5)
            rv.append(bm.verts.new((cx + sx * rx, cy + sy * (ry + extra), z)))
        vert_rings.append(rv)

    for k in range(len(vert_rings) - 1):
        r0, r1 = vert_rings[k], vert_rings[k + 1]
        for i in range(arc_steps):
            bm.faces.new((r0[i], r0[i + 1], r1[i + 1], r1[i]))

    obj = finalize_mesh(name, bm, mat, parent=parent, subsurf=0)
    solid = obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.015
    solid.offset = 1.0
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=solid.name)
    bpy.ops.object.modifier_apply(modifier=sub.name)
    smooth_and_uv(obj)
    return obj


def build_sculpted_head(head_pivot, mats, is_female=False):
    """Sculpted stylized head with jaw, cheekbones, nose, ears, layered eyes, brows, lips."""
    sc = 0.94 if is_female else 1.0
    # Cranium + jawline loft (in HeadPivot local coordinates; bottom of chin ~ z=0.025, crown ~ z=0.255)
    head_rings = [
        (0.022 * sc, 0.018 * sc, 0.020 * sc, 0.0, -0.026 * sc, 0.004 * sc, 0.0),
        (0.036 * sc, (0.044 if is_female else 0.052) * sc, 0.052 * sc, 0.0, -0.020 * sc, 0.014 * sc, 0.0),
        (0.062 * sc, (0.068 if is_female else 0.078) * sc, 0.078 * sc, 0.0, -0.012 * sc, 0.018 * sc, 0.004 * sc),
        (0.095 * sc, (0.088 if is_female else 0.092) * sc, 0.096 * sc, 0.0, -0.006 * sc, 0.014 * sc, 0.008 * sc),
        (0.132 * sc, (0.096 if is_female else 0.099) * sc, 0.106 * sc, 0.0, 0.0, 0.010 * sc, 0.012 * sc),
        (0.172 * sc, 0.098 * sc, 0.109 * sc, 0.0, 0.004 * sc, 0.006 * sc, 0.012 * sc),
        (0.208 * sc, 0.090 * sc, 0.099 * sc, 0.0, 0.006 * sc, 0.0, 0.008 * sc),
        (0.236 * sc, 0.068 * sc, 0.074 * sc, 0.0, 0.004 * sc, 0.0, 0.0),
        (0.254 * sc, 0.034 * sc, 0.038 * sc, 0.0, 0.0, 0.0, 0.0),
    ]
    make_loft("HeadMesh", head_rings, mats["skin"], parent=head_pivot, segs=18, subsurf=1)

    # Sculpted ears (left +X, right -X)
    for side in (-1, 1):
        lbl = "EarL" if side > 0 else "EarR"
        make_sphere_part(
            lbl,
            (0.015 * sc, 0.022 * sc, 0.031 * sc),
            (side * 0.095 * sc, 0.008 * sc, 0.132 * sc),
            mats["skin"],
            parent=head_pivot,
            rot=(0.12, side * 0.18, side * -0.15),
            u_segs=10,
            v_segs=8,
        )

    # Sculpted nose bridge + tip (facing -Y)
    nose_pts = [
        (Vector((0.0, -0.098 * sc, 0.145 * sc)), 0.009 * sc, 0.008 * sc),
        (Vector((0.0, -0.114 * sc, 0.116 * sc)), 0.011 * sc, 0.010 * sc),
        (Vector((0.0, -0.122 * sc, 0.104 * sc)), (0.013 if is_female else 0.016) * sc, 0.011 * sc),
        (Vector((0.0, -0.104 * sc, 0.095 * sc)), 0.012 * sc, 0.008 * sc),
    ]
    make_tube_along_curve("Nose", nose_pts, mats["skin"], parent=head_pivot, segs=10)

    # Expressive layered eyes (sclera + colored iris + pupil + specular catchlight dot + upper lash line)
    eye_z = 0.138 * sc
    eye_y = -0.095 * sc
    eye_x = 0.036 * sc
    eye_r = (0.0195 if is_female else 0.0175) * sc
    for side in (-1, 1):
        tag = "L" if side > 0 else "R"
        ex = side * eye_x
        make_sphere_part(
            f"EyeWhite{tag}",
            (eye_r * 1.08, eye_r * 0.72, eye_r * 0.92),
            (ex, eye_y, eye_z),
            mats["eye_white"],
            parent=head_pivot,
            rot=(0, 0, side * -0.14),
            u_segs=12,
            v_segs=8,
        )
        make_sphere_part(
            f"EyeIris{tag}",
            (eye_r * 0.62, eye_r * 0.34, eye_r * 0.62),
            (ex, eye_y - eye_r * 0.56, eye_z),
            mats["eye_iris"],
            parent=head_pivot,
            rot=(0, 0, side * -0.14),
            u_segs=10,
            v_segs=8,
        )
        make_sphere_part(
            f"EyePupil{tag}",
            (eye_r * 0.33, eye_r * 0.24, eye_r * 0.33),
            (ex, eye_y - eye_r * 0.76, eye_z),
            mats["eye_pupil"],
            parent=head_pivot,
            u_segs=8,
            v_segs=6,
        )
        # Upper eyelid / lash line
        lash_pts = [
            (Vector((ex - side * eye_r * 1.02, eye_y - eye_r * 0.18, eye_z + eye_r * 0.32)), 0.0028 * sc, (0.0042 if is_female else 0.0028) * sc),
            (Vector((ex, eye_y - eye_r * 0.55, eye_z + eye_r * 0.80)), 0.0032 * sc, (0.0048 if is_female else 0.0032) * sc),
            (Vector((ex + side * eye_r * 1.08, eye_y - eye_r * 0.16, eye_z + (eye_r * 0.48 if is_female else eye_r * 0.30))), (0.0038 if is_female else 0.0026) * sc, (0.0042 if is_female else 0.0025) * sc),
        ]
        make_tube_along_curve(f"Lash{tag}", lash_pts, mats["brow"], parent=head_pivot, segs=6)

        # Arched eyebrow
        brow_z = eye_z + (0.032 if is_female else 0.028) * sc
        brow_pts = [
            (Vector((ex - side * 0.021 * sc, eye_y - 0.008 * sc, brow_z - 0.002 * sc)), (0.0045 if is_female else 0.0062) * sc, (0.0042 if is_female else 0.006) * sc),
            (Vector((ex, eye_y - 0.015 * sc, brow_z + (0.008 if is_female else 0.005) * sc)), (0.0042 if is_female else 0.0058) * sc, (0.0040 if is_female else 0.0056) * sc),
            (Vector((ex + side * 0.024 * sc, eye_y - 0.002 * sc, brow_z - 0.004 * sc)), (0.0030 if is_female else 0.0045) * sc, (0.0030 if is_female else 0.0045) * sc),
        ]
        make_tube_along_curve(f"Brow{tag}", brow_pts, mats["brow"], parent=head_pivot, segs=6)

        # Subtle warm blush on female cheeks
        if is_female:
            make_sphere_part(
                f"Cheek{tag}",
                (0.022 * sc, 0.005 * sc, 0.013 * sc),
                (side * 0.056 * sc, -0.078 * sc, 0.098 * sc),
                mats["cheek"],
                parent=head_pivot,
                rot=(0.15, 0, side * -0.58),
                u_segs=8,
                v_segs=6,
            )

    # Gentle sculpted smiling lips
    lip_z = 0.068 * sc
    lip_y = -0.094 * sc
    lip_w = (0.024 if is_female else 0.026) * sc
    upper_pts = [
        (Vector((-lip_w, lip_y + 0.009 * sc, lip_z + 0.005 * sc)), 0.0032 * sc, 0.003 * sc),
        (Vector((-lip_w * 0.35, lip_y - 0.004 * sc, lip_z + 0.006 * sc)), 0.0045 * sc, (0.0058 if is_female else 0.0045) * sc),
        (Vector((0.0, lip_y - 0.005 * sc, lip_z + 0.0045 * sc)), 0.0045 * sc, (0.0054 if is_female else 0.0042) * sc),
        (Vector((lip_w * 0.35, lip_y - 0.004 * sc, lip_z + 0.006 * sc)), 0.0045 * sc, (0.0058 if is_female else 0.0045) * sc),
        (Vector((lip_w, lip_y + 0.009 * sc, lip_z + 0.005 * sc)), 0.0032 * sc, 0.003 * sc),
    ]
    lower_pts = [
        (Vector((-lip_w * 0.92, lip_y + 0.008 * sc, lip_z + 0.003 * sc)), 0.003 * sc, 0.0028 * sc),
        (Vector((0.0, lip_y - 0.005 * sc, lip_z - 0.004 * sc)), 0.005 * sc, (0.0062 if is_female else 0.0048) * sc),
        (Vector((lip_w * 0.92, lip_y + 0.008 * sc, lip_z + 0.003 * sc)), 0.003 * sc, 0.0028 * sc),
    ]
    make_tube_along_curve("UpperLip", upper_pts, mats["lips"], parent=head_pivot, segs=6)
    make_tube_along_curve("LowerLip", lower_pts, mats["lips"], parent=head_pivot, segs=6)

    # Modular attachment sockets (uniformly aligned to head center!)
    socket_z = 0.138 * sc
    make_empty("HairSocket", parent=head_pivot, loc=(0.0, 0.0, socket_z), scale=(sc, sc, sc))
    make_empty("AccSocket", parent=head_pivot, loc=(0.0, 0.0, socket_z), scale=(sc, sc, sc))


def build_arm(arm_pivot, side, mats, is_female=False, add_prop_socket=False):
    """Articulated arm hanging down along -Z from shoulder pivot (0, 0, 0)."""
    sc = 0.92 if is_female else 1.0
    sleeve_r = 0.052 * sc if is_female else 0.062 * sc
    # Rounded shoulder cap + tapered jacket sleeve
    make_sphere_part(
        f"Shoulder{'L' if side > 0 else 'R'}",
        (sleeve_r * 1.04, sleeve_r * 1.02, sleeve_r * 1.06),
        (0.0, 0.0, -0.015),
        mats["jacket"],
        parent=arm_pivot,
        u_segs=10,
        v_segs=8,
    )
    sleeve_rings = [
        (-0.465 * sc, sleeve_r * 0.66, sleeve_r * 0.64, side * 0.018, -0.016),
        (-0.37 * sc, sleeve_r * 0.72, sleeve_r * 0.70, side * 0.015, -0.008),
        (-0.26 * sc, sleeve_r * 0.80, sleeve_r * 0.78, side * 0.012, 0.002),
        (-0.14 * sc, sleeve_r * 0.88, sleeve_r * 0.86, side * 0.007, 0.004),
        (-0.02, sleeve_r * 0.98, sleeve_r * 0.96, 0.0, 0.0),
    ]
    make_loft(f"Sleeve{'L' if side > 0 else 'R'}", sleeve_rings, mats["jacket"], parent=arm_pivot, segs=12, subsurf=1)

    # Subtle shirt cuff peeking out
    cuff_rings = [
        (-0.482 * sc, sleeve_r * 0.60, sleeve_r * 0.58, side * 0.018, -0.018),
        (-0.455 * sc, sleeve_r * 0.63, sleeve_r * 0.61, side * 0.018, -0.016),
    ]
    make_loft(f"Cuff{'L' if side > 0 else 'R'}", cuff_rings, mats["shirt"], parent=arm_pivot, segs=10, subsurf=0)

    # Wrist + sculpted hand palm + fingers + thumb
    hx, hy, hz = side * 0.018, -0.020, -0.525 * sc
    make_sphere_part(
        f"HandPalm{'L' if side > 0 else 'R'}",
        (0.026 * sc, 0.036 * sc, 0.044 * sc),
        (hx, hy, hz),
        mats["skin"],
        parent=arm_pivot,
        rot=(0.12, 0, 0),
        u_segs=10,
        v_segs=8,
    )
    # 4 softly curled fingers grouped neatly
    for fi, offset_y in enumerate((-0.022, -0.008, 0.007, 0.020)):
        f_len = (0.036 - abs(fi - 1.3) * 0.004) * sc
        make_sphere_part(
            f"Finger{'L' if side > 0 else 'R'}{fi}",
            (0.009 * sc, 0.009 * sc, f_len),
            (hx - side * 0.005 * sc, hy + offset_y * sc, hz - 0.045 * sc),
            mats["skin"],
            parent=arm_pivot,
            rot=(0.08, side * 0.14, 0),
            u_segs=6,
            v_segs=6,
        )
    # Distinct thumb forward (-Y)
    make_sphere_part(
        f"Thumb{'L' if side > 0 else 'R'}",
        (0.011 * sc, 0.014 * sc, 0.028 * sc),
        (hx - side * 0.014 * sc, hy - 0.034 * sc, hz - 0.014 * sc),
        mats["skin"],
        parent=arm_pivot,
        rot=(0.55, 0, side * -0.18),
        u_segs=8,
        v_segs=6,
    )

    if add_prop_socket:
        make_empty("HandPropSocket", parent=arm_pivot, loc=(hx - side * 0.005, hy - 0.036, hz - 0.025))


def build_leg(leg_pivot, side, mats, hip_z, is_female=False):
    """Articulated leg extending down from hip_z to exact ground plane Z = 0."""
    sc = 0.90 if is_female else 1.0
    # Tapered trousers
    leg_rings = [
        (-(hip_z - 0.085), 0.056 * sc, 0.060 * sc, 0.0, 0.004),
        (-(hip_z - 0.24), 0.062 * sc, 0.067 * sc, 0.0, 0.002),
        (-(hip_z - 0.44), 0.068 * sc, 0.072 * sc, 0.0, -0.006),  # Knee
        (-(hip_z - 0.66), 0.082 * sc, 0.086 * sc, 0.0, 0.0),
        (0.02, 0.088 * sc, 0.092 * sc, -side * 0.006, 0.0),
    ]
    make_loft(f"Trouser{'L' if side > 0 else 'R'}", leg_rings, mats["pants"], parent=leg_pivot, segs=12, subsurf=1)

    # Sculpted sneaker/boot grounded strictly at -hip_z (= world Z=0!)
    shoe_z = -hip_z
    # Thick rubber sole (z: 0.00 -> 0.032)
    sole_rings = [
        (shoe_z + 0.000, 0.056 * sc, 0.128 * sc, 0.0, -0.044 * sc, 0.014 * sc, 0.006 * sc),
        (shoe_z + 0.032, 0.058 * sc, 0.130 * sc, 0.0, -0.044 * sc, 0.014 * sc, 0.006 * sc),
    ]
    make_loft(f"ShoeSole{'L' if side > 0 else 'R'}", sole_rings, mats["sole"], parent=leg_pivot, segs=14, subsurf=0)

    # Shoe upper (sculpted low-top sneaker / stylish ankle boot)
    upper_h = 0.118 if is_female else 0.104
    upper_rings = [
        (shoe_z + 0.028, 0.054 * sc, 0.124 * sc, 0.0, -0.042 * sc, 0.012 * sc, 0.004 * sc),
        (shoe_z + 0.068, 0.052 * sc, 0.102 * sc, 0.0, -0.026 * sc, 0.006 * sc, 0.004 * sc),
        (shoe_z + upper_h, 0.050 * sc, 0.062 * sc, 0.0, 0.004, 0.0, 0.0),
    ]
    make_loft(f"ShoeUpper{'L' if side > 0 else 'R'}", upper_rings, mats["shoes"], parent=leg_pivot, segs=14, subsurf=1)


def build_base_avatar(gender="male"):
    reset_scene()
    mats = default_materials()
    is_female = gender == "female"

    if is_female:
        mats["jacket"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.58, 0.22, 0.30, 1.0)
        mats["shirt"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.96, 0.94, 0.90, 1.0)
        mats["pants"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.15, 0.22, 0.34, 1.0)
        mats["lips"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.80, 0.34, 0.38, 1.0)

    root = make_empty("BodyRoot", loc=(0, 0, 0))
    hip_z = 0.84 if is_female else 0.87

    # Pelvis / Pants base connecting legs smoothly
    if is_female:
        pelvis_rings = [
            (0.76, 0.145, 0.102, 0.0, 0.006, 0.0, 0.018),
            (0.84, 0.165, 0.112, 0.0, 0.008, 0.0, 0.022),
            (0.92, 0.142, 0.100, 0.0, 0.004, 0.0, 0.010),
        ]
        torso_rings = [
            (0.89, 0.132, 0.092, 0.0, 0.002, 0.006, 0.006),
            (1.01, 0.114, 0.084, 0.0, 0.0, 0.010, 0.004),   # Slim contoured waist
            (1.14, 0.136, 0.102, 0.0, -0.004, 0.036, 0.006),  # Contoured bust
            (1.24, 0.154, 0.098, 0.0, -0.002, 0.020, 0.006),
            (1.31, 0.168, 0.086, 0.0, 0.0, 0.0, 0.0),         # Shoulders
            (1.34, 0.080, 0.068, 0.0, 0.0, 0.0, 0.0),
        ]
        jacket_rings = [
            (0.85, 0.158, 0.114, 0.0, 0.006, 0.008, 0.018, 0.36),
            (1.01, 0.128, 0.098, 0.0, 0.0, 0.012, 0.010, 0.40),
            (1.14, 0.149, 0.114, 0.0, -0.004, 0.042, 0.012, 0.44),
            (1.25, 0.168, 0.110, 0.0, -0.002, 0.022, 0.012, 0.48),
            (1.32, 0.184, 0.096, 0.0, 0.0, 0.0, 0.004, 0.56),
        ]
        neck_rings = [
            (1.31, 0.052, 0.052, 0.0, 0.004),
            (1.39, 0.046, 0.046, 0.0, 0.002),
            (1.44, 0.050, 0.050, 0.0, 0.0),
        ]
        head_z = 1.385
        shoulder_x = 0.192
        shoulder_z = 1.295
        leg_x = 0.086
    else:
        pelvis_rings = [
            (0.79, 0.158, 0.106, 0.0, 0.004, 0.0, 0.010),
            (0.88, 0.162, 0.110, 0.0, 0.004, 0.0, 0.010),
            (0.95, 0.154, 0.104, 0.0, 0.002, 0.0, 0.006),
        ]
        torso_rings = [
            (0.92, 0.148, 0.102, 0.0, 0.002, 0.006, 0.006),
            (1.04, 0.144, 0.100, 0.0, 0.0, 0.008, 0.004),
            (1.19, 0.174, 0.114, 0.0, -0.002, 0.022, 0.008),  # Broad chest
            (1.30, 0.196, 0.112, 0.0, 0.0, 0.014, 0.008),
            (1.36, 0.202, 0.098, 0.0, 0.0, 0.0, 0.0),         # Athletic shoulders
            (1.395, 0.094, 0.076, 0.0, 0.0, 0.0, 0.0),
        ]
        jacket_rings = [
            (0.84, 0.175, 0.122, 0.0, 0.004, 0.008, 0.014, 0.34),
            (1.04, 0.158, 0.114, 0.0, 0.0, 0.012, 0.010, 0.38),
            (1.19, 0.188, 0.128, 0.0, -0.002, 0.026, 0.012, 0.44),
            (1.31, 0.212, 0.124, 0.0, 0.0, 0.016, 0.012, 0.50),
            (1.375, 0.218, 0.108, 0.0, 0.0, 0.0, 0.004, 0.58),
        ]
        neck_rings = [
            (1.36, 0.064, 0.062, 0.0, 0.004),
            (1.44, 0.056, 0.056, 0.0, 0.002),
            (1.49, 0.058, 0.058, 0.0, 0.0),
        ]
        head_z = 1.44
        shoulder_x = 0.228
        shoulder_z = 1.345
        leg_x = 0.098

    make_loft("Pelvis", pelvis_rings, mats["pants"], parent=root, segs=16, subsurf=1)
    make_loft("TorsoShirt", torso_rings, mats["shirt"], parent=root, segs=18, subsurf=1)
    build_jacket_shell("TorsoJacket", jacket_rings, mats["jacket"], parent=root, segs=18)

    # Belt & metallic buckle
    belt_z = 0.905 if is_female else 0.935
    belt_rx = 0.146 if is_female else 0.160
    belt_ry = 0.104 if is_female else 0.110
    make_loft(
        "Belt",
        [(belt_z - 0.02, belt_rx, belt_ry, 0.0, 0.002), (belt_z + 0.02, belt_rx, belt_ry, 0.0, 0.002)],
        mats["belt"],
        parent=root,
        segs=18,
        subsurf=0,
    )
    bm_b = bmesh.new()
    bmesh.ops.create_cube(bm_b, size=1.0)
    bmesh.ops.scale(bm_b, vec=(0.044, 0.016, 0.042), verts=bm_b.verts)
    bmesh.ops.bevel(bm_b, geom=bm_b.edges[:], offset=0.004, segments=2, affect="EDGES", clamp_overlap=True)
    finalize_mesh("BeltBuckle", bm_b, mats["buckle"], parent=root, loc=(0.0, -belt_ry - 0.004, belt_z))

    # Smooth tailored collar lapel edges
    for side in (-1, 1):
        lapel_pts = [
            (Vector((side * 0.068, -0.108, 1.33 if not is_female else 1.29)), 0.018, 0.010),
            (Vector((side * 0.088, -0.126, 1.20 if not is_female else 1.15)), 0.022, 0.012),
            (Vector((side * 0.062, -0.124, 1.07 if not is_female else 1.03)), 0.016, 0.010),
        ]
        make_tube_along_curve(f"Lapel{'L' if side > 0 else 'R'}", lapel_pts, mats["jacket"], parent=root, segs=8)

    make_loft("Neck", neck_rings, mats["skin"], parent=root, segs=14, subsurf=0)

    # Head pivot + full sculpted face
    head_pivot = make_empty("HeadPivot", parent=root, loc=(0.0, 0.0, head_z))
    build_sculpted_head(head_pivot, mats, is_female=is_female)

    # Articulated arms (ArmL = +X, ArmR = -X with HandPropSocket)
    arm_l = make_empty("ArmL", parent=root, loc=(shoulder_x, 0.0, shoulder_z))
    arm_r = make_empty("ArmR", parent=root, loc=(-shoulder_x, 0.0, shoulder_z))
    build_arm(arm_l, +1, mats, is_female=is_female, add_prop_socket=False)
    build_arm(arm_r, -1, mats, is_female=is_female, add_prop_socket=True)

    # Articulated legs grounded strictly at Z = 0
    leg_l = make_empty("LegL", parent=root, loc=(leg_x, 0.0, hip_z))
    leg_r = make_empty("LegR", parent=root, loc=(-leg_x, 0.0, hip_z))
    build_leg(leg_l, +1, mats, hip_z, is_female=is_female)
    build_leg(leg_r, -1, mats, hip_z, is_female=is_female)

    export_glb(f"avatar_{gender}.glb")


# ---------------------------------------------------------------------------
# HAIR STYLES (origin = HairSocket = head center; skull approx rx=0.10, ry=0.11, top=+0.12)
# ---------------------------------------------------------------------------
def build_hair_cap(parent, mat, crown_r=0.109, back_drop=-0.06, front_y=-0.095, segs=16):
    """Smooth sculpted scalp shell covering top & back cleanly above ears/eyes."""
    bm = bmesh.new()
    rings = [
        (-0.01 + back_drop, crown_r * 0.96, crown_r * 1.04, 0.0, 0.025, 0.0, 0.020),
        (0.025, crown_r * 1.03, crown_r * 1.11, 0.0, 0.012, 0.0, 0.014),
        (0.062, crown_r * 1.05, crown_r * 1.12, 0.0, 0.008, 0.004, 0.012),
        (0.098, crown_r * 0.94, crown_r * 1.00, 0.0, 0.006, 0.0, 0.008),
        (0.124, crown_r * 0.66, crown_r * 0.70, 0.0, 0.004, 0.0, 0.0),
        (0.136, crown_r * 0.25, crown_r * 0.28, 0.0, 0.0, 0.0, 0.0),
    ]
    vert_rings = []
    for z, rx, ry, cx, cy, fb, bb in rings:
        rv = []
        for i in range(segs):
            a = (i / segs) * 2.0 * math.pi
            sx, sy = math.cos(a), math.sin(a)
            # Lift hairline slightly at the front (-Y) so face & eyes stay cleanly open!
            z_mod = z
            if sy < -0.25 and z < 0.06:
                lift = (-sy - 0.25) / 0.75
                z_mod = z + lift * (0.065 - z)
            extra = fb * ((-sy) ** 1.4) if sy < 0 else bb * (sy ** 1.4)
            y_val = cy + sy * (ry + extra)
            if y_val < front_y and z_mod < 0.06:
                y_val = front_y
            rv.append(bm.verts.new((cx + sx * rx, y_val, z_mod)))
        vert_rings.append(rv)
    for k in range(len(vert_rings) - 1):
        r0, r1 = vert_rings[k], vert_rings[k + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    bm.faces.new(vert_rings[-1])
    bm.faces.new(list(reversed(vert_rings[0])))
    return finalize_mesh("HairCap", bm, mat, parent=parent, subsurf=1)


def build_hair_classic():
    reset_scene()
    mats = default_materials()
    root = make_empty("HairRoot")
    build_hair_cap(root, mats["hair"], crown_r=0.107, back_drop=-0.045)
    # Side-swept bangs & textured volume locks
    for i, x0 in enumerate((-0.072, -0.036, 0.004, 0.042, 0.076)):
        pts = [
            (Vector((x0 - 0.015, 0.025, 0.128)), 0.026, 0.018),
            (Vector((x0 + 0.012, -0.055, 0.118)), 0.028, 0.018),
            (Vector((x0 + 0.028, -0.102, 0.078 - abs(i - 2) * 0.004)), 0.020, 0.014),
        ]
        make_tube_along_curve(f"ClassicLock{i}", pts, mats["hair"], parent=root, segs=8)
    # Neat sideburns
    for side in (-1, 1):
        pts = [
            (Vector((side * 0.102, -0.012, 0.040)), 0.012, 0.018),
            (Vector((side * 0.098, -0.022, -0.018)), 0.010, 0.014),
        ]
        make_tube_along_curve(f"Sideburn{side}", pts, mats["hair"], parent=root, segs=6)
    export_glb("hair_classic.glb")


def build_hair_long_waves():
    reset_scene()
    mats = default_materials()
    root = make_empty("HairRoot")
    build_hair_cap(root, mats["hair"], crown_r=0.110, back_drop=-0.065)
    # Sweeping shoulder-length wavy locks across back and framing face
    for idx in range(9):
        t = (idx / 8.0) - 0.5  # -0.5 .. +0.5
        ang = t * 1.95 * math.pi * 0.62  # spread around back & sides
        x_base = math.sin(ang) * 0.105
        y_base = math.cos(ang) * 0.095 + 0.020
        is_side = abs(t) > 0.30
        pts = [
            (Vector((x_base * 0.85, y_base * 0.72, 0.105)), 0.030, 0.022),
            (Vector((x_base * 1.08, y_base * 1.05, 0.020)), 0.034, 0.024),
            (Vector((x_base * 1.18, y_base * 1.14 + (0.016 if idx % 2 else -0.008), -0.095)), 0.036, 0.025),
            (Vector((x_base * 1.24, y_base * 1.06 + (-0.014 if idx % 2 else 0.012), -0.215 if not is_side else -0.175)), 0.030, 0.022),
            (Vector((x_base * 1.14, y_base * 1.12, -0.320 if not is_side else -0.245)), 0.020, 0.016),
        ]
        make_tube_along_curve(f"WaveLock{idx}", pts, mats["hair"], parent=root, segs=8)
    # Soft parted face-framing curtain bangs
    for side in (-1, 1):
        pts = [
            (Vector((side * 0.018, -0.068, 0.118)), 0.022, 0.016),
            (Vector((side * 0.072, -0.102, 0.072)), 0.024, 0.016),
            (Vector((side * 0.104, -0.072, -0.018)), 0.022, 0.015),
        ]
        make_tube_along_curve(f"Curtain{side}", pts, mats["hair"], parent=root, segs=8)
    export_glb("hair_long_waves.glb")


def build_hair_ponytail():
    reset_scene()
    mats = default_materials()
    root = make_empty("HairRoot")
    build_hair_cap(root, mats["hair"], crown_r=0.107, back_drop=-0.045)
    # Accent hair tie ring at back crown
    bm_t = bmesh.new()
    segs = 14
    minor = 0.012
    major = 0.036
    rings = []
    for i in range(segs):
        a = (i / segs) * 2.0 * math.pi
        ca, sa = math.cos(a), math.sin(a)
        rv = []
        for j in range(8):
            b = (j / 8) * 2.0 * math.pi
            cb, sb = math.cos(b), math.sin(b)
            r = major + minor * cb
            rv.append(bm_t.verts.new((r * ca, 0.118 + minor * sb, 0.068 + r * sa)))
        rings.append(rv)
    for i in range(segs):
        ni = (i + 1) % segs
        for j in range(8):
            nj = (j + 1) % 8
            bm_t.faces.new((rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj]))
    finalize_mesh("HairTie", bm_t, mats["accent"], parent=root, subsurf=0)
    # High arching voluminous ponytail
    tail_pts = [
        (Vector((0.0, 0.120, 0.068)), 0.030, 0.028),
        (Vector((0.0, 0.175, 0.095)), 0.044, 0.040),
        (Vector((0.0, 0.215, 0.032)), 0.048, 0.042),
        (Vector((0.0, 0.212, -0.075)), 0.040, 0.035),
        (Vector((0.0, 0.195, -0.195)), 0.026, 0.024),
        (Vector((0.0, 0.188, -0.265)), 0.012, 0.012),
    ]
    make_tube_along_curve("Ponytail", tail_pts, mats["hair"], parent=root, segs=12)
    # Front soft wisps
    for side in (-1, 1):
        pts = [
            (Vector((side * 0.072, -0.058, 0.088)), 0.016, 0.012),
            (Vector((side * 0.102, -0.072, 0.018)), 0.012, 0.010),
            (Vector((side * 0.095, -0.066, -0.038)), 0.008, 0.008),
        ]
        make_tube_along_curve(f"Wisp{side}", pts, mats["hair"], parent=root, segs=6)
    export_glb("hair_ponytail.glb")


def build_hair_bob():
    reset_scene()
    mats = default_materials()
    root = make_empty("HairRoot")
    build_hair_cap(root, mats["hair"], crown_r=0.110, back_drop=-0.065)
    # Chin-length sculpted bob curtain wrapping cheeks & back curving gently inward
    for idx in range(10):
        t = (idx / 9.0) - 0.5
        ang = t * 1.48 * math.pi
        xb = math.sin(ang) * 0.108
        yb = math.cos(ang) * 0.106 + 0.008
        pts = [
            (Vector((xb * 0.88, yb * 0.84, 0.092)), 0.032, 0.022),
            (Vector((xb * 1.12, yb * 1.08, 0.010)), 0.036, 0.026),
            (Vector((xb * 1.10, yb * 1.05, -0.068)), 0.034, 0.024),
            (Vector((xb * 0.96, yb * 0.94, -0.108)), 0.024, 0.018),
        ]
        make_tube_along_curve(f"BobStrand{idx}", pts, mats["hair"], parent=root, segs=8)
    # Chic side-swept fringe
    for i, x0 in enumerate((-0.06, -0.02, 0.022, 0.06)):
        pts = [
            (Vector((x0 - 0.02, -0.048, 0.116)), 0.026, 0.016),
            (Vector((x0 + 0.015, -0.098, 0.088)), 0.024, 0.015),
            (Vector((x0 + 0.032, -0.106, 0.056)), 0.018, 0.012),
        ]
        make_tube_along_curve(f"BobBang{i}", pts, mats["hair"], parent=root, segs=6)
    export_glb("hair_bob.glb")


def build_hair_curly():
    reset_scene()
    mats = default_materials()
    root = make_empty("HairRoot")
    build_hair_cap(root, mats["hair"], crown_r=0.108, back_drop=-0.045)
    # Rich multi-cluster organic curls crowning the scalp
    curl_rings = [
        (0.118, 0.055, 7, 0.044),
        (0.088, 0.098, 11, 0.046),
        (0.036, 0.114, 10, 0.042),
    ]
    c_idx = 0
    for z, rad, count, cr in curl_rings:
        for i in range(count):
            a = (i / count) * 2.0 * math.pi + c_idx * 0.27
            sx, sy = math.cos(a), math.sin(a)
            # Keep forehead/eyes open below z=0.075
            if z < 0.075 and sy < -0.35:
                continue
            make_sphere_part(
                f"Curl{c_idx}",
                (cr * 1.05, cr, cr * 0.96),
                (sx * rad, sy * rad * 1.04 + 0.010, z + (0.008 if i % 2 else -0.005)),
                mats["hair"],
                parent=root,
                u_segs=8,
                v_segs=6,
            )
            c_idx += 1
    make_sphere_part("CurlTop", (0.055, 0.055, 0.048), (0.0, 0.0, 0.138), mats["hair"], parent=root, u_segs=8, v_segs=6)
    export_glb("hair_curly.glb")


def build_hair_quiff():
    reset_scene()
    mats = default_materials()
    root = make_empty("HairRoot")
    build_hair_cap(root, mats["hair"], crown_r=0.104, back_drop=-0.04)
    # Modern swept-up pompadour / textured quiff
    for i, x0 in enumerate((-0.052, -0.024, 0.004, 0.032, 0.058)):
        h_boost = 0.036 - abs(i - 2) * 0.008
        pts = [
            (Vector((x0, 0.072, 0.102)), 0.024, 0.020),
            (Vector((x0 * 0.95, 0.005, 0.138 + h_boost * 0.5)), 0.028, 0.024),
            (Vector((x0 * 0.85, -0.075, 0.152 + h_boost)), 0.026, 0.022),
            (Vector((x0 * 0.78, -0.118, 0.132 + h_boost * 0.6)), 0.016, 0.014),
        ]
        make_tube_along_curve(f"QuiffWave{i}", pts, mats["hair"], parent=root, segs=8)
    export_glb("hair_quiff.glb")


# ---------------------------------------------------------------------------
# ACCESSORIES (origin = AccSocket = head center; eyes at y=-0.095, z=0.0, crown=+0.12)
# ---------------------------------------------------------------------------
def build_glasses_base(is_shades=False):
    reset_scene()
    mats = default_materials()
    root = make_empty("AccRoot")
    frame_mat = mats["metal_dark"] if is_shades else mats["accent"]
    lens_mat = mats["dark_lens"] if is_shades else mats["lens"]
    for side in (-1, 1):
        cx = side * 0.038
        cy = -0.116
        cz = 0.000
        # Rim loop
        pts = []
        steps = 16
        rx = 0.028 if is_shades else 0.025
        rz = 0.020 if is_shades else 0.021
        for i in range(steps + 1):
            a = (i / steps) * 2.0 * math.pi
            px = cx + math.cos(a) * rx
            pz = cz + math.sin(a) * rz * (1.15 if (is_shades and math.sin(a) > 0.3) else 1.0)
            pts.append((Vector((px, cy, pz)), 0.0042 if is_shades else 0.0032, 0.0042 if is_shades else 0.0032))
        make_tube_along_curve(f"Rim{side}", pts, frame_mat, parent=root, segs=6, cap_ends=False)
        # Lens disc
        make_sphere_part(f"Lens{side}", (rx * 0.94, 0.0025, rz * 0.94), (cx, cy + 0.001, cz), lens_mat, parent=root, u_segs=10, v_segs=6)
        # Temple arm back to ear
        arm_pts = [
            (Vector((side * (0.038 + rx), cy, cz + 0.006)), 0.0032, 0.0038),
            (Vector((side * 0.102, -0.028, cz + 0.010)), 0.0030, 0.0035),
            (Vector((side * 0.104, 0.035, cz - 0.008)), 0.0028, 0.0032),
        ]
        make_tube_along_curve(f"Temple{side}", arm_pts, frame_mat, parent=root, segs=6)
    # Bridge
    bridge_pts = [
        (Vector((-0.014, -0.118, 0.005)), 0.0032, 0.0032),
        (Vector((0.0, -0.123, 0.008)), 0.0032, 0.0032),
        (Vector((0.014, -0.118, 0.005)), 0.0032, 0.0032),
    ]
    make_tube_along_curve("Bridge", bridge_pts, frame_mat, parent=root, segs=6)
    export_glb("acc_shades.glb" if is_shades else "acc_glasses.glb")


def build_acc_beanie():
    reset_scene()
    mats = default_materials()
    root = make_empty("AccRoot")
    # Slouchy ribbed knit dome + folded cuff
    cuff_rings = [
        (0.056, 0.116, 0.122, 0.0, 0.008),
        (0.098, 0.114, 0.120, 0.0, 0.010),
    ]
    make_loft("BeanieCuff", cuff_rings, mats["accent"], parent=root, segs=18, subsurf=1, rot=(-0.12, 0, 0))
    dome_rings = [
        (0.088, 0.106, 0.114, 0.0, 0.014),
        (0.132, 0.096, 0.106, 0.0, 0.024),
        (0.168, 0.068, 0.078, 0.0, 0.036),
        (0.186, 0.026, 0.032, 0.0, 0.044),
    ]
    make_loft("BeanieDome", dome_rings, mats["accent"], parent=root, segs=18, subsurf=1, rot=(-0.12, 0, 0))
    export_glb("acc_beanie.glb")


def build_acc_crown():
    reset_scene()
    mats = default_materials()
    root = make_empty("AccRoot")
    # Golden Halloween Heist Crown perched on crown of head
    band_rings = [
        (0.102, 0.074, 0.078, 0.0, 0.006),
        (0.134, 0.084, 0.088, 0.0, 0.006),
    ]
    make_loft("CrownBand", band_rings, mats["gold"], parent=root, cap_top=False, segs=16, subsurf=0)
    for i in range(6):
        a = (i / 6) * 2.0 * math.pi
        px, py = math.cos(a) * 0.080, math.sin(a) * 0.084 + 0.006
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=True, segments=6, radius1=0.026, radius2=0.004, depth=0.068)
        finalize_mesh(f"CrownPoint{i}", bm, mats["gold"], parent=root, loc=(px, py, 0.164))
        make_sphere_part(f"CrownTip{i}", (0.009, 0.009, 0.009), (px, py, 0.198), mats["gold"], parent=root, u_segs=8, v_segs=6)
        gem_mat = mats["gem_red"] if i % 2 == 0 else mats["gem_green"]
        make_sphere_part(f"CrownGem{i}", (0.011, 0.011, 0.011), (math.cos(a) * 0.082, math.sin(a) * 0.086 + 0.006, 0.120), gem_mat, parent=root, u_segs=8, v_segs=6)
    export_glb("acc_crown.glb")


def build_acc_headphones():
    reset_scene()
    mats = default_materials()
    root = make_empty("AccRoot")
    band_pts = []
    for i in range(15):
        a = (i / 14) * math.pi
        band_pts.append((Vector((math.cos(a) * 0.114, 0.004, math.sin(a) * 0.132 + 0.015)), 0.016, 0.009))
    make_tube_along_curve("Headband", band_pts, mats["accent"], parent=root, segs=8)
    for side in (-1, 1):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=16, radius1=0.044, radius2=0.038, depth=0.030)
        finalize_mesh(f"EarCup{side}", bm, mats["metal_dark"], parent=root, loc=(side * 0.116, 0.004, 0.004), rot=(0, side * math.pi / 2, 0))
        bm2 = bmesh.new()
        bmesh.ops.create_cone(bm2, cap_ends=True, cap_tris=False, segments=16, radius1=0.038, radius2=0.038, depth=0.016)
        finalize_mesh(f"EarPad{side}", bm2, mats["accent"], parent=root, loc=(side * 0.100, 0.004, 0.004), rot=(0, side * math.pi / 2, 0))
    export_glb("acc_headphones.glb")


# ---------------------------------------------------------------------------
# HANDHELD SITCOM PROPS (origin = HandPropSocket)
# ---------------------------------------------------------------------------
def build_prop_mug():
    reset_scene()
    mats = default_materials()
    root = make_empty("PropRoot")
    mug_rings = [
        (-0.045, 0.040, 0.040, 0.0, 0.0),
        (0.055, 0.044, 0.044, 0.0, 0.0),
    ]
    make_loft("MugBody", mug_rings, mats["shirt"], parent=root, segs=16, subsurf=0)
    make_loft("MugCoffee", [(0.048, 0.038, 0.038, 0.0, 0.0), (0.056, 0.038, 0.038, 0.0, 0.0)], mats["coffee"], parent=root, segs=14, subsurf=0)
    # Handle
    h_pts = []
    for i in range(9):
        a = -math.pi * 0.45 + (i / 8) * math.pi * 0.90
        h_pts.append((Vector((0.042 + math.cos(a) * 0.028, 0.0, 0.006 + math.sin(a) * 0.032)), 0.007, 0.007))
    make_tube_along_curve("MugHandle", h_pts, mats["accent"], parent=root, segs=6)
    export_glb("prop_mug.glb")


def build_prop_pineapple():
    reset_scene()
    mats = default_materials()
    root = make_empty("PropRoot")
    p_rings = [
        (-0.04, 0.026, 0.026, 0.0, 0.0),
        (0.02, 0.068, 0.068, 0.0, 0.0),
        (0.09, 0.072, 0.072, 0.0, 0.0),
        (0.15, 0.048, 0.048, 0.0, 0.0),
        (0.18, 0.022, 0.022, 0.0, 0.0),
    ]
    make_loft("PineappleBody", p_rings, mats["gold"], parent=root, segs=12, subsurf=1)
    for i in range(8):
        a = (i / 8) * 2.0 * math.pi
        pts = [
            (Vector((math.cos(a) * 0.014, math.sin(a) * 0.014, 0.175)), 0.012, 0.005),
            (Vector((math.cos(a) * 0.038, math.sin(a) * 0.038, 0.255)), 0.009, 0.004),
            (Vector((math.cos(a) * 0.056, math.sin(a) * 0.056, 0.295)), 0.003, 0.002),
        ]
        make_tube_along_curve(f"CrownLeaf{i}", pts, mats["green"], parent=root, segs=6)
    export_glb("prop_pineapple.glb")


def build_prop_umbrella():
    reset_scene()
    mats = default_materials()
    root = make_empty("PropRoot")
    # Classic HIMYM Yellow Umbrella held angled forward/up nicely
    shaft_pts = [
        (Vector((0.0, 0.0, -0.02)), 0.008, 0.008),
        (Vector((-0.02, -0.06, 0.52)), 0.008, 0.008),
    ]
    make_tube_along_curve("UmbrellaShaft", shaft_pts, mats["metal_dark"], parent=root, segs=8)
    # J handle
    jh = []
    for i in range(7):
        a = (i / 6) * math.pi
        jh.append((Vector((0.022 - math.cos(a) * 0.022, 0.0, -0.02 - math.sin(a) * 0.032)), 0.010, 0.010))
    make_tube_along_curve("UmbrellaHandle", jh, mats["wood"], parent=root, segs=6)
    # Compact bright yellow canopy dome
    c_rings = [
        (0.41, 0.34, 0.34, -0.02, -0.06),
        (0.47, 0.28, 0.28, -0.02, -0.06),
        (0.515, 0.16, 0.16, -0.02, -0.06),
        (0.54, 0.025, 0.025, -0.02, -0.06),
    ]
    make_loft("UmbrellaCanopy", c_rings, mats["yellow"], parent=root, cap_bottom=False, segs=12, subsurf=1)
    export_glb("prop_umbrella.glb")


def build_prop_dundie():
    reset_scene()
    mats = default_materials()
    root = make_empty("PropRoot")
    bm_base = bmesh.new()
    bmesh.ops.create_cube(bm_base, size=1.0)
    bmesh.ops.scale(bm_base, vec=(0.088, 0.088, 0.065), verts=bm_base.verts)
    bmesh.ops.bevel(bm_base, geom=bm_base.edges[:], offset=0.006, segments=2, affect="EDGES", clamp_overlap=True)
    finalize_mesh("DundieBase", bm_base, mats["marble"], parent=root, loc=(0, 0, -0.015))
    # Tiny golden businessman statue
    make_loft("DundieTorso", [(0.02, 0.016, 0.014, 0, 0), (0.14, 0.028, 0.020, 0, 0), (0.18, 0.012, 0.012, 0, 0)], mats["gold"], parent=root, segs=10, subsurf=0)
    make_sphere_part("DundieHead", (0.020, 0.020, 0.024), (0, 0, 0.205), mats["gold"], parent=root, u_segs=8, v_segs=6)
    make_tube_along_curve("DundieArm", [(Vector((0.022, 0, 0.14)), 0.007, 0.007), (Vector((0.036, 0, 0.22)), 0.006, 0.006)], mats["gold"], parent=root, segs=6)
    export_glb("prop_dundie.glb")


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
    )
    size_kb = os.path.getsize(path) / 1024.0
    tri_count = 0
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            tri_count += sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
    print(f"[EXPORT] {filename}: {size_kb:.1f} KB, {tri_count} tris")


def main():
    builders = [
        ("avatar_male", lambda: build_base_avatar("male")),
        ("avatar_female", lambda: build_base_avatar("female")),
        ("hair_classic", build_hair_classic),
        ("hair_long_waves", build_hair_long_waves),
        ("hair_ponytail", build_hair_ponytail),
        ("hair_bob", build_hair_bob),
        ("hair_curly", build_hair_curly),
        ("hair_quiff", build_hair_quiff),
        ("acc_glasses", lambda: build_glasses_base(False)),
        ("acc_shades", lambda: build_glasses_base(True)),
        ("acc_beanie", build_acc_beanie),
        ("acc_crown", build_acc_crown),
        ("acc_headphones", build_acc_headphones),
        ("prop_mug", build_prop_mug),
        ("prop_pineapple", build_prop_pineapple),
        ("prop_umbrella", build_prop_umbrella),
        ("prop_dundie", build_prop_dundie),
    ]
    for name, fn in builders:
        print(f"[BUILD] {name}...")
        fn()
    print("[DONE] Generated all 17 Stage 99 avatar GLB assets!")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        traceback.print_exc()
        sys.exit(1)
