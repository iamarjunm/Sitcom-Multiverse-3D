"""
Headless Blender 5.3.1 procedural asset generator for sitcom-multiverse-3d.
Builds 26 high-craft, beveled, smooth-shaded, UV-mapped metric .glb hero assets.

Usage:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python blender/generate_assets.py
  Optional flags after `--`:
    --only sofa,armchair     Generate only matching assets
    --preview                Render contact sheets into blender/_preview/ for QA
"""

import math
import os
import random
import sys
import traceback

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
OUT_DIR = os.path.join(PROJECT_DIR, "public", "models")
PREVIEW_DIR = os.path.join(SCRIPT_DIR, "_preview")

# ---------------------------------------------------------------------------
# Pure-numpy procedural image texture helpers (no PIL required)
# ---------------------------------------------------------------------------

FONT_5X7 = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
    ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
}


def _draw_text(arr, text, x0, y0, scale, color):
    """Draw crisp bitmap text onto an (H, W, 3) float array (y=0 bottom)."""
    h, w, _ = arr.shape
    cx = x0
    for ch in text.upper():
        glyph = FONT_5X7.get(ch, FONT_5X7[" "])
        for row_idx, row in enumerate(glyph):
            gy = y0 + (6 - row_idx) * scale
            for col_idx, bit in enumerate(row):
                if bit == "1":
                    gx = cx + col_idx * scale
                    ys = slice(max(0, gy), min(h, gy + scale))
                    xs = slice(max(0, gx), min(w, gx + scale))
                    arr[ys, xs] = color
        cx += 6 * scale


def _fbm_2d(h, w, freqs=(4, 8, 16), seed=0):
    rng = np.random.default_rng(seed)
    yy = np.linspace(0.0, 1.0, h, endpoint=False)[:, None]
    xx = np.linspace(0.0, 1.0, w, endpoint=False)[None, :]
    out = np.zeros((h, w), dtype=np.float32)
    amp = 0.55
    for f in freqs:
        ph_x = rng.uniform(0, math.tau)
        ph_y = rng.uniform(0, math.tau)
        ang = rng.uniform(0, math.tau)
        u = (xx * math.cos(ang) - yy * math.sin(ang)) * f * math.tau + ph_x
        v = (xx * math.sin(ang) + yy * math.cos(ang)) * f * math.tau + ph_y
        out += amp * (0.5 * np.sin(u) * np.cos(v) + 0.5 * np.sin(u * 0.7 + v * 1.1))
        amp *= 0.52
    mn, mx = out.min(), out.max()
    if mx > mn:
        out = (out - mn) / (mx - mn)
    return out


def _make_blender_image(name, rgb_float):
    """Create a packed Blender Image from (H, W, 3) float32 array in [0, 1]."""
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])
    h, w, _ = rgb_float.shape
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(rgb_float, 0.0, 1.0)
    rgba = np.ascontiguousarray(rgba, dtype=np.float32)
    img = bpy.data.images.new(name=name, width=w, height=h, alpha=False, float_buffer=False)
    # Set colorspace BEFORE writing pixels (changing it afterwards in Blender 5.3 resets the buffer!)
    img.colorspace_settings.name = "sRGB"
    img.pixels.foreach_set(rgba.ravel())
    img.update()
    img.pack()
    if img.packed_file is None:
        raise RuntimeError(f"Failed to pack image texture: {name}")
    return img


def tex_fabric(name, base_rgb, contrast=0.055, size=256, seed=1):
    y = np.arange(size)[:, None]
    x = np.arange(size)[None, :]
    warp = np.sin(x * (math.tau / 4.0)) * 0.5 + 0.5
    weft = np.sin(y * (math.tau / 4.0)) * 0.5 + 0.5
    checker = ((x // 2 + y // 2) % 2).astype(np.float32)
    weave = warp * checker + weft * (1.0 - checker)
    grain = _fbm_2d(size, size, freqs=(3, 7, 15), seed=seed)
    mod = 1.0 + contrast * (weave - 0.5) * 1.1 + contrast * (grain - 0.5) * 1.3
    rgb = np.array(base_rgb, dtype=np.float32)[None, None, :] * mod[:, :, None]
    return _make_blender_image(name, rgb)


def tex_wood(name, light_rgb, dark_rgb, size=256, seed=2, horizontal=False):
    yy = np.linspace(0.0, 1.0, size, endpoint=False)[:, None]
    xx = np.linspace(0.0, 1.0, size, endpoint=False)[None, :]
    if horizontal:
        xx, yy = yy, xx
    noise = _fbm_2d(size, size, freqs=(2, 5, 11), seed=seed)
    rings = np.sin((xx * 18.0 + noise * 2.8) * math.tau) * 0.5 + 0.5
    fine = np.sin((xx * 72.0 + noise * 5.0) * math.tau) * 0.5 + 0.5
    t = np.clip(0.65 * rings + 0.25 * fine + 0.1 * noise, 0.0, 1.0)
    c0 = np.array(dark_rgb, dtype=np.float32)
    c1 = np.array(light_rgb, dtype=np.float32)
    rgb = c0[None, None, :] * (1.0 - t[:, :, None]) + c1[None, None, :] * t[:, :, None]
    return _make_blender_image(name, rgb)


def tex_marble(name, size=256, seed=5):
    yy = np.linspace(0.0, 1.0, size, endpoint=False)[:, None]
    xx = np.linspace(0.0, 1.0, size, endpoint=False)[None, :]
    n = _fbm_2d(size, size, freqs=(3, 6, 12, 20), seed=seed)
    vein = np.abs(np.sin((xx * 2.5 + yy * 1.8 + n * 2.4) * math.pi))
    vein = np.power(np.clip(vein, 0.0, 1.0), 0.28)
    base = np.array([0.86, 0.85, 0.82], dtype=np.float32)
    dark = np.array([0.36, 0.37, 0.39], dtype=np.float32)
    rgb = dark[None, None, :] * (1.0 - vein[:, :, None]) + base[None, None, :] * vein[:, :, None]
    return _make_blender_image(name, rgb)


def tex_slate(name, size=256, seed=9):
    n = _fbm_2d(size, size, freqs=(4, 10, 22), seed=seed)
    c0 = np.array([0.08, 0.09, 0.11], dtype=np.float32)
    c1 = np.array([0.20, 0.22, 0.25], dtype=np.float32)
    rgb = c0[None, None, :] * (1.0 - n[:, :, None]) + c1[None, None, :] * n[:, :, None]
    return _make_blender_image(name, rgb)


def tex_tiffany_glass(name, w=512, h=256):
    yy = np.linspace(0.0, 1.0, h)[:, None]
    xx = np.linspace(0.0, 1.0, w)[None, :]
    n = _fbm_2d(h, w, freqs=(6, 14, 28), seed=17)
    cols = 12.0
    rows = 5.0
    u = xx * cols
    v = yy * rows
    cu = np.floor(u).astype(np.int32)
    cv = np.floor(v).astype(np.int32)
    fu = u - cu
    fv = v - cv
    lead = (fu < 0.055) | (fu > 0.945) | (fv < 0.065) | (fv > 0.935)
    # Diagonal diamond accent inside middle band
    diag = np.abs(np.abs(fu - 0.5) + np.abs(fv - 0.5) - 0.5)
    diamond_band = (cv == 1) | (cv == 2)
    lead = lead | (diamond_band & (diag < 0.045))

    emerald1 = np.array([0.04, 0.48, 0.23], dtype=np.float32)
    emerald2 = np.array([0.08, 0.64, 0.30], dtype=np.float32)
    jade = np.array([0.11, 0.56, 0.40], dtype=np.float32)
    amber = np.array([0.85, 0.62, 0.16], dtype=np.float32)
    lead_col = np.array([0.05, 0.045, 0.035], dtype=np.float32)

    alt = ((cu + cv) % 2) == 0
    rgb = np.where(alt[:, :, None], emerald1, emerald2)
    rgb = np.where((((cu % 3) == 1) & (cv == 0))[:, :, None], amber, rgb)
    rgb = np.where((diamond_band & ((np.abs(fu - 0.5) + np.abs(fv - 0.5)) < 0.46))[:, :, None], jade, rgb)
    rgb = np.where((diamond_band & ((cu % 2) == 0) & ((np.abs(fu - 0.5) + np.abs(fv - 0.5)) < 0.22))[:, :, None], amber * 0.95, rgb)
    # mottled stained-glass shimmer
    rgb = rgb * (0.78 + 0.44 * n[:, :, None])
    rgb = np.where(lead[:, :, None], lead_col, rgb)
    return _make_blender_image(name, rgb)


def tex_monitor_screen(name, w=512, h=320):
    yy = np.linspace(0.0, 1.0, h)[:, None]
    xx = np.linspace(0.0, 1.0, w)[None, :]
    # Deep subtle blue-gray gradient desktop
    top_col = np.array([0.08, 0.14, 0.24], dtype=np.float32)
    bot_col = np.array([0.03, 0.06, 0.11], dtype=np.float32)
    rgb = np.broadcast_to(bot_col[None, None, :] * (1.0 - yy[:, :, None]) + top_col[None, None, :] * yy[:, :, None], (h, w, 3)).copy()
    # Soft glow radial orb
    r2 = ((xx - 0.58) / 0.35) ** 2 + ((yy - 0.58) / 0.40) ** 2
    rgb += np.exp(-r2 * 1.8)[:, :, None] * np.array([0.06, 0.16, 0.28], dtype=np.float32)
    # Floating subtle app window left
    win1 = (xx > 0.07) & (xx < 0.62) & (yy > 0.20) & (yy < 0.84)
    rgb = np.where(win1[:, :, None], np.array([0.07, 0.10, 0.15]), rgb)
    hdr1 = (xx > 0.07) & (xx < 0.62) & (yy > 0.78) & (yy < 0.84)
    rgb = np.where(hdr1[:, :, None], np.array([0.13, 0.19, 0.28]), rgb)
    # Subtle syntax lines
    for i in range(11):
        ly = 0.72 - i * 0.044
        lw = 0.14 + 0.28 * abs(math.sin(i * 1.7 + 0.4))
        line_mask = (xx > 0.10) & (xx < 0.10 + lw) & (yy > ly) & (yy < ly + 0.015)
        lcol = np.array([0.28, 0.56, 0.78]) if i % 3 == 0 else np.array([0.36, 0.48, 0.58])
        rgb = np.where(line_mask[:, :, None], lcol, rgb)
    # Right chart card
    win2 = (xx > 0.66) & (xx < 0.93) & (yy > 0.34) & (yy < 0.84)
    rgb = np.where(win2[:, :, None], np.array([0.08, 0.12, 0.18]), rgb)
    for b in range(5):
        bx = 0.70 + b * 0.042
        bh = 0.09 + 0.26 * (0.3 + 0.7 * abs(math.sin(b * 1.2 + 0.8)))
        bmask = (xx > bx) & (xx < bx + 0.026) & (yy > 0.39) & (yy < 0.39 + bh)
        rgb = np.where(bmask[:, :, None], np.array([0.22, 0.62, 0.76]), rgb)
    # Taskbar
    tb = yy < 0.075
    rgb = np.where(tb[:, :, None], np.array([0.04, 0.06, 0.10]), rgb)
    dock = (xx > 0.35) & (xx < 0.65) & (yy > 0.018) & (yy < 0.056)
    rgb = np.where(dock[:, :, None], np.array([0.14, 0.22, 0.32]), rgb)
    return _make_blender_image(name, rgb)


def tex_dundie_plate(name, w=256, h=128):
    n = _fbm_2d(h, w, freqs=(4, 18), seed=31)
    rgb = np.array([0.78, 0.61, 0.22], dtype=np.float32)[None, None, :] * (0.90 + 0.18 * n[:, :, None])
    dark = np.array([0.16, 0.10, 0.04], dtype=np.float32)
    # Border frame
    rgb[:8, :] = dark
    rgb[-8:, :] = dark
    rgb[:, :8] = dark
    rgb[:, -8:] = dark
    rgb[12:15, 12:-12] = dark
    rgb[-15:-12, 12:-12] = dark
    _draw_text(rgb, "DUNDIE", 26, 46, 6, dark)
    return _make_blender_image(name, rgb)


def tex_stove_clock(name, w=128, h=64):
    rgb = np.full((h, w, 3), [0.02, 0.03, 0.03], dtype=np.float32)
    glow = np.array([0.35, 0.98, 0.55], dtype=np.float32)
    _draw_text(rgb, "12:45", 10, 15, 4, glow)
    return _make_blender_image(name, rgb)


def tex_jukebox_strips(name, w=256, h=128):
    rgb = np.full((h, w, 3), [0.09, 0.07, 0.06], dtype=np.float32)
    colors = [
        [0.95, 0.90, 0.72],
        [0.92, 0.34, 0.30],
        [0.92, 0.76, 0.32],
        [0.36, 0.80, 0.86],
    ]
    for row in range(4):
        for col in range(3):
            y0 = 10 + row * 28
            x0 = 10 + col * 80
            rgb[y0:y0 + 20, x0:x0 + 70] = colors[(row + col) % len(colors)]
            rgb[y0 + 8:y0 + 12, x0 + 8:x0 + 62] = [0.16, 0.10, 0.08]
    return _make_blender_image(name, rgb)


# ---------------------------------------------------------------------------
# Material library (Blender 5.3 Principled BSDF exact inputs)
# ---------------------------------------------------------------------------

def _rgba(rgb, alpha=1.0):
    return (float(rgb[0]), float(rgb[1]), float(rgb[2]), float(alpha))


def _srgb_to_linear(c):
    out = []
    for ch in c:
        if ch <= 0.04045:
            out.append(ch / 12.92)
        else:
            out.append(((ch + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def make_mat(
    name,
    color=(0.8, 0.8, 0.8),
    metallic=0.0,
    roughness=0.5,
    ior=1.45,
    alpha=1.0,
    emission_color=None,
    emission_strength=0.0,
    coat_weight=0.0,
    sheen_weight=0.0,
    image=None,
    emit_image=None,
    srgb=True,
):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    if nt is None:
        mat.use_nodes = True
        nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    lin = _srgb_to_linear(color) if srgb else color
    bsdf.inputs["Base Color"].default_value = _rgba(lin, 1.0)
    bsdf.inputs["Metallic"].default_value = float(metallic)
    bsdf.inputs["Roughness"].default_value = float(roughness)
    bsdf.inputs["IOR"].default_value = float(ior)
    bsdf.inputs["Alpha"].default_value = float(alpha)

    if emission_color is not None and emission_strength > 0.0:
        elin = _srgb_to_linear(emission_color) if srgb else emission_color
        bsdf.inputs["Emission Color"].default_value = _rgba(elin, 1.0)
        bsdf.inputs["Emission Strength"].default_value = float(emission_strength)

    if coat_weight > 0.0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = float(coat_weight)
    if sheen_weight > 0.0 and "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = float(sheen_weight)

    if image is not None:
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = image
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
        if emit_image == "same":
            nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = float(max(emission_strength, 0.5))

    return mat


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


# ---------------------------------------------------------------------------
# Mesh / BMesh geometry toolkit
# ---------------------------------------------------------------------------

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_obj(name, bm, mat=None, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    return obj


def add_bevel(obj, width=0.008, segments=2, angle_deg=32.0):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = float(width)
    mod.segments = int(segments)
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(angle_deg)
    mod.clamp_overlap = True
    mod.use_clamp_overlap = True
    return mod


def add_subsurf(obj, levels=1):
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = int(levels)
    mod.render_levels = int(levels)
    return mod


def apply_bevel_bm(bm, width=0.006, segments=2, angle_deg=32.0):
    ang = math.radians(angle_deg)
    edges = [
        e for e in bm.edges
        if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > ang
    ]
    if edges:
        bmesh.ops.bevel(
            bm,
            geom=edges,
            offset=float(width),
            segments=int(segments),
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )


def box_obj(name, size, center=(0, 0, 0), mat=None, bevel=0.006, segments=2, rot=(0, 0, 0), smooth=True):
    bm = bmesh.new()
    sx, sy, sz = size
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((sx, sy, sz, 1.0)))
    if bevel > 0.0:
        max_b = min(sx, sy, sz) * 0.42
        apply_bevel_bm(bm, width=min(bevel, max_b), segments=segments, angle_deg=40.0)
    xf = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    return create_obj(name, bm, mat, smooth=smooth)


def cyl_obj(
    name, r1, r2, depth, center=(0, 0, 0), mat=None, segs=28, bevel=0.003,
    bevel_segs=2, rot=(0, 0, 0), cap_ends=True, smooth=True
):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=cap_ends,
        cap_tris=False,
        segments=segs,
        radius1=float(r1),
        radius2=float(r2),
        depth=float(depth),
    )
    if bevel > 0.0 and cap_ends:
        max_b = min(max(r1, r2, 0.002), depth) * 0.35
        apply_bevel_bm(bm, width=min(bevel, max_b), segments=bevel_segs, angle_deg=42.0)
    xf = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    return create_obj(name, bm, mat, smooth=smooth)


def sphere_obj(name, radius, center=(0, 0, 0), mat=None, segs=24, rings=14, scale=(1, 1, 1), rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=float(radius))
    sm = Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    xf = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4() @ sm
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    return create_obj(name, bm, mat, smooth=True)


def lathe_obj(name, profile_rz, segments=32, mat=None, center=(0, 0, 0), rot=(0, 0, 0),
              close_bottom=False, close_top=False, smooth=True):
    """Spin a list of (radius, z) points around the Z axis cleanly."""
    bm = bmesh.new()
    rings = []
    eps = 1e-5
    for r, z in profile_rz:
        rr = max(float(r), eps)
        ring = []
        for i in range(segments):
            ang = math.tau * i / segments
            v = bm.verts.new((rr * math.cos(ang), rr * math.sin(ang), float(z)))
            ring.append(v)
        rings.append(ring)

    for j in range(len(rings) - 1):
        r0 = rings[j]
        r1 = rings[j + 1]
        for i in range(segments):
            ni = (i + 1) % segments
            try:
                bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
            except ValueError:
                pass

    if close_bottom and len(rings) > 0:
        c = bm.verts.new((0.0, 0.0, float(profile_rz[0][1])))
        r0 = rings[0]
        for i in range(segments):
            ni = (i + 1) % segments
            try:
                bm.faces.new((c, r0[ni], r0[i]))
            except ValueError:
                pass

    if close_top and len(rings) > 0:
        c = bm.verts.new((0.0, 0.0, float(profile_rz[-1][1])))
        rt = rings[-1]
        for i in range(segments):
            ni = (i + 1) % segments
            try:
                bm.faces.new((c, rt[i], rt[ni]))
            except ValueError:
                pass

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    xf = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    return create_obj(name, bm, mat, smooth=smooth)


def _parallel_frames(pts):
    """Compute twist-free parallel transport frames (T, N, B) along polyline pts."""
    n = len(pts)
    vecs = [Vector(p) for p in pts]
    tangents = []
    for i in range(n):
        if i == 0:
            t = vecs[1] - vecs[0]
        elif i == n - 1:
            t = vecs[-1] - vecs[-2]
        else:
            t = vecs[i + 1] - vecs[i - 1]
        if t.length < 1e-8:
            t = Vector((0, 0, 1))
        else:
            t.normalize()
        tangents.append(t)

    t0 = tangents[0]
    ref = Vector((0, 0, 1)) if abs(t0.z) < 0.85 else Vector((1, 0, 0))
    n0 = t0.cross(ref).normalized()
    b0 = t0.cross(n0).normalized()

    normals = [n0]
    binormals = [b0]
    for i in range(1, n):
        t_prev = tangents[i - 1]
        t_curr = tangents[i]
        axis = t_prev.cross(t_curr)
        sin_a = axis.length
        cos_a = max(-1.0, min(1.0, t_prev.dot(t_curr)))
        if sin_a > 1e-6:
            axis.normalize()
            ang = math.atan2(sin_a, cos_a)
            rot_m = Matrix.Rotation(ang, 3, axis)
            nc = (rot_m @ normals[-1]).normalized()
        else:
            nc = normals[-1].copy()
        bc = t_curr.cross(nc).normalized()
        nc = bc.cross(t_curr).normalized()
        normals.append(nc)
        binormals.append(bc)
    return vecs, tangents, normals, binormals


def tube_obj(name, pts, radii, sides=16, mat=None, closed=False, cap_ends=True, scale_b=1.0, smooth=True):
    """Sweep a circular/elliptical tube along points using parallel transport frames."""
    if isinstance(radii, (int, float)):
        r_list = [float(radii)] * len(pts)
    else:
        r_list = [float(r) for r in radii]

    vecs, _, normals, binormals = _parallel_frames(pts)
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(vecs):
        r = r_list[i]
        n = normals[i]
        b = binormals[i]
        ring = []
        for s in range(sides):
            ang = math.tau * s / sides
            offset = n * (r * math.cos(ang)) + b * (r * scale_b * math.sin(ang))
            ring.append(bm.verts.new(p + offset))
        rings.append(ring)

    ring_count = len(rings)
    edge_loops = ring_count if closed else ring_count - 1
    for i in range(edge_loops):
        r0 = rings[i]
        r1 = rings[(i + 1) % ring_count]
        for s in range(sides):
            ns = (s + 1) % sides
            try:
                bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))
            except ValueError:
                pass

    if not closed and cap_ends:
        try:
            bm.faces.new(list(reversed(rings[0])))
        except ValueError:
            pass
        try:
            bm.faces.new(rings[-1])
        except ValueError:
            pass

    return create_obj(name, bm, mat, smooth=smooth)


def torus_obj(name, major_r, minor_r, center=(0, 0, 0), mat=None, maj_seg=36, min_seg=14,
              rot=(0, 0, 0), arc=math.tau):
    closed = abs(arc - math.tau) < 1e-4
    cnt = maj_seg if closed else maj_seg + 1
    pts = []
    for i in range(cnt):
        ang = arc * (i / maj_seg)
        pts.append((major_r * math.cos(ang), major_r * math.sin(ang), 0.0))
    xf = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    pts_x = [xf @ Vector(p) for p in pts]
    return tube_obj(name, pts_x, minor_r, sides=min_seg, mat=mat, closed=closed, cap_ends=not closed)


def ribbon_obj(name, pts, widths, thicks, mat=None, smooth=True):
    """Sweep a chamfered flat-oval ribbon along pts (great for DNA strands)."""
    vecs, _, normals, binormals = _parallel_frames(pts)
    bm = bmesh.new()
    sides = 8
    rings = []
    for i, p in enumerate(vecs):
        hw = widths[i] * 0.5 if isinstance(widths, (list, tuple)) else widths * 0.5
        ht = thicks[i] * 0.5 if isinstance(thicks, (list, tuple)) else thicks * 0.5
        n = normals[i]
        b = binormals[i]
        ring = []
        for s in range(sides):
            ang = math.tau * s / sides
            cx = math.cos(ang)
            sy = math.sin(ang)
            # Superellipse rounded rectangle feel
            ox = math.copysign(abs(cx) ** 0.72, cx) * hw
            oy = math.copysign(abs(sy) ** 0.72, sy) * ht
            ring.append(bm.verts.new(p + n * ox + b * oy))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(sides):
            ns = (s + 1) % sides
            bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return create_obj(name, bm, mat, smooth=smooth)


def pillow_obj(name, size, center=(0, 0, 0), mat=None, pinch=0.22, crown=0.18,
               rot=(0, 0, 0), nx=8, ny=8, nz=3, bevel_edge=True):
    """Sculpted plump cushion/pillow with soft crown dome and pinched seam waist."""
    sx, sy, sz = size
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=max(nx, ny), use_grid_fill=True)

    for v in bm.verts:
        # Normalized [-1, 1] cube coords
        ux = v.co.x * 2.0
        uy = v.co.y * 2.0
        uz = v.co.z * 2.0
        # Soft pillow puffiness
        edge_xy = (1.0 - ux * ux * 0.65) * (1.0 - uy * uy * 0.65)
        bulge_z = 1.0 + crown * edge_xy
        # Pinch near equatorial seam
        seam_factor = 1.0 - pinch * (1.0 - abs(uz)) * (ux * ux + uy * uy) * 0.45
        # Round corners softly
        r_round = 1.0 - 0.14 * (ux * ux * uy * uy)
        v.co.x = ux * 0.5 * sx * seam_factor * r_round
        v.co.y = uy * 0.5 * sy * seam_factor * r_round
        v.co.z = uz * 0.5 * sz * bulge_z * (0.45 + 0.55 * (1.0 - 0.42 * (ux ** 4 + uy ** 4) * 0.5))

    xf = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    obj = create_obj(name, bm, mat, smooth=True)
    add_subsurf(obj, 1)
    return obj


def extrude_profile_2d(name, profile_xy, depth, center=(0, 0, 0), mat=None, rot=(0, 0, 0), bevel=0.004, segments=2):
    """Extrude a closed 2D polygon along Z (centered around z=0 before transform)."""
    bm = bmesh.new()
    bot = [bm.verts.new((float(x), float(y), -depth * 0.5)) for x, y in profile_xy]
    top = [bm.verts.new((float(x), float(y), depth * 0.5)) for x, y in profile_xy]
    n = len(profile_xy)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((bot[i], bot[ni], top[ni], top[i]))
    bm.faces.new(list(reversed(bot)))
    bm.faces.new(top)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]) if False else None
    if bevel > 0.0:
        apply_bevel_bm(bm, width=bevel, segments=segments, angle_deg=35.0)
    xf = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    return create_obj(name, bm, mat, smooth=True)


def bezier_pts(p0, p1, p2, p3, steps=20):
    p0, p1, p2, p3 = Vector(p0), Vector(p1), Vector(p2), Vector(p3)
    out = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1.0 - t
        p = (mt ** 3) * p0 + 3 * (mt ** 2) * t * p1 + 3 * mt * (t ** 2) * p2 + (t ** 3) * p3
        out.append(p)
    return out


# ---------------------------------------------------------------------------
# Pure-BMesh Tri-Planar Box UV projection + Transform Finalizer + GLB Export
# ---------------------------------------------------------------------------

def apply_box_uv(obj, uv_scale=1.0):
    mesh = obj.data
    if not mesh.polygons:
        return
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    # Decide cylindrical/spherical UVs if material asks for full wrap (e.g. tiffany dome)
    mat_name = obj.data.materials[0].name if obj.data.materials and obj.data.materials[0] else ""
    if mat_name in ("Tiffany_Glass", "Monitor_Screen", "Dundie_Plate", "Stove_Clock", "Jukebox_Strips"):
        # Compute local bbox for clean planar/cylindrical mapping
        xs = [v.co.x for v in verts]
        ys = [v.co.y for v in verts]
        zs = [v.co.z for v in verts]
        mnx, mxx = min(xs), max(xs)
        mny, mxy = min(ys), max(ys)
        mnz, mxz = min(zs), max(zs)
        dx = max(mxx - mnx, 1e-5)
        dz = max(mxz - mnz, 1e-5)
        if mat_name == "Tiffany_Glass":
            for poly in mesh.polygons:
                for li in poly.loop_indices:
                    co = verts[mesh.loops[li].vertex_index].co
                    ang = math.atan2(co.y, co.x)
                    u = (ang + math.pi) / math.tau
                    v = (co.z - mnz) / dz
                    uv_layer[li].uv = (u, v)
            return
        # Front-facing (-Y) planar projection for screens, plaques, clocks, strips
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                co = verts[mesh.loops[li].vertex_index].co
                u = (co.x - mnx) / dx
                v = (co.z - mnz) / dz
                uv_layer[li].uv = (u, v)
        return

    for poly in mesh.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            co = verts[mesh.loops[li].vertex_index].co
            if az >= ax and az >= ay:
                uv_layer[li].uv = (co.x * uv_scale, co.y * uv_scale)
            elif ax >= ay:
                uv_layer[li].uv = (co.y * uv_scale, co.z * uv_scale)
            else:
                uv_layer[li].uv = (co.x * uv_scale, co.z * uv_scale)


def finalize_and_export(objs, filename, target_dims=None, exact_scale_axis=None, uv_scale=1.5):
    """Apply modifiers, normalize centered X=0, Y=0, min_z=0, apply transforms, UV map, export GLB."""
    os.makedirs(OUT_DIR, exist_ok=True)
    objs = [o for o in objs if o is not None and o.type == "MESH"]
    depsgraph = bpy.context.evaluated_depsgraph_get()

    # Bake modifiers into clean meshes
    baked = []
    for o in objs:
        # Ensure single-user mesh
        if o.data.users > 1:
            o.data = o.data.copy()
        ev = o.evaluated_get(depsgraph)
        new_mesh = bpy.data.meshes.new_from_object(ev)
        new_mesh.polygons.foreach_set("use_smooth", [True] * len(new_mesh.polygons))
        # Preserve material slots
        mats = list(o.data.materials)
        old_mesh = o.data
        o.modifiers.clear()
        o.data = new_mesh
        o.data.materials.clear()
        for m in mats:
            o.data.materials.append(m)
        if old_mesh.users == 0:
            bpy.data.meshes.remove(old_mesh)
        baked.append(o)

    # First bake world transform into mesh vertices
    for o in baked:
        mw = o.matrix_world.copy()
        o.data.transform(mw)
        o.matrix_world = Matrix.Identity(4)

    # Compute combined bounds
    def get_bounds(items):
        mn = Vector((1e9, 1e9, 1e9))
        mx = Vector((-1e9, -1e9, -1e9))
        for o in items:
            for v in o.data.vertices:
                c = v.co
                if c.x < mn.x: mn.x = c.x
                if c.y < mn.y: mn.y = c.y
                if c.z < mn.z: mn.z = c.z
                if c.x > mx.x: mx.x = c.x
                if c.y > mx.y: mx.y = c.y
                if c.z > mx.z: mx.z = c.z
        return mn, mx

    mn, mx = get_bounds(baked)
    size = mx - mn

    # Optional uniform scale to hit exact height or largest spec dimension
    if target_dims is not None and exact_scale_axis is not None:
        idx = {"x": 0, "y": 1, "z": 2}[exact_scale_axis]
        if size[idx] > 1e-5:
            sf = target_dims[idx] / size[idx]
            sm = Matrix.Diagonal((sf, sf, sf, 1.0))
            for o in baked:
                o.data.transform(sm)
            mn, mx = get_bounds(baked)
            size = mx - mn

    # Translate to center X=0, Y=0, min_z=0
    cx = 0.5 * (mn.x + mx.x)
    cy = 0.5 * (mn.y + mx.y)
    shift = Vector((-cx, -cy, -mn.z))
    tm = Matrix.Translation(shift)
    for o in baked:
        o.data.transform(tm)
        # Re-verify normals & UV project cleanly
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        apply_box_uv(o, uv_scale=uv_scale)
        o.data.update()

    # Apply transforms explicitly via operator as required
    bpy.ops.object.select_all(action="DESELECT")
    for o in baked:
        o.select_set(True)
    bpy.context.view_layer.objects.active = baked[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    mn2, mx2 = get_bounds(baked)
    final_sz = mx2 - mn2
    verts_total = sum(len(o.data.vertices) for o in baked)
    tris_total = sum(sum(max(len(p.vertices) - 2, 0) for p in o.data.polygons) for o in baked)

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
    fsize = os.path.getsize(out_path)
    print(
        f"[OK] {filename:22s} | {final_sz.x:.3f}x{final_sz.y:.3f}x{final_sz.z:.3f} m "
        f"| minZ={mn2.z:+.5f} | v={verts_total:6d} t={tris_total:6d} | {fsize:8d} B"
    )
    return out_path, final_sz, fsize


# ---------------------------------------------------------------------------
# 26 HERO ASSET BUILDERS
# ---------------------------------------------------------------------------

def build_tufted_sofa():
    """1. tufted_sofa.glb — 2.20m W x 0.92m D x 0.85m H plush neutral cream sofa."""
    objs = []
    fab_img = tex_fabric("Sofa_Fabric_Tex", hex_rgb("#f5ecdb"), contrast=0.045, seed=11)
    m_uphol = make_mat("Sofa_Upholstery", hex_rgb("#f5ecdb"), roughness=0.88, sheen_weight=0.35, image=fab_img)
    m_pillow = make_mat("Sofa_Pillow_Fabric", hex_rgb("#e5d9c3"), roughness=0.90, sheen_weight=0.35)
    m_button = make_mat("Sofa_Button", hex_rgb("#dacdb5"), roughness=0.72)
    wood_img = tex_wood("Walnut_Dark_Tex", hex_rgb("#5a3b28"), hex_rgb("#2c1a10"), seed=4)
    m_wood = make_mat("Sofa_Wood", hex_rgb("#422a1b"), roughness=0.44, image=wood_img)
    m_brass = make_mat("Brass_Ferrule", hex_rgb("#b99242"), metallic=0.90, roughness=0.28)

    # 4 turned wood legs (Z = 0 .. 0.145)
    leg_prof = [
        (0.017, 0.000), (0.020, 0.016), (0.021, 0.026), (0.018, 0.036),
        (0.026, 0.068), (0.024, 0.088), (0.032, 0.112), (0.033, 0.145),
    ]
    for sx in (-0.94, 0.94):
        for sy in (-0.34, 0.34):
            objs.append(lathe_obj(f"Sofa_Wood_Leg_{sx:+.1f}_{sy:+.1f}", leg_prof, 20, m_wood,
                                  center=(sx, sy, 0.0), close_bottom=True, close_top=True))
            objs.append(cyl_obj(f"Sofa_Brass_Cup_{sx:+.1f}_{sy:+.1f}", 0.0175, 0.0195, 0.022,
                                center=(sx, sy, 0.011), mat=m_brass, segs=20, bevel=0.002))

    # Upholstered base deck apron (Z = 0.135 .. 0.31)
    objs.append(box_obj("Sofa_Upholstery_Base", (2.06, 0.86, 0.175), center=(0, 0.01, 0.222), mat=m_uphol, bevel=0.026, segments=3))
    # Front base welt piping trim
    objs.append(tube_obj("Sofa_Upholstery_PipingBot", [(-1.01, -0.415, 0.145), (1.01, -0.415, 0.145)], 0.009, 10, m_button))
    objs.append(tube_obj("Sofa_Upholstery_PipingMid", [(-0.88, -0.418, 0.305), (0.88, -0.418, 0.305)], 0.009, 10, m_button))

    # 3 plump seat cushions (Z = 0.30 .. 0.455)
    for i, cx in enumerate((-0.57, 0.0, 0.57)):
        c = pillow_obj(f"Sofa_Upholstery_Seat_{i}", (0.565, 0.67, 0.155),
                       center=(cx, -0.09, 0.382), mat=m_uphol, pinch=0.14, crown=0.14, nx=5, ny=5)
        objs.append(c)

    # Rolled/beveled left & right armrests (total width ~2.20m)
    for side in (-1, 1):
        ax = side * 0.96
        objs.append(box_obj(f"Sofa_Upholstery_ArmCore_{side}", (0.20, 0.85, 0.34),
                            center=(ax, 0.02, 0.45), mat=m_uphol, bevel=0.036, segments=3))
        # Rolled top bolster cylinder overhanging gracefully outward
        objs.append(cyl_obj(f"Sofa_Upholstery_ArmRoll_{side}", 0.135, 0.135, 0.87,
                            center=(side * 0.975, 0.02, 0.62), mat=m_uphol, segs=26, bevel=0.032,
                            rot=(math.pi / 2, 0, 0)))
        # Circular front arm pleat trim ring
        objs.append(torus_obj(f"Sofa_Upholstery_ArmTrim_{side}", 0.122, 0.010,
                              center=(side * 0.975, -0.412, 0.62), mat=m_button, maj_seg=28, min_seg=10,
                              rot=(math.pi / 2, 0, 0)))

    # Tall plush backrest shell (reclined subtly back, Z = 0.28 .. 0.85)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=14, use_grid_fill=True)
    # Diamond tuft centers on front (-Y) face
    tuft_pts = []
    for row_z, xs in [
        (0.565, [-0.66, -0.44, -0.22, 0.0, 0.22, 0.44, 0.66]),
        (0.700, [-0.55, -0.33, -0.11, 0.11, 0.33, 0.55]),
    ]:
        for tx in xs:
            tuft_pts.append((tx, row_z))

    bw, bd, bh = 1.98, 0.23, 0.55
    cz_back = 0.565
    for v in bm.verts:
        x = v.co.x * bw
        y = v.co.y * bd
        z = cz_back + v.co.z * bh
        # Gentle recline backward as z rises
        t_h = (z - 0.29) / bh
        y += t_h * 0.085
        # Soft crown bulge along top & rounded silhouette
        x_norm = abs(x) / (bw * 0.5)
        if v.co.z > 0.35:
            z -= 0.032 * (x_norm ** 2.2)
        if v.co.y < -0.2:
            # Front pillow puffing + diamond dimples
            dimple = 0.0
            for tx, tz in tuft_pts:
                dx = (x - tx) / 0.115
                dz = (z - tz) / 0.095
                d2 = dx * dx + dz * dz
                if d2 < 2.2:
                    dimple += 0.036 * math.exp(-d2 * 2.2)
            # Soft quilted puff between dimples
            puff = 0.022 * math.sin(max(0.0, min(1.0, t_h)) * math.pi)
            y -= puff - dimple
        # Soft roll at corners
        if abs(v.co.y) > 0.4:
            edge_drop = 0.04 * (x_norm ** 3)
            y += (-edge_drop if v.co.y > 0 else edge_drop)
        v.co = Vector((x, y + 0.30, z))

    back_obj = create_obj("Sofa_Upholstery_Backrest", bm, m_uphol, smooth=True)
    add_subsurf(back_obj, 1)
    objs.append(back_obj)

    # Tufted buttons nestled neatly in dimples
    for idx, (tx, tz) in enumerate(tuft_pts):
        t_h = (tz - 0.29) / bh
        ty = 0.30 - bd * 0.5 + t_h * 0.085 + 0.015
        objs.append(sphere_obj(f"Sofa_Button_{idx}", 0.014, center=(tx, ty, tz),
                               mat=m_button, segs=12, rings=8, scale=(1.0, 0.55, 1.0)))

    # 2 side throw pillows tucked casually into sofa corners
    for side in (-1, 1):
        objs.append(pillow_obj(
            f"Sofa_Pillow_{side}", (0.37, 0.13, 0.36),
            center=(side * 0.72, 0.05, 0.59),
            mat=m_pillow, pinch=0.28, crown=0.22,
            rot=(math.radians(-16), math.radians(side * 14), math.radians(-side * 24)),
        ))

    return finalize_and_export(objs, "tufted_sofa.glb", target_dims=(2.20, 0.92, 0.85), exact_scale_axis="x", uv_scale=1.6)


def build_armchair():
    """2. armchair.glb — 0.88m W x 0.86m D x 0.88m H cozy mid-century/club armchair."""
    objs = []
    fab = tex_fabric("Armchair_Fabric_Tex", hex_rgb("#b0744d"), contrast=0.06, seed=21)
    m_fab = make_mat("Armchair_Fabric", hex_rgb("#b0744d"), roughness=0.86, sheen_weight=0.35, image=fab)
    wood_img = tex_wood("MidCentury_Walnut_Tex", hex_rgb("#6e4429"), hex_rgb("#351e10"), seed=13)
    m_wood = make_mat("Armchair_Wood", hex_rgb("#54331d"), roughness=0.40, coat_weight=0.15, image=wood_img)
    m_brass = make_mat("Brass_Ferrule", hex_rgb("#b99242"), metallic=0.90, roughness=0.28)
    m_piping = make_mat("Armchair_Piping", hex_rgb("#96613e"), roughness=0.84)

    # 4 splayed tapered mid-century wood legs with brass tips
    leg_cfg = [
        (-0.34, -0.31, math.radians(-9), math.radians(-8)),
        (0.34, -0.31, math.radians(-9), math.radians(8)),
        (-0.34, 0.30, math.radians(10), math.radians(-8)),
        (0.34, 0.30, math.radians(10), math.radians(8)),
    ]
    for i, (lx, ly, rx, ry) in enumerate(leg_cfg):
        objs.append(cyl_obj(f"Armchair_Wood_Leg_{i}", 0.015, 0.029, 0.255,
                            center=(lx, ly, 0.125), mat=m_wood, segs=18, bevel=0.002, rot=(rx, ry, 0)))
        objs.append(cyl_obj(f"Armchair_Brass_Tip_{i}", 0.0155, 0.0175, 0.032,
                            center=(lx + math.sin(ry) * -0.108, ly + math.sin(rx) * 0.108, 0.016),
                            mat=m_brass, segs=18, bevel=0.001, rot=(rx, ry, 0)))

    # Sculpted walnut frame rails & side armrests
    objs.append(box_obj("Armchair_Wood_DeckFront", (0.72, 0.055, 0.065), center=(0, -0.32, 0.265), mat=m_wood, bevel=0.010))
    objs.append(box_obj("Armchair_Wood_DeckBack", (0.72, 0.055, 0.065), center=(0, 0.29, 0.250), mat=m_wood, bevel=0.010))
    for side in (-1, 1):
        objs.append(box_obj(f"Armchair_Wood_SideRail_{side}", (0.048, 0.65, 0.068),
                            center=(side * 0.37, -0.015, 0.26), mat=m_wood, bevel=0.010))
        # Swept front arm support post
        objs.append(tube_obj(f"Armchair_Wood_PostF_{side}",
                             [(side * 0.37, -0.28, 0.25), (side * 0.39, -0.33, 0.42), (side * 0.40, -0.32, 0.56)],
                             [0.028, 0.025, 0.024], sides=14, mat=m_wood, scale_b=0.75))
        # Swept rear arm support post
        objs.append(tube_obj(f"Armchair_Wood_PostR_{side}",
                             [(side * 0.37, 0.28, 0.24), (side * 0.39, 0.31, 0.45), (side * 0.40, 0.33, 0.58)],
                             [0.028, 0.026, 0.023], sides=14, mat=m_wood, scale_b=0.75))
        # Sculpted wooden paddle armrest curving back
        objs.append(tube_obj(f"Armchair_Wood_ArmTop_{side}",
                             [(side * 0.40, -0.36, 0.565), (side * 0.41, -0.10, 0.592), (side * 0.405, 0.16, 0.590), (side * 0.39, 0.34, 0.578)],
                             [0.036, 0.042, 0.040, 0.030], sides=16, mat=m_wood, scale_b=0.45))
        # Side padded upholstery panel / bolster
        objs.append(box_obj(f"Armchair_Fabric_SidePanel_{side}", (0.068, 0.61, 0.22),
                            center=(side * 0.365, 0.0, 0.44), mat=m_fab, bevel=0.022, segments=3))

    # Upholstered seat base pan
    objs.append(box_obj("Armchair_Fabric_Deck", (0.68, 0.64, 0.065), center=(0, -0.01, 0.295), mat=m_fab, bevel=0.015))
    # Plump tilted seat cushion
    objs.append(pillow_obj("Armchair_Fabric_Seat", (0.68, 0.64, 0.155),
                           center=(0, -0.045, 0.388), mat=m_fab, pinch=0.14, crown=0.17,
                           rot=(math.radians(4.5), 0, 0)))
    # Thick reclined backrest cushion
    objs.append(pillow_obj("Armchair_Fabric_Back", (0.69, 0.16, 0.54),
                           center=(0, 0.275, 0.625), mat=m_fab, pinch=0.15, crown=0.18,
                           rot=(math.radians(-16), 0, 0)))
    # Twin horizontal button tufts on backrest
    for bx in (-0.16, 0.16):
        objs.append(sphere_obj(f"Armchair_Button_{bx:+.2f}", 0.016,
                               center=(bx, 0.190, 0.625), mat=m_piping, segs=12, rings=8,
                               scale=(1.0, 0.55, 1.0), rot=(math.radians(-16), 0, 0)))

    return finalize_and_export(objs, "armchair.glb", target_dims=(0.88, 0.86, 0.88), exact_scale_axis="z", uv_scale=2.0)


def build_office_chair():
    """3. office_chair.glb — 0.62m W x 0.60m D x 1.02m H ergonomic mesh/fabric task chair."""
    objs = []
    m_nylon = make_mat("Office_Nylon", hex_rgb("#1c1f24"), roughness=0.46)
    m_mesh = make_mat("Office_Mesh", hex_rgb("#2c323b"), roughness=0.78, sheen_weight=0.25)
    m_chrome = make_mat("Chrome_Polished", hex_rgb("#d2d7dd"), metallic=0.96, roughness=0.15)
    m_pad = make_mat("Office_ArmPad", hex_rgb("#22262c"), roughness=0.60)

    # 5-star curved caster base
    hub_z = 0.095
    objs.append(cyl_obj("Office_BaseHub", 0.044, 0.036, 0.075, center=(0, 0, hub_z), mat=m_nylon, segs=24, bevel=0.004))
    for i in range(5):
        ang = math.tau * i / 5.0 - math.pi / 2.0
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [
            (ca * 0.030, sa * 0.030, hub_z + 0.012),
            (ca * 0.160, sa * 0.160, hub_z - 0.008),
            (ca * 0.275, sa * 0.275, 0.068),
        ]
        objs.append(tube_obj(f"Office_Leg_{i}", pts, [0.022, 0.018, 0.014], sides=10, mat=m_nylon, scale_b=1.3))
        # Caster stem + fork hood + twin wheels resting at Z=0
        cx, cy = ca * 0.275, sa * 0.275
        objs.append(cyl_obj(f"Office_CasterStem_{i}", 0.008, 0.008, 0.032, center=(cx, cy, 0.056), mat=m_chrome, segs=12, bevel=0.001))
        for side in (-1, 1):
            tx, ty = -sa * side * 0.015, ca * side * 0.015
            objs.append(cyl_obj(f"Office_Wheel_{i}_{side}", 0.026, 0.026, 0.013,
                                center=(cx + tx, cy + ty, 0.026), mat=m_nylon, segs=20, bevel=0.003,
                                rot=(math.pi / 2, 0, ang)))
        objs.append(cyl_obj(f"Office_WheelAxle_{i}", 0.006, 0.006, 0.044,
                            center=(cx, cy, 0.026), mat=m_chrome, segs=10, bevel=0.001,
                            rot=(math.pi / 2, 0, ang)))

    # Telescoping chrome gas cylinder + skirt
    objs.append(cyl_obj("Office_GasOuter", 0.026, 0.024, 0.18, center=(0, 0, 0.195), mat=m_nylon, segs=24, bevel=0.003))
    objs.append(cyl_obj("Office_GasChrome", 0.015, 0.015, 0.22, center=(0, 0, 0.34), mat=m_chrome, segs=24, bevel=0.001))

    # Under-seat mechanism box + height paddle lever + tension knob
    objs.append(box_obj("Office_MechBox", (0.20, 0.24, 0.068), center=(0, 0.01, 0.435), mat=m_nylon, bevel=0.012))
    objs.append(cyl_obj("Office_TiltKnob", 0.022, 0.024, 0.048, center=(0, -0.075, 0.39), mat=m_nylon, segs=16, bevel=0.003))
    objs.append(tube_obj("Office_Lever", [(0.08, 0.0, 0.43), (0.21, -0.02, 0.425)], 0.006, 8, m_chrome))
    objs.append(box_obj("Office_LeverPaddle", (0.065, 0.036, 0.010), center=(0.23, -0.02, 0.425), mat=m_nylon, bevel=0.003))

    # Contoured waterfall seat cushion
    objs.append(pillow_obj("Office_Seat", (0.50, 0.48, 0.078), center=(0, -0.02, 0.495),
                           mat=m_mesh, pinch=0.18, crown=0.08, nx=7, ny=7))
    objs.append(box_obj("Office_SeatShell", (0.45, 0.43, 0.028), center=(0, -0.01, 0.455), mat=m_nylon, bevel=0.012))

    # T-shaped armrests with soft curved pads
    for side in (-1, 1):
        pts = [
            (side * 0.14, 0.0, 0.445),
            (side * 0.275, 0.0, 0.455),
            (side * 0.285, 0.0, 0.655),
        ]
        objs.append(tube_obj(f"Office_ArmPost_{side}", pts, [0.018, 0.018, 0.016], sides=10, mat=m_nylon, scale_b=1.45))
        objs.append(box_obj(f"Office_ArmPad_{side}", (0.078, 0.25, 0.026), center=(side * 0.285, -0.03, 0.672),
                            mat=m_pad, bevel=0.010, segments=3))

    # Curved Y-spine back bracket rising to lumbar bar
    spine_pts = [
        (0.0, 0.11, 0.445),
        (0.0, 0.235, 0.480),
        (0.0, 0.255, 0.640),
        (0.0, 0.280, 0.820),
    ]
    objs.append(tube_obj("Office_Spine", spine_pts, [0.026, 0.024, 0.022, 0.018], sides=12, mat=m_nylon, scale_b=0.55))

    # Curved ergonomic lumbar mesh backrest + perimeter frame
    bm = bmesh.new()
    nx, nz = 12, 14
    verts_grid = []
    for j in range(nz + 1):
        tz = j / nz
        z = 0.54 + tz * 0.47
        # Lumbar curve in Y (forward push around tz=0.35, slight recline up top)
        curve_y = 0.22 - 0.036 * math.sin(tz * math.pi * 1.15) + tz * 0.075
        half_w = 0.225 - 0.025 * (tz - 0.45) ** 2 - 0.020 * (tz ** 3)
        row = []
        for i in range(nx + 1):
            tx = (i / nx) * 2.0 - 1.0
            x = tx * half_w
            wrap_y = -0.030 * (tx * tx)
            row.append(bm.verts.new((x, curve_y + wrap_y, z)))
        verts_grid.append(row)
    for j in range(nz):
        for i in range(nx):
            bm.faces.new((verts_grid[j][i], verts_grid[j][i + 1], verts_grid[j + 1][i + 1], verts_grid[j + 1][i]))
    # Perimeter curved rim tube enclosing mesh back (capture coords before bm is freed!)
    frame_pts = (
        [verts_grid[0][i].co.copy() for i in range(nx + 1)]
        + [verts_grid[j][nx].co.copy() for j in range(1, nz + 1)]
        + [verts_grid[nz][i].co.copy() for i in range(nx - 1, -1, -1)]
        + [verts_grid[j][0].co.copy() for j in range(nz - 1, -1, -1)]
    )
    back_obj = create_obj("Office_BackMesh", bm, m_mesh, smooth=True)
    sol = back_obj.modifiers.new("Solid", "SOLIDIFY")
    sol.thickness = 0.016
    sol.offset = 0.0
    objs.append(back_obj)
    objs.append(tube_obj("Office_BackFrame", frame_pts, 0.015, sides=10, mat=m_nylon, closed=True))
    # Adjustable lumbar bar pad
    objs.append(box_obj("Office_LumbarBar", (0.36, 0.028, 0.068), center=(0, 0.238, 0.675), mat=m_nylon, bevel=0.012))

    return finalize_and_export(objs, "office_chair.glb", target_dims=(0.62, 0.60, 1.02), exact_scale_axis="z", uv_scale=3.0)


def build_exec_chair():
    """4. exec_chair.glb — 0.68m W x 0.68m D x 1.24m H luxury tufted dark leather executive chair."""
    objs = []
    m_leather = make_mat("Exec_Leather", hex_rgb("#1c1715"), roughness=0.36, coat_weight=0.28)
    m_steel = make_mat("Brushed_Steel", hex_rgb("#bbc2ca"), metallic=0.92, roughness=0.24)
    m_dark = make_mat("Exec_DarkMetal", hex_rgb("#16181c"), metallic=0.45, roughness=0.42)

    # Brushed steel 5-star base
    hub_z = 0.105
    objs.append(cyl_obj("Exec_Hub", 0.048, 0.038, 0.080, center=(0, 0, hub_z), mat=m_steel, segs=24, bevel=0.005))
    for i in range(5):
        ang = math.tau * i / 5.0 - math.pi / 2.0
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [
            (ca * 0.032, sa * 0.032, hub_z + 0.015),
            (ca * 0.175, sa * 0.175, hub_z - 0.006),
            (ca * 0.305, sa * 0.305, 0.072),
        ]
        objs.append(tube_obj(f"Exec_Leg_{i}", pts, [0.024, 0.020, 0.015], sides=12, mat=m_steel, scale_b=1.25))
        cx, cy = ca * 0.305, sa * 0.305
        objs.append(cyl_obj(f"Exec_Stem_{i}", 0.009, 0.009, 0.034, center=(cx, cy, 0.058), mat=m_steel, segs=12, bevel=0.001))
        for side in (-1, 1):
            tx, ty = -sa * side * 0.016, ca * side * 0.016
            objs.append(cyl_obj(f"Exec_Wheel_{i}_{side}", 0.028, 0.028, 0.014,
                                center=(cx + tx, cy + ty, 0.028), mat=m_dark, segs=20, bevel=0.003,
                                rot=(math.pi / 2, 0, ang)))
        objs.append(cyl_obj(f"Exec_HubCap_{i}", 0.014, 0.014, 0.044,
                            center=(cx, cy, 0.028), mat=m_steel, segs=14, bevel=0.002,
                            rot=(math.pi / 2, 0, ang)))

    # Gas lift & heavy mechanism box
    objs.append(cyl_obj("Exec_GasOuter", 0.030, 0.027, 0.19, center=(0, 0, 0.20), mat=m_dark, segs=24, bevel=0.003))
    objs.append(cyl_obj("Exec_GasChrome", 0.018, 0.018, 0.23, center=(0, 0, 0.35), mat=m_steel, segs=24, bevel=0.001))
    objs.append(box_obj("Exec_Mech", (0.24, 0.26, 0.075), center=(0, 0.01, 0.445), mat=m_dark, bevel=0.012))
    objs.append(tube_obj("Exec_LeverR", [(0.11, 0.0, 0.44), (0.24, -0.02, 0.43)], 0.006, 8, m_steel))
    objs.append(box_obj("Exec_PaddleR", (0.068, 0.036, 0.011), center=(0.26, -0.02, 0.43), mat=m_dark, bevel=0.003))

    # Seat shell & ribbed leather seat channels (5 plush horizontal ribs!)
    objs.append(box_obj("Exec_SeatShell", (0.54, 0.50, 0.045), center=(0, -0.01, 0.47), mat=m_dark, bevel=0.018))
    for i in range(5):
        ry = -0.205 + i * 0.098
        objs.append(pillow_obj(f"Exec_SeatRib_{i}", (0.52, 0.095, 0.088),
                               center=(0, ry, 0.520), mat=m_leather, pinch=0.14, crown=0.20, nx=4, ny=2))
    # Contoured seat side bolsters
    for side in (-1, 1):
        objs.append(pillow_obj(f"Exec_SeatBolster_{side}", (0.085, 0.49, 0.098),
                               center=(side * 0.265, -0.01, 0.535), mat=m_leather, pinch=0.18, crown=0.14, nx=2, ny=4))

    # Swept brushed-steel loop armrests with thick padded leather caps
    for side in (-1, 1):
        pts = [
            (side * 0.27, -0.14, 0.48),
            (side * 0.315, -0.16, 0.58),
            (side * 0.315, -0.12, 0.69),
            (side * 0.315, 0.14, 0.70),
            (side * 0.285, 0.19, 0.60),
            (side * 0.265, 0.17, 0.50),
        ]
        objs.append(tube_obj(f"Exec_ArmLoop_{side}", pts, 0.016, sides=14, mat=m_steel, scale_b=0.72))
        objs.append(pillow_obj(f"Exec_ArmPad_{side}", (0.082, 0.28, 0.044),
                               center=(side * 0.315, 0.0, 0.718), mat=m_leather, pinch=0.20, crown=0.16, nx=2, ny=4))

    # High executive backrest frame & 7 plush ribbed leather channels + headrest bolster
    objs.append(box_obj("Exec_BackShell", (0.55, 0.048, 0.68), center=(0, 0.265, 0.875),
                        mat=m_dark, bevel=0.022, rot=(math.radians(-11), 0, 0)))
    for i in range(7):
        t = i / 6.0
        rz = 0.59 + t * 0.49
        ry = 0.175 + t * 0.095 - 0.018 * math.sin(t * math.pi)
        objs.append(pillow_obj(f"Exec_BackRib_{i}", (0.51, 0.105, 0.088),
                               center=(0, ry, rz), mat=m_leather, pinch=0.15, crown=0.20,
                               rot=(math.radians(-11), 0, 0), nx=4, ny=2))
    # Plush side wings curving forward slightly
    for side in (-1, 1):
        objs.append(pillow_obj(f"Exec_BackWing_{side}", (0.088, 0.115, 0.63),
                               center=(side * 0.268, 0.205, 0.86), mat=m_leather, pinch=0.18, crown=0.16,
                               rot=(math.radians(-11), 0, math.radians(-side * 16)), nx=2, ny=4))
    # Prominent plush top headrest bolster reaching 1.24m
    objs.append(pillow_obj("Exec_Headrest", (0.48, 0.125, 0.165),
                           center=(0, 0.275, 1.158), mat=m_leather, pinch=0.18, crown=0.24,
                           rot=(math.radians(-8), 0, 0), nx=4, ny=2))

    return finalize_and_export(objs, "exec_chair.glb", target_dims=(0.68, 0.68, 1.24), exact_scale_axis="z", uv_scale=2.2)


def build_dining_chair():
    """5. dining_chair.glb — 0.46m W x 0.48m D x 0.86m H solid wood café/dining chair."""
    objs = []
    wood_img = tex_wood("Oak_Honey_Tex", hex_rgb("#9e6f45"), hex_rgb("#644023"), seed=8)
    m_wood = make_mat("Dining_Wood", hex_rgb("#825634"), roughness=0.46, coat_weight=0.12, image=wood_img)
    fab_img = tex_fabric("Dining_Seat_Tex", hex_rgb("#e2d9c8"), contrast=0.05, seed=25)
    m_pad = make_mat("Dining_Cushion", hex_rgb("#e2d9c8"), roughness=0.88, sheen_weight=0.3, image=fab_img)

    # Front tapered slightly splayed legs (Z = 0 .. 0.43)
    for side in (-1, 1):
        objs.append(tube_obj(f"Dining_LegF_{side}",
                             [(side * 0.195, -0.205, 0.0), (side * 0.188, -0.185, 0.425)],
                             [0.013, 0.020], sides=14, mat=m_wood))
        # Continuous steam-bent rear leg -> reclined backrest stile (Z = 0 .. 0.84)
        rear_pts = [
            (side * 0.195, 0.215, 0.0),
            (side * 0.185, 0.178, 0.425),
            (side * 0.192, 0.212, 0.640),
            (side * 0.200, 0.242, 0.835),
        ]
        objs.append(tube_obj(f"Dining_LegR_{side}", rear_pts, [0.013, 0.020, 0.018, 0.016], sides=14, mat=m_wood))
        # Side stretcher bar
        objs.append(tube_obj(f"Dining_StretcherS_{side}",
                             [(side * 0.192, -0.197, 0.16), (side * 0.192, 0.195, 0.16)], 0.010, sides=10, mat=m_wood))

    # Front H-stretcher cross bar
    objs.append(tube_obj("Dining_StretcherF", [(-0.192, -0.195, 0.16), (0.192, -0.195, 0.16)], 0.010, sides=10, mat=m_wood))
    objs.append(tube_obj("Dining_StretcherMid", [(0.0, -0.195, 0.16), (0.0, 0.195, 0.16)], 0.009, sides=10, mat=m_wood))

    # Seat apron rails
    objs.append(box_obj("Dining_ApronF", (0.37, 0.028, 0.048), center=(0, -0.182, 0.415), mat=m_wood, bevel=0.005))
    objs.append(box_obj("Dining_ApronR", (0.37, 0.028, 0.048), center=(0, 0.176, 0.415), mat=m_wood, bevel=0.005))
    for side in (-1, 1):
        objs.append(box_obj(f"Dining_ApronS_{side}", (0.028, 0.36, 0.048), center=(side * 0.185, -0.003, 0.415), mat=m_wood, bevel=0.005))

    # Contoured solid wood seat pan + upholstered rounded cushion pad (seated flush!)
    objs.append(box_obj("Dining_SeatWood", (0.435, 0.43, 0.028), center=(0, -0.005, 0.445), mat=m_wood, bevel=0.012, segments=3))
    objs.append(pillow_obj("Dining_Cushion", (0.395, 0.39, 0.044), center=(0, -0.010, 0.464), mat=m_pad, pinch=0.22, crown=0.14))

    # Steam-bent curved top crest rail
    crest_pts = []
    for i in range(13):
        t = i / 12.0 * 2.0 - 1.0
        crest_pts.append((t * 0.215, 0.242 - 0.036 * (1.0 - t * t), 0.835 + 0.014 * (1.0 - t * t)))
    objs.append(tube_obj("Dining_CrestRail", crest_pts, 0.022, sides=14, mat=m_wood, scale_b=1.45))

    # Mid lower rail & 5 vertical tapered spindles
    low_pts = [(t * 0.192, 0.198 - 0.022 * (1.0 - t * t), 0.565) for t in [i / 8.0 * 2.0 - 1.0 for i in range(9)]]
    objs.append(tube_obj("Dining_LowerRail", low_pts, 0.012, sides=10, mat=m_wood))
    for i in range(5):
        t = (i / 4.0) * 1.5 - 0.75
        p_bot = (t * 0.185, 0.195 - 0.022 * (1.0 - t * t), 0.565)
        p_top = (t * 0.205, 0.240 - 0.034 * (1.0 - t * t), 0.835 + 0.010 * (1.0 - t * t))
        objs.append(tube_obj(f"Dining_Spindle_{i}", [p_bot, p_top], [0.0085, 0.0105], sides=10, mat=m_wood))

    return finalize_and_export(objs, "dining_chair.glb", target_dims=(0.46, 0.48, 0.86), exact_scale_axis="z", uv_scale=2.5)


def build_barstool():
    """6. barstool.glb — 0.42m W x 0.42m D x 0.78m H chrome-and-leather pub barstool."""
    objs = []
    m_chrome = make_mat("Chrome_Polished", hex_rgb("#d4d9df"), metallic=0.96, roughness=0.14)
    m_leather = make_mat("Barstool_Oxblood", hex_rgb("#6e1d22"), roughness=0.34, coat_weight=0.22)
    m_piping = make_mat("Barstool_Piping", hex_rgb("#e2d4bf"), roughness=0.58)
    m_rubber = make_mat("Rubber_Black", hex_rgb("#18191c"), roughness=0.80)
    m_wood = make_mat("Barstool_Walnut", hex_rgb("#3e2618"), roughness=0.40)

    # 4 gracefully splayed curved tubular chrome legs + rubber ferrule feet
    for i in range(4):
        ang = math.pi / 4.0 + i * math.pi / 2.0
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [
            (ca * 0.200, sa * 0.200, 0.012),
            (ca * 0.185, sa * 0.185, 0.240),
            (ca * 0.150, sa * 0.150, 0.500),
            (ca * 0.118, sa * 0.118, 0.640),
        ]
        objs.append(tube_obj(f"Barstool_Leg_{i}", pts, 0.0115, sides=14, mat=m_chrome))
        objs.append(cyl_obj(f"Barstool_Foot_{i}", 0.016, 0.013, 0.022,
                            center=(ca * 0.200, sa * 0.200, 0.011), mat=m_rubber, segs=16, bevel=0.003))
        # Radial weld strut to foot ring
        objs.append(tube_obj(f"Barstool_Strut_{i}",
                             [(0, 0, 0.275), (ca * 0.182, sa * 0.182, 0.275)], 0.007, 10, m_chrome))

    # Circular chrome foot ring (lower & upper)
    objs.append(torus_obj("Barstool_FootRing", 0.186, 0.010, center=(0, 0, 0.275), mat=m_chrome, maj_seg=44, min_seg=14))
    objs.append(torus_obj("Barstool_UpperRing", 0.145, 0.008, center=(0, 0, 0.515), mat=m_chrome, maj_seg=40, min_seg=12))

    # Swivel collar & walnut rim skirt
    objs.append(cyl_obj("Barstool_SwivelHub", 0.075, 0.082, 0.036, center=(0, 0, 0.642), mat=m_chrome, segs=28, bevel=0.004))
    objs.append(cyl_obj("Barstool_WoodCollar", 0.184, 0.188, 0.026, center=(0, 0, 0.668), mat=m_wood, segs=36, bevel=0.004))

    # Thick round cushioned pub seat (lathed plump top profile)
    seat_prof = [
        (0.186, 0.678), (0.194, 0.692), (0.195, 0.728), (0.190, 0.748),
        (0.172, 0.764), (0.132, 0.774), (0.075, 0.779), (0.002, 0.780),
    ]
    objs.append(lathe_obj("Barstool_Seat", seat_prof, 40, m_leather, close_bottom=True, close_top=True))
    # Cream welt piping ring + chrome nail studs
    objs.append(torus_obj("Barstool_Piping", 0.190, 0.005, center=(0, 0, 0.748), mat=m_piping, maj_seg=44, min_seg=8))
    for i in range(16):
        ang = math.tau * i / 16.0
        objs.append(sphere_obj(f"Barstool_Stud_{i}", 0.0048,
                               center=(math.cos(ang) * 0.193, math.sin(ang) * 0.193, 0.692),
                               mat=m_chrome, segs=8, rings=6))

    return finalize_and_export(objs, "barstool.glb", target_dims=(0.42, 0.42, 0.78), exact_scale_axis="z", uv_scale=2.5)


def build_desk_lamp():
    """7. desk_lamp.glb — 0.24m W x 0.28m D x 0.46m H articulated banker/architect desk lamp."""
    objs = []
    m_brass = make_mat("Antique_Brass", hex_rgb("#ba9342"), metallic=0.90, roughness=0.25)
    m_felt = make_mat("Lamp_Felt", hex_rgb("#1c3828"), roughness=0.92)
    m_shade_ext = make_mat("Lamp_Shade_Green", hex_rgb("#1a4732"), roughness=0.22, coat_weight=0.55)
    m_shade_int = make_mat("Lamp_Shade_White", hex_rgb("#f7f0df"), roughness=0.35, emission_color=(1.0, 0.85, 0.56), emission_strength=1.2)
    m_bulb = make_mat("Warm_Bulb", hex_rgb("#fff1cc"), roughness=0.10, emission_color=(1.0, 0.80, 0.46), emission_strength=14.0)

    # Weighted stepped brass base + felt bottom pad
    objs.append(cyl_obj("DeskLamp_Felt", 0.098, 0.098, 0.004, center=(0, 0.04, 0.002), mat=m_felt, segs=36, bevel=0.001))
    base_prof = [
        (0.100, 0.004), (0.100, 0.016), (0.092, 0.022), (0.082, 0.024),
        (0.078, 0.036), (0.068, 0.042), (0.028, 0.046), (0.022, 0.056),
    ]
    objs.append(lathe_obj("DeskLamp_Base", base_prof, 36, m_brass, close_bottom=True, close_top=True))
    # Rotary switch knob
    objs.append(cyl_obj("DeskLamp_Switch", 0.010, 0.009, 0.016, center=(0.048, -0.010, 0.044), mat=m_brass, segs=18, bevel=0.002))

    # Lower pivot yoke
    yoke = (0.0, 0.04, 0.068)
    objs.append(cyl_obj("DeskLamp_Yoke", 0.013, 0.013, 0.040, center=yoke, mat=m_brass, segs=16, bevel=0.002, rot=(0, math.pi / 2, 0)))

    # Dual parallel lower arms angled backward
    elbow = (0.0, 0.135, 0.275)
    for side in (-1, 1):
        objs.append(tube_obj(f"DeskLamp_ArmLo_{side}",
                             [(side * 0.018, yoke[1], yoke[2]), (side * 0.018, elbow[1], elbow[2])],
                             0.0055, sides=12, mat=m_brass))
    # Elbow hinge drum + wing nut cap
    objs.append(cyl_obj("DeskLamp_Elbow", 0.014, 0.014, 0.046, center=elbow, mat=m_brass, segs=18, bevel=0.002, rot=(0, math.pi / 2, 0)))
    objs.append(box_obj("DeskLamp_WingNut", (0.008, 0.028, 0.012), center=(0.028, elbow[1], elbow[2]), mat=m_brass, bevel=0.002))

    # Upper arm reaching gracefully forward & up to shade crown
    head = (0.0, -0.065, 0.415)
    objs.append(tube_obj("DeskLamp_ArmHi", [elbow, (0.0, 0.035, 0.390), head], 0.007, sides=14, mat=m_brass))
    # Side tension spring coiled around lower/elbow
    spring_pts = []
    for i in range(44):
        t = i / 43.0
        sy = yoke[1] + (elbow[1] - yoke[1]) * (0.28 + t * 0.44)
        sz = yoke[2] + (elbow[2] - yoke[2]) * (0.28 + t * 0.44)
        ang = t * 9.0 * math.tau
        spring_pts.append((0.025 + 0.0055 * math.cos(ang), sy + 0.0055 * math.sin(ang), sz))
    objs.append(tube_obj("DeskLamp_Spring", spring_pts, 0.0018, sides=8, mat=m_brass))

    # Shade swivel neck angled toward -Y desk surface
    tilt = math.radians(26)
    objs.append(cyl_obj("DeskLamp_Neck", 0.020, 0.028, 0.046, center=(0, -0.072, 0.398),
                        mat=m_brass, segs=24, bevel=0.003, rot=(tilt, 0, 0)))
    # Flared conical enameled outer shade
    shade_ext_prof = [
        (0.028, 0.055), (0.032, 0.035), (0.044, 0.010), (0.078, -0.045),
        (0.104, -0.092), (0.108, -0.098), (0.104, -0.100),
    ]
    objs.append(lathe_obj("DeskLamp_ShadeExt", shade_ext_prof, 36, m_shade_ext,
                          center=(0, -0.088, 0.365), rot=(tilt, 0, 0)))
    # Warm white reflective inner liner
    shade_int_prof = [
        (0.102, -0.096), (0.074, -0.045), (0.040, 0.008), (0.025, 0.038),
    ]
    objs.append(lathe_obj("DeskLamp_ShadeInt", shade_int_prof, 36, m_shade_int,
                          center=(0, -0.088, 0.365), rot=(tilt, 0, 0), close_top=True))
    # Brass rim lip ring
    objs.append(torus_obj("DeskLamp_ShadeRim", 0.105, 0.0045, center=(0, -0.044, 0.276),
                          mat=m_brass, maj_seg=36, min_seg=10, rot=(tilt, 0, 0)))
    # Glowing warm bulb inside
    objs.append(sphere_obj("DeskLamp_Bulb", 0.028, center=(0, -0.068, 0.324),
                           mat=m_bulb, segs=18, rings=12, scale=(1.0, 1.0, 1.25), rot=(tilt, 0, 0)))

    return finalize_and_export(objs, "desk_lamp.glb", target_dims=(0.24, 0.28, 0.46), exact_scale_axis="z", uv_scale=4.0)


def build_floor_lamp():
    """8. floor_lamp.glb — 0.42m dia x 1.72m H sculptural marble/brass floor lamp with pleated drum shade."""
    objs = []
    marble_img = tex_marble("Marble_Tex", seed=6)
    m_marble = make_mat("FloorLamp_Marble", hex_rgb("#dcd9d0"), roughness=0.22, coat_weight=0.55, image=marble_img)
    m_brass = make_mat("Antique_Brass", hex_rgb("#ba9342"), metallic=0.90, roughness=0.24)
    m_shade = make_mat("FloorLamp_Shade", hex_rgb("#f0e6d2"), roughness=0.80,
                       emission_color=(1.0, 0.85, 0.58), emission_strength=0.65)
    m_diff = make_mat("FloorLamp_Diffuser", hex_rgb("#fff3d4"), roughness=0.25,
                      emission_color=(1.0, 0.84, 0.52), emission_strength=4.8)

    # Brass plinth foot + heavy beveled veined marble drum base
    objs.append(cyl_obj("FloorLamp_Foot", 0.155, 0.155, 0.012, center=(0, 0, 0.006), mat=m_brass, segs=40, bevel=0.002))
    objs.append(cyl_obj("FloorLamp_Marble", 0.150, 0.146, 0.068, center=(0, 0, 0.046), mat=m_marble, segs=40, bevel=0.009, bevel_segs=3))
    objs.append(lathe_obj("FloorLamp_BaseCollar", [(0.046, 0.080), (0.040, 0.095), (0.024, 0.115), (0.016, 0.130)],
                          28, m_brass, close_top=True))

    # Slender vertical brass pole with 3 turned decorative node collars
    objs.append(cyl_obj("FloorLamp_Pole", 0.0115, 0.0105, 1.38, center=(0, 0, 0.81), mat=m_brass, segs=24, bevel=0.001))
    for cz in (0.56, 1.02, 1.40):
        objs.append(lathe_obj(f"FloorLamp_Node_{cz:.2f}",
                              [(0.012, cz - 0.022), (0.021, cz - 0.010), (0.023, cz), (0.021, cz + 0.010), (0.012, cz + 0.022)],
                              24, m_brass))
    # Socket cluster + pull chain with acorn knob
    objs.append(cyl_obj("FloorLamp_Socket", 0.024, 0.020, 0.075, center=(0, 0, 1.49), mat=m_brass, segs=24, bevel=0.003))
    objs.append(tube_obj("FloorLamp_Chain", [(0.042, 0.0, 1.45), (0.042, 0.0, 1.33)], 0.0022, 8, m_brass))
    objs.append(sphere_obj("FloorLamp_ChainKnob", 0.008, center=(0.042, 0.0, 1.324), mat=m_brass, segs=12, rings=8, scale=(0.8, 0.8, 1.35)))

    # Sculpted pleated/beveled fabric drum shade (32 crisp radial pleats!)
    bm = bmesh.new()
    n_pleats = 32
    segs = n_pleats * 2
    r_bot = 0.210
    r_top = 0.194
    z_bot, z_top = 1.40, 1.72
    rings_out, rings_in = [], []
    for k, (rr, zz) in enumerate([(r_bot, z_bot), (r_top, z_top)]):
        ro, ri = [], []
        for i in range(segs):
            ang = math.tau * i / segs
            pleat = 0.010 if (i % 2 == 0) else -0.010
            ro.append(bm.verts.new(((rr + pleat) * math.cos(ang), (rr + pleat) * math.sin(ang), zz)))
            ri.append(bm.verts.new(((rr - 0.006 + pleat * 0.7) * math.cos(ang), (rr - 0.006 + pleat * 0.7) * math.sin(ang), zz)))
        rings_out.append(ro)
        rings_in.append(ri)
    for i in range(segs):
        ni = (i + 1) % segs
        bm.faces.new((rings_out[0][i], rings_out[0][ni], rings_out[1][ni], rings_out[1][i]))
        bm.faces.new((rings_in[0][ni], rings_in[0][i], rings_in[1][i], rings_in[1][ni]))
        bm.faces.new((rings_out[0][ni], rings_out[0][i], rings_in[0][i], rings_in[0][ni]))
        bm.faces.new((rings_out[1][i], rings_out[1][ni], rings_in[1][ni], rings_in[1][i]))
    objs.append(create_obj("FloorLamp_PleatedShade", bm, m_shade, smooth=False))

    # Thin brass trim rings top & bottom
    objs.append(torus_obj("FloorLamp_TrimTop", 0.194, 0.004, center=(0, 0, z_top), mat=m_brass, maj_seg=48, min_seg=10))
    objs.append(torus_obj("FloorLamp_TrimBot", 0.210, 0.004, center=(0, 0, z_bot), mat=m_brass, maj_seg=48, min_seg=10))
    # Glowing interior frosted diffuser cylinder
    objs.append(cyl_obj("FloorLamp_Diffuser", 0.155, 0.145, 0.24, center=(0, 0, 1.56), mat=m_diff, segs=32, bevel=0.004))

    return finalize_and_export(objs, "floor_lamp.glb", target_dims=(0.42, 0.42, 1.72), exact_scale_axis="z", uv_scale=2.2)


def build_tiffany_lamp():
    """9. tiffany_lamp.glb — 0.48m dia x 0.56m H emerald stained-glass dome pub pendant (bottom at Z=0)."""
    objs = []
    tif_img = tex_tiffany_glass("Tiffany_Glass_Tex")
    m_glass = make_mat("Tiffany_Glass", hex_rgb("#118548"), roughness=0.14, coat_weight=0.85,
                       emission_color=(0.14, 0.78, 0.36), emission_strength=1.4, image=tif_img, emit_image="same")
    m_brass = make_mat("Antique_Brass", hex_rgb("#9e7a34"), metallic=0.88, roughness=0.30)
    m_lead = make_mat("Tiffany_Lead", hex_rgb("#1c1a16"), metallic=0.75, roughness=0.42)
    m_diff = make_mat("Tiffany_InnerGlow", hex_rgb("#ffdda0"), roughness=0.20,
                      emission_color=(1.0, 0.82, 0.42), emission_strength=5.2)

    # Scalloped bottom skirt Z = 0.00 .. 0.032, Dome Z = 0.025 .. 0.310, Brass crown -> chain cap Z = 0.56
    dome_prof = [
        (0.240, 0.025), (0.236, 0.072), (0.218, 0.130), (0.184, 0.188),
        (0.136, 0.238), (0.082, 0.278), (0.044, 0.298),
    ]
    objs.append(lathe_obj("Tiffany_Dome", dome_prof, 48, m_glass))

    # Raised 3D lead meridian ribs (12) + horizontal band rings
    for i in range(12):
        ang = math.tau * i / 12.0
        pts = [(math.cos(ang) * (r + 0.002), math.sin(ang) * (r + 0.002), z) for r, z in dome_prof]
        objs.append(tube_obj(f"Tiffany_Rib_{i}", pts, 0.0032, sides=6, mat=m_lead))
    for r, z in [(0.239, 0.030), (0.228, 0.100), (0.194, 0.172), (0.128, 0.244)]:
        objs.append(torus_obj(f"Tiffany_Band_{z:.2f}", r + 0.002, 0.0035, center=(0, 0, z), mat=m_lead, maj_seg=48, min_seg=8))

    # Ornate scalloped brass lower rim tabs (24 scallops resting down to Z=0.0!)
    objs.append(torus_obj("Tiffany_LowerRim", 0.240, 0.006, center=(0, 0, 0.025), mat=m_brass, maj_seg=48, min_seg=10))
    for i in range(24):
        ang = math.tau * i / 24.0
        cx, cy = math.cos(ang) * 0.238, math.sin(ang) * 0.238
        objs.append(sphere_obj(f"Tiffany_Scallop_{i}", 0.017, center=(cx, cy, 0.015),
                               mat=m_brass, segs=10, rings=8, scale=(1.55, 0.35, 0.90), rot=(0, 0, ang + math.pi / 2)))

    # Warm glowing inner diffuser bowl
    diff_prof = [(0.225, 0.042), (0.198, 0.120), (0.145, 0.200), (0.072, 0.260), (0.010, 0.275)]
    objs.append(lathe_obj("Tiffany_InnerGlow", diff_prof, 36, m_diff, close_bottom=True, close_top=True))

    # Brass stepped crown cap & top finial loop
    crown_prof = [(0.056, 0.285), (0.062, 0.298), (0.046, 0.316), (0.028, 0.335), (0.018, 0.355)]
    objs.append(lathe_obj("Tiffany_CrownCap", crown_prof, 32, m_brass, close_top=True))
    objs.append(torus_obj("Tiffany_Loop", 0.018, 0.005, center=(0, 0, 0.372), mat=m_brass, maj_seg=20, min_seg=8, rot=(math.pi / 2, 0, 0)))

    # Short chain links rising to small top ceiling cap at Z=0.56
    for idx in range(5):
        lz = 0.398 + idx * 0.028
        rot_z = 0.0 if (idx % 2 == 0) else math.pi / 2.0
        objs.append(torus_obj(f"Tiffany_Chain_{idx}", 0.013, 0.0038, center=(0, 0, lz),
                              mat=m_brass, maj_seg=18, min_seg=8, rot=(math.pi / 2, 0, rot_z)))
    objs.append(lathe_obj("Tiffany_TopCap", [(0.044, 0.560), (0.042, 0.548), (0.024, 0.532), (0.012, 0.520)],
                          28, m_brass, close_top=True))

    return finalize_and_export(objs, "tiffany_lamp.glb", target_dims=(0.48, 0.48, 0.56), exact_scale_axis="z", uv_scale=2.2)


def build_coffee_mug():
    """10. coffee_mug.glb — 0.11m W x 0.088m dia x 0.105m H thick hollow ceramic mug with ear handle & coffee."""
    objs = []
    m_ceramic = make_mat("Mug_Ceramic", hex_rgb("#ece4d4"), roughness=0.16, coat_weight=0.75)
    m_stripe = make_mat("Mug_Stripe", hex_rgb("#265878"), roughness=0.18, coat_weight=0.7)
    m_coffee = make_mat("Mug_Coffee", hex_rgb("#251208"), roughness=0.05, coat_weight=0.9)
    m_crema = make_mat("Mug_Crema", hex_rgb("#8b5a2e"), roughness=0.25)

    # Thick-walled hollow ceramic profile (outer -> rounded lip -> inner cavity down to bottom floor)
    prof = [
        (0.032, 0.000), (0.038, 0.000), (0.041, 0.006), (0.043, 0.016),
        (0.044, 0.052), (0.044, 0.095), (0.0432, 0.101), (0.0405, 0.105),
        (0.0378, 0.101), (0.037, 0.094), (0.0365, 0.018), (0.031, 0.011),
    ]
    objs.append(lathe_obj("Mug_Body", prof, 44, m_ceramic, close_bottom=True, close_top=True))

    # Subtle classic diner cobalt accent band near upper exterior
    objs.append(cyl_obj("Mug_RimStripe", 0.0445, 0.0445, 0.007, center=(0, 0, 0.086), mat=m_stripe, segs=44, bevel=0.001, cap_ends=False))
    objs.append(cyl_obj("Mug_BaseStripe", 0.0442, 0.0442, 0.004, center=(0, 0, 0.075), mat=m_stripe, segs=44, bevel=0.0008, cap_ends=False))

    # Smooth curved D/ear handle along Bezier spline extending to +X
    h_pts = bezier_pts((0.039, 0.0, 0.086), (0.079, 0.0, 0.090), (0.079, 0.0, 0.022), (0.039, 0.0, 0.024), steps=20)
    radii = [0.0085 - 0.0015 * math.sin(i / 20.0 * math.pi) for i in range(len(h_pts))]
    objs.append(tube_obj("Mug_Handle", h_pts, radii, sides=16, mat=m_ceramic, scale_b=1.35))

    # Dark glossy coffee liquid disk inside + warm crema meniscus ring
    objs.append(cyl_obj("Mug_Coffee", 0.0368, 0.0368, 0.004, center=(0, 0, 0.086), mat=m_coffee, segs=36, bevel=0.0005))
    objs.append(torus_obj("Mug_Crema", 0.0352, 0.0022, center=(0, 0, 0.0882), mat=m_crema, maj_seg=36, min_seg=8))

    return finalize_and_export(objs, "coffee_mug.glb", target_dims=(0.11, 0.088, 0.105), exact_scale_axis="z", uv_scale=8.0)


def build_potted_plant():
    """11. potted_plant.glb — 0.52m x 0.52m x 1.15m ceramic fluted planter + branching tropical leaves."""
    objs = []
    m_pot = make_mat("Planter_Ceramic", hex_rgb("#e5ded1"), roughness=0.38, coat_weight=0.25)
    m_soil = make_mat("Planter_Soil", hex_rgb("#261c14"), roughness=0.95)
    m_stem = make_mat("Plant_Stem", hex_rgb("#2b5628"), roughness=0.68)
    m_leaf_mats = [
        make_mat("Plant_Leaf_Deep", hex_rgb("#1c4d27"), roughness=0.40, coat_weight=0.22),
        make_mat("Plant_Leaf_Mid", hex_rgb("#2a6b33"), roughness=0.38, coat_weight=0.22),
        make_mat("Plant_Leaf_Bright", hex_rgb("#3e8640"), roughness=0.42, coat_weight=0.18),
    ]

    # Ceramic saucer at Z=0
    saucer_prof = [(0.118, 0.000), (0.148, 0.004), (0.158, 0.028), (0.150, 0.030), (0.140, 0.012), (0.002, 0.010)]
    objs.append(lathe_obj("Plant_Saucer", saucer_prof, 40, m_pot, close_bottom=True))

    # Fluted ceramic planter pot (28 crisp vertical ribs sculpted around tapered body!)
    bm = bmesh.new()
    n_flutes = 28
    segs = n_flutes * 3
    zs_rs = [(0.014, 0.118), (0.06, 0.134), (0.16, 0.156), (0.28, 0.166), (0.34, 0.164), (0.365, 0.174), (0.385, 0.170)]
    rings = []
    for k, (z, r) in enumerate(zs_rs):
        ring = []
        flute_amp = 0.007 if (1 <= k <= 4) else 0.0
        for i in range(segs):
            ang = math.tau * i / segs
            rr = r + flute_amp * math.cos(n_flutes * ang)
            ring.append(bm.verts.new((rr * math.cos(ang), rr * math.sin(ang), z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((rings[k][i], rings[k][ni], rings[k + 1][ni], rings[k + 1][i]))
    # Inner lip down to soil
    inner_top = [bm.verts.new((0.152 * math.cos(math.tau * i / segs), 0.152 * math.sin(math.tau * i / segs), 0.384)) for i in range(segs)]
    inner_bot = [bm.verts.new((0.146 * math.cos(math.tau * i / segs), 0.146 * math.sin(math.tau * i / segs), 0.320)) for i in range(segs)]
    for i in range(segs):
        ni = (i + 1) % segs
        bm.faces.new((rings[-1][i], rings[-1][ni], inner_top[ni], inner_top[i]))
        bm.faces.new((inner_top[i], inner_top[ni], inner_bot[ni], inner_bot[i]))
    objs.append(create_obj("Plant_FlutedPot", bm, m_pot, smooth=True))

    # Dark soil mound
    bm_s = bmesh.new()
    bmesh.ops.create_uvsphere(bm_s, u_segments=24, v_segments=10, radius=0.150)
    rng = random.Random(42)
    for v in bm_s.verts:
        if v.co.z < 0:
            v.co.z = 0.0
        else:
            v.co.z *= 0.24
            v.co.z += rng.uniform(-0.006, 0.006)
        v.co.z += 0.342
    objs.append(create_obj("Plant_Soil", bm_s, m_soil, smooth=True))

    # Helper for curved tropical leaf blade (heart/ovate monstera-ficus shape)
    def make_leaf(name, origin, direction, length, width, droop, mat):
        bm_l = bmesh.new()
        d = Vector(direction).normalized()
        up = Vector((0, 0, 1))
        right = d.cross(up)
        if right.length < 1e-4:
            right = Vector((1, 0, 0))
        right.normalize()
        l_up = right.cross(d).normalized()
        nu, nv = 6, 10
        grid = []
        for j in range(nv + 1):
            tv = j / nv
            # Classic heart-ovate leaf width envelope with subtle tropical lobes
            env = math.sin(tv * math.pi) ** 0.72
            lobe = 1.0 - (0.28 if (0.34 < tv < 0.42 or 0.62 < tv < 0.70) else 0.0)
            w_row = width * 0.5 * env * (0.86 + 0.14 * lobe)
            arch = length * 0.20 * math.sin(tv * math.pi) - droop * (tv ** 2.1)
            row = []
            for i in range(nu + 1):
                tu = (i / nu) * 2.0 - 1.0
                # Cupping upward slightly from midrib
                cup = 0.022 * width * abs(tu) * math.sin(tv * math.pi)
                p = Vector(origin) + d * (tv * length) + right * (tu * w_row) + l_up * (arch + cup)
                row.append(bm_l.verts.new(p))
            grid.append(row)
        for j in range(nv):
            for i in range(nu):
                bm_l.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
        lo = create_obj(name, bm_l, mat, smooth=True)
        sol = lo.modifiers.new("Solid", "SOLIDIFY")
        sol.thickness = 0.0045
        sol.offset = 0.0
        return lo

    # 14 radiating arching woody stems + layered leaves reaching Z = 1.15m (compact ~0.52-0.58m spread!)
    leaf_specs = [
        # (azimuth_deg, stem_h, reach, leaf_len, leaf_w, droop, mat_idx)
        (0, 0.96, 0.04, 0.21, 0.16, 0.08, 2),
        (78, 0.92, 0.06, 0.21, 0.16, 0.09, 1),
        (165, 0.88, 0.07, 0.20, 0.15, 0.08, 2),
        (252, 0.85, 0.07, 0.20, 0.15, 0.08, 1),
        (35, 0.76, 0.09, 0.22, 0.17, 0.09, 0),
        (122, 0.74, 0.09, 0.21, 0.16, 0.10, 1),
        (210, 0.71, 0.10, 0.21, 0.16, 0.09, 0),
        (298, 0.73, 0.09, 0.22, 0.17, 0.10, 1),
        (18, 0.58, 0.11, 0.19, 0.14, 0.09, 1),
        (96, 0.55, 0.11, 0.18, 0.14, 0.10, 0),
        (184, 0.57, 0.11, 0.19, 0.14, 0.09, 2),
        (268, 0.56, 0.11, 0.19, 0.14, 0.09, 0),
        (56, 0.46, 0.11, 0.17, 0.13, 0.07, 2),
        (330, 0.48, 0.11, 0.17, 0.13, 0.07, 1),
    ]
    for i, (az_d, sh, reach, ll, lw, dr, mi) in enumerate(leaf_specs):
        ang = math.radians(az_d)
        ca, sa = math.cos(ang), math.sin(ang)
        p0 = (ca * 0.02, sa * 0.02, 0.35)
        p1 = (ca * reach * 0.45, sa * reach * 0.45, 0.35 + (sh - 0.35) * 0.62)
        p2 = (ca * reach, sa * reach, sh)
        pts = bezier_pts(p0, (p0[0], p0[1], p0[2] + 0.18), p1, p2, steps=10)
        objs.append(tube_obj(f"Plant_Stem_{i}", pts, [0.0085 - 0.003 * (k / 10.0) for k in range(11)], sides=8, mat=m_stem))
        ldir = (ca * 0.62, sa * 0.62, 0.78 if sh > 0.78 else 0.58)
        objs.append(make_leaf(f"Plant_Leaf_{i}", p2, ldir, ll, lw, dr, m_leaf_mats[mi]))

    return finalize_and_export(objs, "potted_plant.glb", target_dims=(0.52, 0.52, 1.15), exact_scale_axis="z", uv_scale=2.5)


def build_monitor_pc():
    """12. monitor_pc.glb — 0.56m W x 0.22m D x 0.44m H sleek modern office PC monitor."""
    objs = []
    m_alu = make_mat("Monitor_Aluminum", hex_rgb("#969ea8"), metallic=0.84, roughness=0.28)
    m_body = make_mat("Monitor_MatteDark", hex_rgb("#21252b"), roughness=0.44)
    m_rubber = make_mat("Rubber_Black", hex_rgb("#141618"), roughness=0.85)
    scr_img = tex_monitor_screen("Monitor_Screen_Tex")
    m_screen = make_mat("Monitor_Screen", hex_rgb("#18283e"), roughness=0.14, coat_weight=0.65,
                        emission_color=(0.30, 0.48, 0.68), emission_strength=1.35, image=scr_img, emit_image="same")
    m_led = make_mat("Monitor_LED", hex_rgb("#48e58e"), emission_color=(0.28, 0.96, 0.58), emission_strength=6.0)

    # Rubber corner pads + weighted beveled brushed-aluminum rectangular base
    for sx in (-0.095, 0.095):
        for sy in (-0.075, 0.075):
            objs.append(cyl_obj(f"Monitor_Foot_{sx}_{sy}", 0.014, 0.014, 0.004, center=(sx, sy, 0.002), mat=m_rubber, segs=16, bevel=0.001))
    objs.append(box_obj("Monitor_Base", (0.24, 0.19, 0.014), center=(0, 0.0, 0.011), mat=m_alu, bevel=0.004, segments=3))

    # Slim curved anodized stand neck rising behind screen
    neck_pts = bezier_pts((0.0, 0.068, 0.014), (0.0, 0.095, 0.10), (0.0, 0.075, 0.21), (0.0, 0.025, 0.268), steps=14)
    objs.append(tube_obj("Monitor_Neck", neck_pts, 0.032, sides=14, mat=m_alu, scale_b=0.28))
    # Rear VESA pivot hinge hub
    objs.append(box_obj("Monitor_Hinge", (0.10, 0.036, 0.065), center=(0, 0.018, 0.268), mat=m_body, bevel=0.008))

    # Beveled contoured rear housing + ultra-slim display bezel
    objs.append(box_obj("Monitor_BackHub", (0.36, 0.032, 0.20), center=(0, 0.002, 0.270), mat=m_body, bevel=0.014, segments=3))
    objs.append(box_obj("Monitor_Body", (0.56, 0.024, 0.34), center=(0, -0.014, 0.270), mat=m_body, bevel=0.006, segments=2))
    # Subtle lower chin bar + aluminum pip + tiny green power LED
    objs.append(box_obj("Monitor_Chin", (0.556, 0.020, 0.022), center=(0, -0.020, 0.114), mat=m_body, bevel=0.003))
    objs.append(box_obj("Monitor_LogoPip", (0.018, 0.004, 0.006), center=(0, -0.030, 0.114), mat=m_alu, bevel=0.001))
    objs.append(sphere_obj("Monitor_LED", 0.0032, center=(0.245, -0.030, 0.114), mat=m_led, segs=10, rings=6))

    # Recessed glowing screen panel facing -Y
    objs.append(box_obj("Monitor_Screen", (0.534, 0.004, 0.296), center=(0, -0.0262, 0.280), mat=m_screen, bevel=0.001, smooth=False))

    return finalize_and_export(objs, "monitor_pc.glb", target_dims=(0.56, 0.22, 0.44), exact_scale_axis="x", uv_scale=2.2)


def build_retro_fridge():
    """13. retro_fridge.glb — 0.76m W x 0.72m D x 1.78m H rounded 1950s mint-turquoise refrigerator."""
    objs = []
    m_enamel = make_mat("Fridge_Enamel", hex_rgb("#73bfb6"), roughness=0.16, coat_weight=0.90)
    m_chrome = make_mat("Chrome_Polished", hex_rgb("#d6dbe0"), metallic=0.96, roughness=0.13)
    m_gasket = make_mat("Fridge_Gasket", hex_rgb("#ded8ca"), roughness=0.72)
    m_rubber = make_mat("Rubber_Black", hex_rgb("#16171a"), roughness=0.82)

    # 4 sturdy rubber leveling feet at Z=0
    for sx in (-0.30, 0.30):
        for sy in (-0.25, 0.25):
            objs.append(cyl_obj(f"Fridge_Foot_{sx}_{sy}", 0.034, 0.042, 0.048,
                                center=(sx, sy, 0.024), mat=m_rubber, segs=20, bevel=0.004))

    # Rounded retro main cabinet shell (back flat-ish, front/top deeply pillowed!)
    objs.append(box_obj("Fridge_Cabinet", (0.75, 0.59, 1.70), center=(0, 0.045, 0.892),
                        mat=m_enamel, bevel=0.072, segments=4))
    # Subtle domed top crown cap
    objs.append(box_obj("Fridge_Crown", (0.73, 0.62, 0.065), center=(0, 0.030, 1.745),
                        mat=m_enamel, bevel=0.032, segments=4))

    # Cream recessed rubber gaskets behind doors
    objs.append(box_obj("Fridge_GasketTop", (0.72, 0.032, 0.51), center=(0, -0.255, 1.44), mat=m_gasket, bevel=0.014))
    objs.append(box_obj("Fridge_GasketBot", (0.72, 0.032, 1.07), center=(0, -0.255, 0.62), mat=m_gasket, bevel=0.014))

    # Split puffy rounded-corner top freezer door & bottom fridge door
    objs.append(box_obj("Fridge_DoorFreezer", (0.755, 0.115, 0.525), center=(0, -0.302, 1.445),
                        mat=m_enamel, bevel=0.048, segments=4))
    objs.append(box_obj("Fridge_DoorMain", (0.755, 0.115, 1.090), center=(0, -0.302, 0.618),
                        mat=m_enamel, bevel=0.048, segments=4))

    # Chunky 1950s curved chrome handles with flared escutcheon mounts (left side)
    for tag, z0, z1 in [("Freezer", 1.29, 1.54), ("Main", 0.72, 1.06)]:
        hx = -0.285
        pts = bezier_pts((hx, -0.352, z0), (hx, -0.422, z0 + 0.025), (hx, -0.422, z1 - 0.025), (hx, -0.352, z1), steps=18)
        objs.append(tube_obj(f"Fridge_Handle_{tag}", pts, 0.018, sides=16, mat=m_chrome, scale_b=1.35))
        for zz in (z0, z1):
            objs.append(cyl_obj(f"Fridge_Mount_{tag}_{zz:.2f}", 0.028, 0.022, 0.028,
                                center=(hx, -0.355, zz), mat=m_chrome, segs=20, bevel=0.004, rot=(math.pi / 2, 0, 0)))

    # Classic horizontal chrome wing emblem strip across freezer front
    objs.append(box_obj("Fridge_LogoBar", (0.34, 0.016, 0.022), center=(0.06, -0.360, 1.45), mat=m_chrome, bevel=0.006))
    objs.append(cyl_obj("Fridge_LogoCrest", 0.032, 0.028, 0.020, center=(0.06, -0.362, 1.45), mat=m_chrome, segs=24, bevel=0.004, rot=(math.pi / 2, 0, 0)))

    # Right-side rounded chrome hinge caps
    for hz in (0.24, 1.11, 1.25, 1.62):
        objs.append(box_obj(f"Fridge_Hinge_{hz:.2f}", (0.048, 0.075, 0.032),
                            center=(0.368, -0.275, hz), mat=m_chrome, bevel=0.010, segments=2))

    return finalize_and_export(objs, "retro_fridge.glb", target_dims=(0.76, 0.72, 1.78), exact_scale_axis="z", uv_scale=1.2)


def build_gas_stove():
    """14. gas_stove.glb — 0.78m W x 0.68m D x 0.94m H classic gas range/oven."""
    objs = []
    m_steel = make_mat("Stove_Steel", hex_rgb("#c0c7cf"), metallic=0.88, roughness=0.26)
    m_body = make_mat("Stove_Enamel", hex_rgb("#26292e"), roughness=0.38, coat_weight=0.35)
    m_grate = make_mat("Stove_CastIron", hex_rgb("#18191c"), roughness=0.72, metallic=0.25)
    m_chrome = make_mat("Chrome_Polished", hex_rgb("#d6dbe0"), metallic=0.96, roughness=0.14)
    m_glass = make_mat("Stove_OvenGlass", hex_rgb("#101418"), roughness=0.08, alpha=0.45, coat_weight=0.9)
    clk_img = tex_stove_clock("Stove_Clock_Tex")
    m_clock = make_mat("Stove_Clock", hex_rgb("#102218"), roughness=0.18,
                       emission_color=(0.30, 0.95, 0.50), emission_strength=2.8, image=clk_img, emit_image="same")
    m_rack = make_mat("Stove_Rack", hex_rgb("#888e96"), metallic=0.82, roughness=0.36)

    # Adjustable leveling feet
    for sx in (-0.34, 0.34):
        for sy in (-0.28, 0.28):
            objs.append(cyl_obj(f"Stove_Foot_{sx}_{sy}", 0.028, 0.024, 0.036, center=(sx, sy, 0.018), mat=m_grate, segs=18, bevel=0.003))

    # Main range cabinet chassis
    objs.append(box_obj("Stove_Body", (0.78, 0.64, 0.72), center=(0, 0.015, 0.39), mat=m_body, bevel=0.012, segments=2))
    # Dark interior oven cavity hint behind window
    objs.append(box_obj("Stove_Cavity", (0.58, 0.42, 0.36), center=(0, -0.02, 0.43), mat=m_grate, bevel=0.005))
    for rz in (0.37, 0.47):
        for rx in (-0.20, -0.10, 0.0, 0.10, 0.20):
            objs.append(tube_obj(f"Stove_Rack_{rz:.2f}_{rx:+.2f}", [(rx, -0.22, rz), (rx, 0.14, rz)], 0.004, 6, m_rack))

    # Lower broiler/storage drawer
    objs.append(box_obj("Stove_Drawer", (0.75, 0.038, 0.165), center=(0, -0.315, 0.125), mat=m_steel, bevel=0.008))
    objs.append(box_obj("Stove_DrawerPull", (0.32, 0.028, 0.018), center=(0, -0.340, 0.175), mat=m_chrome, bevel=0.006))

    # Oven door steel frame constructed around real recessed window opening
    objs.append(box_obj("Stove_DoorTop", (0.75, 0.042, 0.092), center=(0, -0.315, 0.605), mat=m_steel, bevel=0.008))
    objs.append(box_obj("Stove_DoorBot", (0.75, 0.042, 0.088), center=(0, -0.315, 0.268), mat=m_steel, bevel=0.008))
    for side in (-1, 1):
        objs.append(box_obj(f"Stove_DoorSide_{side}", (0.125, 0.042, 0.255), center=(side * 0.312, -0.315, 0.438), mat=m_steel, bevel=0.008))
    objs.append(box_obj("Stove_OvenGlass", (0.50, 0.010, 0.255), center=(0, -0.314, 0.438), mat=m_glass, bevel=0.002))

    # Full-width tubular chrome oven bar handle on standoffs
    objs.append(tube_obj("Stove_OvenBar", [(-0.32, -0.392, 0.605), (0.32, -0.392, 0.605)], 0.014, 16, m_chrome))
    for side in (-1, 1):
        objs.append(cyl_obj(f"Stove_Standoff_{side}", 0.013, 0.015, 0.062,
                            center=(side * 0.285, -0.362, 0.605), mat=m_chrome, segs=16, bevel=0.002, rot=(math.pi / 2, 0, 0)))

    # Angled front control console panel + 5 chunky round burner knobs
    objs.append(box_obj("Stove_Console", (0.78, 0.055, 0.115), center=(0, -0.312, 0.715),
                        mat=m_steel, bevel=0.008, rot=(math.radians(-16), 0, 0)))
    for i, kx in enumerate((-0.28, -0.14, 0.0, 0.14, 0.28)):
        objs.append(cyl_obj(f"Stove_KnobBase_{i}", 0.026, 0.022, 0.014,
                            center=(kx, -0.342, 0.712), mat=m_chrome, segs=24, bevel=0.002, rot=(math.radians(74), 0, 0)))
        objs.append(cyl_obj(f"Stove_Knob_{i}", 0.022, 0.020, 0.024,
                            center=(kx, -0.354, 0.708), mat=m_grate, segs=24, bevel=0.003, rot=(math.radians(74), 0, 0)))
        objs.append(box_obj(f"Stove_KnobFin_{i}", (0.010, 0.022, 0.042),
                            center=(kx, -0.364, 0.705), mat=m_chrome, bevel=0.002, rot=(math.radians(-16), 0, 0)))

    # Recessed black enamel cooktop pan + raised lip
    objs.append(box_obj("Stove_Cooktop", (0.78, 0.64, 0.028), center=(0, 0.015, 0.758), mat=m_steel, bevel=0.006))
    objs.append(box_obj("Stove_BurnerWell", (0.70, 0.54, 0.014), center=(0, 0.005, 0.770), mat=m_grate, bevel=0.004))

    # 4 cast-iron spider burner grates over circular burner heads & caps
    burners = [(-0.20, -0.13, 0.052), (0.20, -0.13, 0.044), (-0.20, 0.13, 0.046), (0.20, 0.13, 0.056)]
    for i, (bx, by, br) in enumerate(burners):
        objs.append(cyl_obj(f"Stove_BurnerHead_{i}", br, br * 0.92, 0.018, center=(bx, by, 0.784), mat=m_steel, segs=24, bevel=0.002))
        objs.append(cyl_obj(f"Stove_BurnerCap_{i}", br * 0.96, br * 0.96, 0.007, center=(bx, by, 0.796), mat=m_grate, segs=24, bevel=0.002))
        # Square outer cast-iron grate frame + 4 radial spider prongs
        gw = 0.125
        gz = 0.808
        for s in (-1, 1):
            objs.append(tube_obj(f"Stove_GrateX_{i}_{s}", [(bx - gw, by + s * gw, gz), (bx + gw, by + s * gw, gz)], 0.0075, 8, m_grate))
            objs.append(tube_obj(f"Stove_GrateY_{i}_{s}", [(bx + s * gw, by - gw, gz), (bx + s * gw, by + gw, gz)], 0.0075, 8, m_grate))
        for p in range(4):
            ang = math.pi / 4.0 + p * math.pi / 2.0
            ca, sa = math.cos(ang), math.sin(ang)
            objs.append(tube_obj(f"Stove_Prong_{i}_{p}",
                                 [(bx + ca * 0.045, by + sa * 0.045, gz + 0.004), (bx + ca * gw * 1.28, by + sa * gw * 1.28, gz + 0.002)],
                                 0.0065, 8, m_grate))
        objs.append(torus_obj(f"Stove_GrateRing_{i}", 0.068, 0.006, center=(bx, by, gz + 0.004), mat=m_grate, maj_seg=24, min_seg=8))

    # Raised rear backsplash with digital clock display
    objs.append(box_obj("Stove_Backsplash", (0.78, 0.065, 0.165), center=(0, 0.305, 0.852), mat=m_steel, bevel=0.010))
    objs.append(box_obj("Stove_Clock", (0.14, 0.008, 0.056), center=(0, 0.270, 0.875), mat=m_clock, bevel=0.002, smooth=False))

    return finalize_and_export(objs, "gas_stove.glb", target_dims=(0.78, 0.68, 0.94), exact_scale_axis="z", uv_scale=1.6)


def build_bed_frame():
    """15. bed_frame.glb — 1.62m W x 2.12m L x 1.10m H queen bed with paneled wood frame, duvet & pillows."""
    objs = []
    wood_img = tex_wood("Bed_Walnut_Tex", hex_rgb("#7a5133"), hex_rgb("#3e2414"), seed=14)
    m_wood = make_mat("Bed_Wood", hex_rgb("#5e3c24"), roughness=0.45, coat_weight=0.14, image=wood_img)
    m_mattress = make_mat("Bed_Mattress", hex_rgb("#f0eae0"), roughness=0.88, sheen_weight=0.35)
    fab_img = tex_fabric("Bed_Duvet_Tex", hex_rgb("#687e91"), contrast=0.05, seed=19)
    m_duvet = make_mat("Bed_Duvet", hex_rgb("#687e91"), roughness=0.88, sheen_weight=0.40, image=fab_img)
    m_sheet = make_mat("Bed_Sheet", hex_rgb("#f4efe5"), roughness=0.86, sheen_weight=0.30)

    # 4 corner posts (headboard at +Y back, footboard at -Y front!)
    for sx in (-0.77, 0.77):
        # Rear tall headboard posts (Z = 0 .. 1.10)
        objs.append(box_obj(f"Bed_PostR_{sx:+.2f}", (0.075, 0.075, 1.07), center=(sx, 1.02, 0.535), mat=m_wood, bevel=0.008))
        objs.append(cyl_obj(f"Bed_CapR_{sx:+.2f}", 0.048, 0.032, 0.036, center=(sx, 1.02, 1.082), mat=m_wood, segs=4, bevel=0.004, rot=(0, 0, math.pi / 4)))
        # Front footboard posts (Z = 0 .. 0.58)
        objs.append(box_obj(f"Bed_PostF_{sx:+.2f}", (0.075, 0.075, 0.55), center=(sx, -1.02, 0.275), mat=m_wood, bevel=0.008))
        objs.append(cyl_obj(f"Bed_CapF_{sx:+.2f}", 0.048, 0.032, 0.034, center=(sx, -1.02, 0.562), mat=m_wood, segs=4, bevel=0.004, rot=(0, 0, math.pi / 4)))
        # Side bed rails
        objs.append(box_obj(f"Bed_Rail_{sx:+.2f}", (0.046, 2.00, 0.16), center=(sx, 0.0, 0.29), mat=m_wood, bevel=0.008))

    # Paneled wood headboard (+Y) with stepped crown molding
    objs.append(box_obj("Bed_HeadBack", (1.50, 0.046, 0.68), center=(0, 1.02, 0.70), mat=m_wood, bevel=0.006))
    objs.append(box_obj("Bed_HeadCrown", (1.62, 0.095, 0.056), center=(0, 1.015, 1.045), mat=m_wood, bevel=0.010))
    objs.append(box_obj("Bed_HeadLowerRail", (1.50, 0.068, 0.070), center=(0, 1.02, 0.36), mat=m_wood, bevel=0.008))
    for px in (-0.48, 0.0, 0.48):
        objs.append(box_obj(f"Bed_HeadPanel_{px:+.2f}", (0.39, 0.028, 0.50), center=(px, 0.992, 0.70), mat=m_wood, bevel=0.010))

    # Paneled wood footboard (-Y)
    objs.append(box_obj("Bed_FootBack", (1.50, 0.044, 0.36), center=(0, -1.02, 0.36), mat=m_wood, bevel=0.006))
    objs.append(box_obj("Bed_FootCap", (1.60, 0.088, 0.046), center=(0, -1.02, 0.545), mat=m_wood, bevel=0.009))
    for px in (-0.48, 0.0, 0.48):
        objs.append(box_obj(f"Bed_FootPanel_{px:+.2f}", (0.39, 0.026, 0.24), center=(px, -0.994, 0.36), mat=m_wood, bevel=0.008))

    # Beveled queen mattress (Z = 0.28 .. 0.54)
    objs.append(box_obj("Bed_Mattress", (1.52, 1.98, 0.26), center=(0, 0.0, 0.41), mat=m_mattress, bevel=0.036, segments=3))

    # Sculpted draped folded duvet blanket layer hugging lower 68% of mattress
    bm_d = bmesh.new()
    nx, ny = 22, 18
    grid = []
    for j in range(ny + 1):
        ty = j / ny
        y = -1.00 + ty * 1.38  # covers foot up to Y = +0.38
        row = []
        for i in range(nx + 1):
            tx = i / nx
            u = tx * 2.0 - 1.0  # -1..1
            x = u * 0.805
            # Drape smoothly down sides of mattress
            abs_u = abs(u)
            if abs_u > 0.88:
                drop = ((abs_u - 0.88) / 0.12) ** 1.35 * 0.22
            else:
                drop = 0.0
            # Foot drape softly over end
            if ty < 0.08:
                drop = max(drop, ((0.08 - ty) / 0.08) ** 1.2 * 0.18)
            # Soft cloth ripples
            ripple = 0.012 * math.sin(u * 7.5 + ty * 2.5) * math.sin(ty * math.pi)
            z = 0.558 + ripple - drop
            row.append(bm_d.verts.new((x, y, z)))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            bm_d.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    duvet = create_obj("Bed_Duvet", bm_d, m_duvet, smooth=True)
    sol = duvet.modifiers.new("Solid", "SOLIDIFY")
    sol.thickness = 0.042
    sol.offset = 1.0
    add_subsurf(duvet, 1)
    objs.append(duvet)

    # Folded crisp ivory turned-down top sheet cuff
    objs.append(pillow_obj("Bed_TopSheetCuff", (1.58, 0.25, 0.068), center=(0, 0.36, 0.578),
                           mat=m_sheet, pinch=0.18, crown=0.14, nx=9, ny=4))

    # 2 plump staggered sleeping pillows propped softly against headboard
    for side, ryaw in [(-1, 5.0), (1, -4.0)]:
        objs.append(pillow_obj(f"Bed_Pillow_{side}", (0.64, 0.42, 0.175),
                               center=(side * 0.37, 0.72, 0.650), mat=m_sheet,
                               pinch=0.26, crown=0.24, rot=(math.radians(-22), math.radians(side * 3), math.radians(ryaw))))

    return finalize_and_export(objs, "bed_frame.glb", target_dims=(1.62, 2.12, 1.10), exact_scale_axis="x", uv_scale=1.5)


def build_toilet_vanity():
    """16. toilet_vanity.glb — 0.48m W x 0.72m D x 0.80m H ceramic porcelain toilet."""
    objs = []
    m_porc = make_mat("Toilet_Porcelain", hex_rgb("#f2f2ee"), roughness=0.11, coat_weight=0.92)
    m_chrome = make_mat("Chrome_Polished", hex_rgb("#d4d9df"), metallic=0.96, roughness=0.14)
    m_water = make_mat("Toilet_Water", hex_rgb("#a8c8d4"), roughness=0.05, alpha=0.72)

    # Sculpted pedestal base flaring cleanly on floor Z=0 -> rising into bowl neck
    ped_prof = [
        (0.118, 0.000), (0.116, 0.032), (0.095, 0.095), (0.082, 0.180),
        (0.092, 0.255), (0.138, 0.310), (0.178, 0.360),
    ]
    ped = lathe_obj("Toilet_Pedestal", ped_prof, 32, m_porc, center=(0, 0, 0), close_bottom=True)
    ped.scale = (0.94, 1.28, 1.0)
    ped.location = (0.0, -0.05, 0.0)
    objs.append(ped)

    # Twin ceramic bolt cover caps on floor base
    for side in (-1, 1):
        objs.append(sphere_obj(f"Toilet_BoltCap_{side}", 0.013, center=(side * 0.096, -0.06, 0.018),
                               mat=m_porc, segs=12, rings=8, scale=(1, 1, 0.7)))

    # Oval porcelain bowl rim (hollow interior descending to water gleam!)
    bowl_prof = [
        (0.005, 0.205), (0.068, 0.215), (0.105, 0.270), (0.134, 0.345), (0.138, 0.392),
        (0.182, 0.396), (0.188, 0.368), (0.175, 0.310), (0.140, 0.268),
    ]
    bowl = lathe_obj("Toilet_Bowl", bowl_prof, 36, m_porc, center=(0, 0, 0), close_bottom=True)
    bowl.scale = (0.96, 1.28, 1.0)
    bowl.location = (0.0, -0.10, 0.0)
    objs.append(bowl)

    # Inner water oval gleam
    wat = cyl_obj("Toilet_Water", 0.082, 0.082, 0.006, center=(0, 0, 0), mat=m_water, segs=24, bevel=0.001)
    wat.scale = (0.85, 1.25, 1.0)
    wat.location = (0.0, -0.10, 0.250)
    objs.append(wat)

    # Hinged flat oval seat ring & sculpted slightly proud closed lid (scale at origin BEFORE translating!)
    seat = torus_obj("Toilet_SeatRing", 0.142, 0.024, center=(0, 0, 0), mat=m_porc, maj_seg=36, min_seg=14)
    seat.scale = (1.02, 1.32, 0.42)
    seat.location = (0.0, -0.105, 0.402)
    objs.append(seat)

    lid = cyl_obj("Toilet_Lid", 0.166, 0.158, 0.022, center=(0, 0, 0), mat=m_porc, segs=36, bevel=0.008, bevel_segs=3)
    lid.scale = (1.02, 1.28, 1.0)
    lid.location = (0.0, -0.102, 0.420)
    objs.append(lid)
    # Hinge bridge connecting rear bowl to lid
    objs.append(box_obj("Toilet_HingeBar", (0.20, 0.055, 0.028), center=(0, 0.105, 0.415), mat=m_porc, bevel=0.008))

    # Rear bowl-to-tank shelf pedestal
    objs.append(box_obj("Toilet_Shelf", (0.30, 0.22, 0.22), center=(0, 0.19, 0.30), mat=m_porc, bevel=0.036, segments=3))

    # Rounded-corner porcelain rear tank + overhanging beveled lid
    objs.append(box_obj("Toilet_Tank", (0.44, 0.21, 0.35), center=(0, 0.225, 0.585), mat=m_porc, bevel=0.034, segments=3))
    objs.append(box_obj("Toilet_TankLid", (0.475, 0.236, 0.042), center=(0, 0.225, 0.778), mat=m_porc, bevel=0.016, segments=3))

    # Chrome side flush handle lever (front-left corner)
    objs.append(cyl_obj("Toilet_FlushMount", 0.016, 0.014, 0.018, center=(-0.155, 0.114, 0.70),
                        mat=m_chrome, segs=18, bevel=0.002, rot=(math.pi / 2, 0, 0)))
    objs.append(box_obj("Toilet_FlushLever", (0.068, 0.016, 0.014), center=(-0.190, 0.100, 0.696), mat=m_chrome, bevel=0.004))

    return finalize_and_export(objs, "toilet_vanity.glb", target_dims=(0.48, 0.72, 0.80), exact_scale_axis="z", uv_scale=2.2)


def build_peephole_frame():
    """17. peephole_frame.glb — 0.30m W x 0.04m D x 0.38m H ornate hollow iconic gold picture frame."""
    objs = []
    m_gold = make_mat("Frame_Gold", hex_rgb("#d6a72e"), metallic=0.88, roughness=0.26, coat_weight=0.2)
    m_gold_hi = make_mat("Frame_GoldBright", hex_rgb("#e8be42"), metallic=0.92, roughness=0.20)

    # True hollow rectangular frame centered at X=0, Z=0.19 (open center ~0.18m x 0.25m!)
    iw, ih = 0.088, 0.122
    cz = 0.190
    # 3 stepped molding concentric loops built cleanly from mitered tubes / profiles!
    molding_layers = [
        ("InnerBevel", 0.008, 0.008, -0.005, m_gold),
        ("PearlRidge", 0.022, 0.009, -0.011, m_gold_hi),
        ("OuterOgee", 0.036, 0.014, -0.006, m_gold),
        ("BackFlange", 0.040, 0.009, 0.008, m_gold),
    ]
    for tag, pad, rad, py, mat in molding_layers:
        hw = iw + pad
        hh = ih + pad
        pts = [(-hw, py, cz - hh), (hw, py, cz - hh), (hw, py, cz + hh), (-hw, py, cz + hh)]
        objs.append(tube_obj(f"Frame_{tag}", pts, rad, sides=10, mat=mat, closed=True))

    # Tiny beaded pearl dots lining the inner ridge
    for sx in (-1, 1):
        for k in range(11):
            pz = cz - ih - 0.018 + (2 * (ih + 0.018)) * k / 10.0
            objs.append(sphere_obj(f"Frame_BeadV_{sx}_{k}", 0.006, center=(sx * (iw + 0.018), -0.018, pz), mat=m_gold_hi, segs=8, rings=6))
    for sz in (-1, 1):
        for k in range(8):
            px = -iw - 0.018 + (2 * (iw + 0.018)) * k / 7.0
            objs.append(sphere_obj(f"Frame_BeadH_{sz}_{k}", 0.006, center=(px, -0.018, cz + sz * (ih + 0.018)), mat=m_gold_hi, segs=8, rings=6))

    # Ornate scrolled corner flourishes (4 symmetric clusters of C-scroll curls + rosettes!)
    for sx in (-1, 1):
        for sz in (-1, 1):
            cx, cz_c = sx * (iw + 0.038), cz + sz * (ih + 0.038)
            objs.append(sphere_obj(f"Frame_Rosette_{sx}_{sz}", 0.018, center=(cx, -0.014, cz_c),
                                   mat=m_gold_hi, segs=14, rings=10, scale=(1.0, 0.55, 1.0)))
            # Two curled scroll arcs hugging corner edge
            arc1 = []
            for t_i in range(12):
                a = math.radians(t_i * 22)
                arc1.append((cx - sx * 0.030 + sx * 0.022 * math.cos(a), -0.012, cz_c + sz * 0.024 * math.sin(a)))
            objs.append(tube_obj(f"Frame_ScrollA_{sx}_{sz}", arc1, 0.0065, sides=8, mat=m_gold_hi))
            arc2 = []
            for t_i in range(12):
                a = math.radians(t_i * 22)
                arc2.append((cx + sx * 0.024 * math.sin(a), -0.012, cz_c - sz * 0.030 + sz * 0.022 * math.cos(a)))
            objs.append(tube_obj(f"Frame_ScrollB_{sx}_{sz}", arc2, 0.0065, sides=8, mat=m_gold_hi))

    # Iconic top crest scallop & bottom pendant flourish
    for sz in (-1, 1):
        f_z = cz + sz * (ih + 0.046)
        objs.append(sphere_obj(f"Frame_Crest_{sz}", 0.020, center=(0, -0.013, f_z),
                               mat=m_gold_hi, segs=14, rings=10, scale=(1.45, 0.55, 0.85)))
        for sx in (-1, 1):
            pts = bezier_pts((0, -0.012, f_z), (sx * 0.028, -0.014, f_z + sz * 0.016),
                             (sx * 0.048, -0.012, f_z - sz * 0.006), (sx * 0.056, -0.010, f_z - sz * 0.018), steps=10)
            objs.append(tube_obj(f"Frame_CrestCurl_{sz}_{sx}", pts, 0.006, sides=8, mat=m_gold))

    return finalize_and_export(objs, "peephole_frame.glb", target_dims=(0.30, 0.04, 0.38), exact_scale_axis="z", uv_scale=4.0)


def build_dundie_trophy():
    """18. dundie_trophy.glb — 0.13m W x 0.13m D x 0.28m H gold Dundie trophy on walnut pedestal."""
    objs = []
    wood_img = tex_wood("Dundie_Walnut_Tex", hex_rgb("#4f2f1c"), hex_rgb("#24140a"), seed=15)
    m_walnut = make_mat("Dundie_Walnut", hex_rgb("#392012"), roughness=0.36, coat_weight=0.35, image=wood_img)
    m_gold = make_mat("Dundie_Gold", hex_rgb("#e8ba3a"), metallic=0.98, roughness=0.14)
    plate_img = tex_dundie_plate("Dundie_Plate_Tex")
    m_plate = make_mat("Dundie_Plate", hex_rgb("#d4a73a"), metallic=0.92, roughness=0.22, image=plate_img)

    # Tiered chamfered dark walnut pedestal base (Z = 0 .. 0.095)
    objs.append(box_obj("Dundie_Base1", (0.125, 0.125, 0.022), center=(0, 0, 0.011), mat=m_walnut, bevel=0.004))
    objs.append(box_obj("Dundie_Base2", (0.096, 0.096, 0.056), center=(0, 0, 0.050), mat=m_walnut, bevel=0.003))
    objs.append(box_obj("Dundie_Base3", (0.106, 0.106, 0.014), center=(0, 0, 0.085), mat=m_walnut, bevel=0.003))

    # Engraved front brass plate facing -Y
    objs.append(box_obj("Dundie_Plate", (0.072, 0.004, 0.036), center=(0, -0.049, 0.050), mat=m_plate, bevel=0.001, smooth=False))

    # Gold plinth dome atop pedestal
    objs.append(lathe_obj("Dundie_GoldBase", [(0.042, 0.092), (0.040, 0.100), (0.032, 0.108), (0.026, 0.114)],
                          28, m_gold, close_top=True))

    # Stylized gold triumphant businessman/award figure standing atop (Z = 0.112 .. 0.280)
    # Legs planted confidently apart
    for side in (-1, 1):
        foot_x = side * 0.014
        objs.append(box_obj(f"Dundie_Shoe_{side}", (0.013, 0.022, 0.008), center=(foot_x, -0.004, 0.116), mat=m_gold, bevel=0.003))
        objs.append(tube_obj(f"Dundie_Leg_{side}", [(foot_x, 0.0, 0.118), (side * 0.011, 0.0, 0.172)], [0.0075, 0.010], sides=12, mat=m_gold))

    # Tapered tailored suit torso & shoulders
    torso_prof = [(0.018, 0.168), (0.017, 0.184), (0.021, 0.205), (0.024, 0.222), (0.010, 0.230)]
    torso = lathe_obj("Dundie_Torso", torso_prof, 20, m_gold, close_bottom=True, close_top=True)
    torso.scale = (1.15, 0.68, 1.0)
    objs.append(torso)

    # Sculpted neck + head + hair swoop
    objs.append(cyl_obj("Dundie_Neck", 0.0065, 0.006, 0.014, center=(0, 0, 0.234), mat=m_gold, segs=12, bevel=0.001))
    objs.append(sphere_obj("Dundie_Head", 0.015, center=(0, -0.001, 0.252), mat=m_gold, segs=16, rings=12, scale=(0.88, 0.96, 1.12)))

    # Left arm angled down proudly holding small briefcase
    objs.append(tube_obj("Dundie_ArmL", [(-0.024, 0.0, 0.220), (-0.032, -0.004, 0.194), (-0.028, -0.008, 0.172)],
                         [0.0075, 0.0065, 0.0055], sides=10, mat=m_gold))
    objs.append(box_obj("Dundie_Briefcase", (0.009, 0.024, 0.018), center=(-0.030, -0.008, 0.160), mat=m_gold, bevel=0.002))

    # Right arm raised victoriously clutching tiny gold trophy/scroll overhead!
    objs.append(tube_obj("Dundie_ArmR", [(0.024, 0.0, 0.220), (0.034, -0.006, 0.242), (0.028, -0.008, 0.268)],
                         [0.0075, 0.0065, 0.0055], sides=10, mat=m_gold))
    objs.append(sphere_obj("Dundie_HandR", 0.0058, center=(0.028, -0.008, 0.270), mat=m_gold, segs=10, rings=8))
    objs.append(cyl_obj("Dundie_Scroll", 0.004, 0.007, 0.022, center=(0.028, -0.008, 0.280), mat=m_gold, segs=12, bevel=0.001))

    return finalize_and_export(objs, "dundie_trophy.glb", target_dims=(0.13, 0.13, 0.28), exact_scale_axis="z", uv_scale=6.0)


def build_basketball_hoop():
    """19. basketball_hoop.glb — 0.48m W x 0.36m D x 0.38m H mini indoor clear backboard hoop."""
    objs = []
    m_clear = make_mat("Hoop_ClearBoard", hex_rgb("#d6ecf8"), roughness=0.05, alpha=0.30, ior=1.52, coat_weight=0.95)
    m_frame = make_mat("Hoop_DarkFrame", hex_rgb("#1c1f24"), roughness=0.40)
    m_red = make_mat("Hoop_Red", hex_rgb("#d42420"), roughness=0.32)
    m_orange = make_mat("Hoop_Orange", hex_rgb("#eb5218"), metallic=0.38, roughness=0.30)
    m_net = make_mat("Hoop_NetWhite", hex_rgb("#f0efe8"), roughness=0.82)
    m_chrome = make_mat("Chrome_Polished", hex_rgb("#cfd5dc"), metallic=0.90, roughness=0.22)

    board_y = 0.125
    board_z = 0.230
    bw, bh = 0.48, 0.30

    # Clear beveled polycarbonate backboard
    objs.append(box_obj("Hoop_Backboard", (bw, 0.012, bh), center=(0, board_y, board_z), mat=m_clear, bevel=0.004))

    # Dark rounded outer bumper rim trim
    rim_pts = [(-bw/2, board_y, board_z - bh/2), (bw/2, board_y, board_z - bh/2),
               (bw/2, board_y, board_z + bh/2), (-bw/2, board_y, board_z + bh/2)]
    objs.append(tube_obj("Hoop_OuterTrim", rim_pts, 0.0085, sides=10, mat=m_frame, closed=True))

    # Red shooter's square frame painted on front face (-Y)
    sw, sh = 0.15, 0.115
    sq_z = board_z - 0.018
    sq_pts = [(-sw/2, board_y - 0.007, sq_z - sh/2), (sw/2, board_y - 0.007, sq_z - sh/2),
              (sw/2, board_y - 0.007, sq_z + sh/2), (-sw/2, board_y - 0.007, sq_z + sh/2)]
    objs.append(tube_obj("Hoop_ShooterSq", sq_pts, 0.0048, sides=8, mat=m_red, closed=True))

    # Over-the-door bracket hooks on rear (+Y)
    for side in (-1, 1):
        hx = side * 0.155
        pts = [(hx, board_y + 0.006, board_z + 0.06), (hx, board_y + 0.006, board_z + 0.155),
               (hx, board_y + 0.056, board_z + 0.155), (hx, board_y + 0.056, board_z + 0.095)]
        objs.append(tube_obj(f"Hoop_Hook_{side}", pts, 0.007, sides=8, mat=m_chrome, scale_b=1.8))

    # Orange steel rim mounting plate + spring bracket + tubular rim ring
    rim_r = 0.118
    rim_z = board_z - 0.072
    rim_y = board_y - 0.155
    objs.append(box_obj("Hoop_MountPlate", (0.095, 0.014, 0.072), center=(0, board_y - 0.012, rim_z), mat=m_orange, bevel=0.004))
    objs.append(box_obj("Hoop_MountArm", (0.078, 0.045, 0.022), center=(0, board_y - 0.032, rim_z), mat=m_orange, bevel=0.004))
    objs.append(torus_obj("Hoop_Rim", rim_r, 0.0095, center=(0, rim_y, rim_z), mat=m_orange, maj_seg=36, min_seg=12))

    # 12 net anchor hooks + tapered white diamond-woven cord net hanging down to Z=0.0!
    n_hooks = 12
    levels = 5
    z_levels = [rim_z - 0.008 - k * 0.037 for k in range(levels)]
    r_levels = [rim_r - 0.002, rim_r * 0.84, rim_r * 0.68, rim_r * 0.56, rim_r * 0.50]

    for i in range(n_hooks):
        a = math.tau * i / n_hooks
        # Small underside hook ring
        objs.append(torus_obj(f"Hoop_NetHook_{i}", 0.006, 0.0022,
                              center=(math.cos(a) * rim_r, rim_y + math.sin(a) * rim_r, rim_z - 0.010),
                              mat=m_orange, maj_seg=10, min_seg=6, rot=(math.pi / 2, 0, a)))

    # Diamond criss-cross cord strands
    for k in range(levels - 1):
        za, zb = z_levels[k], z_levels[k + 1]
        ra, rb = r_levels[k], r_levels[k + 1]
        off_a = (k % 2) * (math.pi / n_hooks)
        off_b = ((k + 1) % 2) * (math.pi / n_hooks)
        for i in range(n_hooks):
            ang_a = math.tau * i / n_hooks + off_a
            pa = (math.cos(ang_a) * ra, rim_y + math.sin(ang_a) * ra, za)
            for d_idx in (0, -1):
                ang_b = math.tau * (i + d_idx) / n_hooks + off_b
                pb = (math.cos(ang_b) * rb, rim_y + math.sin(ang_b) * rb, zb)
                objs.append(tube_obj(f"Hoop_Cord_{k}_{i}_{d_idx}", [pa, pb], 0.0026, sides=6, mat=m_net))

    return finalize_and_export(objs, "basketball_hoop.glb", target_dims=(0.48, 0.36, 0.38), exact_scale_axis="x", uv_scale=2.5)


def build_dna_helix():
    """20. dna_helix.glb — 0.22m W x 0.22m D x 0.56m H double-helix DNA sculpture on dark slate pedestal."""
    objs = []
    slate_img = tex_slate("Slate_Tex", seed=12)
    m_slate = make_mat("DNA_Slate", hex_rgb("#262a31"), roughness=0.72, image=slate_img)
    m_brass = make_mat("DNA_Gold", hex_rgb("#e0b23f"), metallic=0.92, roughness=0.22)
    m_silver = make_mat("DNA_Silver", hex_rgb("#cfd5dc"), metallic=0.94, roughness=0.18)
    m_blue = make_mat("DNA_Blue", hex_rgb("#1c60d4"), metallic=0.88, roughness=0.22, coat_weight=0.5)
    m_red = make_mat("DNA_Red", hex_rgb("#d42c3b"), metallic=0.88, roughness=0.22, coat_weight=0.5)

    # Stepped beveled dark slate circular pedestal + brass foot ring
    objs.append(cyl_obj("DNA_BaseRing", 0.110, 0.110, 0.008, center=(0, 0, 0.004), mat=m_brass, segs=44, bevel=0.002))
    objs.append(cyl_obj("DNA_Pedestal1", 0.106, 0.100, 0.036, center=(0, 0, 0.026), mat=m_slate, segs=44, bevel=0.005, bevel_segs=3))
    objs.append(cyl_obj("DNA_Pedestal2", 0.088, 0.082, 0.018, center=(0, 0, 0.053), mat=m_slate, segs=44, bevel=0.004, bevel_segs=3))

    # Two graceful twisting helical ribbons (1.7 full turns, Z = 0.060 .. 0.540)
    z0, z1 = 0.062, 0.542
    radius = 0.072
    turns = 1.7
    steps = 80
    pts_a, pts_b = [], []
    for i in range(steps + 1):
        t = i / steps
        ang = t * turns * math.tau
        zz = z0 + t * (z1 - z0)
        pts_a.append((math.cos(ang) * radius, math.sin(ang) * radius, zz))
        pts_b.append((math.cos(ang + math.pi) * radius, math.sin(ang + math.pi) * radius, zz))

    objs.append(ribbon_obj("DNA_StrandBlue", pts_a, 0.024, 0.009, mat=m_blue))
    objs.append(ribbon_obj("DNA_StrandRed", pts_b, 0.024, 0.009, mat=m_red))

    # Brass base sockets & top finial spheres
    for tag, pa in [("A", pts_a), ("B", pts_b)]:
        objs.append(cyl_obj(f"DNA_Socket_{tag}", 0.016, 0.012, 0.022, center=(pa[0][0], pa[0][1], 0.062), mat=m_brass, segs=18, bevel=0.002))
        objs.append(sphere_obj(f"DNA_Finial_{tag}", 0.015, center=pa[-1], mat=m_brass, segs=18, rings=12))

    # 14 horizontal base-pair rungs split cleanly at center with gold/silver alternating halves!
    n_rungs = 14
    for i in range(n_rungs):
        t = (i + 0.5) / n_rungs
        ang = t * turns * math.tau
        zz = z0 + t * (z1 - z0)
        pa = Vector((math.cos(ang) * radius, math.sin(ang) * radius, zz))
        pb = Vector((math.cos(ang + math.pi) * radius, math.sin(ang + math.pi) * radius, zz))
        mid = Vector((0.0, 0.0, zz))
        mat_l = m_brass if (i % 2 == 0) else m_silver
        mat_r = m_silver if (i % 2 == 0) else m_brass
        objs.append(tube_obj(f"DNA_RungA_{i}", [pa, mid], 0.0052, sides=12, mat=mat_l))
        objs.append(tube_obj(f"DNA_RungB_{i}", [mid, pb], 0.0052, sides=12, mat=mat_r))
        objs.append(sphere_obj(f"DNA_RungJoint_{i}", 0.0075, center=mid, mat=m_brass, segs=12, rings=8))

    return finalize_and_export(objs, "dna_helix.glb", target_dims=(0.22, 0.22, 0.56), exact_scale_axis="z", uv_scale=3.5)


def build_green_lantern():
    """21. green_lantern.glb — 0.20m W x 0.20m D x 0.32m H glowing emerald Power Battery lantern."""
    objs = []
    m_metal = make_mat("GL_Metal", hex_rgb("#0c6e34"), metallic=0.84, roughness=0.22, coat_weight=0.55)
    m_trim = make_mat("GL_DarkChrome", hex_rgb("#1c2420"), metallic=0.85, roughness=0.28)
    m_glass = make_mat("GL_EmeraldGlass", hex_rgb("#14d862"), roughness=0.08, alpha=0.68,
                       emission_color=(0.08, 1.0, 0.42), emission_strength=4.5)
    m_core = make_mat("GL_Core", hex_rgb("#9affbe"), roughness=0.05,
                      emission_color=(0.25, 1.0, 0.56), emission_strength=14.0)

    # Heavy beveled metallic green flared pedestal base (Z = 0 .. 0.068)
    base_prof = [
        (0.098, 0.000), (0.100, 0.012), (0.092, 0.022), (0.080, 0.028),
        (0.072, 0.048), (0.086, 0.058), (0.082, 0.068),
    ]
    objs.append(lathe_obj("GL_Base", base_prof, 36, m_metal, close_bottom=True, close_top=True))

    # Glowing emerald glass core cylinder + super-bright inner power orb
    objs.append(cyl_obj("GL_GlassCore", 0.068, 0.068, 0.145, center=(0, 0, 0.138), mat=m_glass, segs=36, bevel=0.004))
    objs.append(sphere_obj("GL_EnergyOrb", 0.036, center=(0, 0, 0.138), mat=m_core, segs=24, rings=16))

    # 4 recessed protective vertical dark-chrome cage struts
    for i in range(4):
        ang = math.pi / 4.0 + i * math.pi / 2.0
        cx, cy = math.cos(ang) * 0.074, math.sin(ang) * 0.074
        objs.append(cyl_obj(f"GL_Strut_{i}", 0.0065, 0.0065, 0.155, center=(cx, cy, 0.138), mat=m_trim, segs=12, bevel=0.001))

    # Flared beveled top turret cap (Z = 0.206 .. 0.278)
    top_prof = [
        (0.082, 0.206), (0.092, 0.218), (0.078, 0.232), (0.062, 0.246),
        (0.070, 0.262), (0.048, 0.274), (0.018, 0.278),
    ]
    objs.append(lathe_obj("GL_TopCap", top_prof, 36, m_metal, close_bottom=True, close_top=True))

    # Side handle lugs + curved arched carry handle reaching Z=0.320
    for side in (-1, 1):
        objs.append(cyl_obj(f"GL_Lug_{side}", 0.012, 0.012, 0.020, center=(side * 0.082, 0, 0.232),
                            mat=m_metal, segs=16, bevel=0.002, rot=(0, math.pi / 2, 0)))
    h_pts = bezier_pts((-0.088, 0, 0.232), (-0.092, 0, 0.325), (0.092, 0, 0.325), (0.088, 0, 0.232), steps=24)
    objs.append(tube_obj("GL_Handle", h_pts, 0.0075, sides=12, mat=m_metal))

    # Iconic front glowing Green Lantern emblem bezel projecting on -Y face!
    objs.append(torus_obj("GL_EmblemRing", 0.036, 0.0085, center=(0, -0.075, 0.138),
                          mat=m_metal, maj_seg=32, min_seg=12, rot=(math.pi / 2, 0, 0)))
    objs.append(torus_obj("GL_EmblemGlow", 0.028, 0.0045, center=(0, -0.078, 0.138),
                          mat=m_core, maj_seg=28, min_seg=10, rot=(math.pi / 2, 0, 0)))
    for sz in (-1, 1):
        objs.append(box_obj(f"GL_EmblemBar_{sz}", (0.072, 0.012, 0.011),
                            center=(0, -0.076, 0.138 + sz * 0.042), mat=m_metal, bevel=0.002))

    return finalize_and_export(objs, "green_lantern.glb", target_dims=(0.20, 0.20, 0.32), exact_scale_axis="z", uv_scale=4.0)


def build_trooper_statue():
    """22. trooper_statue.glb — 0.78m W x 0.56m D x 1.90m H stylized sci-fi white armored trooper statue."""
    objs = []
    m_white = make_mat("Trooper_White", hex_rgb("#eceff2"), roughness=0.16, coat_weight=0.90)
    m_suit = make_mat("Trooper_Suit", hex_rgb("#16181c"), roughness=0.72)
    m_visor = make_mat("Trooper_Visor", hex_rgb("#0b0d11"), roughness=0.06, coat_weight=0.95)
    m_gun = make_mat("Trooper_Gunmetal", hex_rgb("#262a30"), metallic=0.68, roughness=0.34)
    m_plinth = make_mat("Trooper_Plinth", hex_rgb("#1d2026"), roughness=0.52)

    # Heavy chamfered hexagonal/rectangular display plinth base at Z=0
    objs.append(box_obj("Trooper_Plinth", (0.58, 0.44, 0.062), center=(0, 0.0, 0.031), mat=m_plinth, bevel=0.016, segments=3))
    objs.append(box_obj("Trooper_PlinthTop", (0.52, 0.39, 0.012), center=(0, 0.0, 0.066), mat=m_gun, bevel=0.004))

    # Armored Boots + Shin Greaves + Knee Plates + Thighs (heroic wide stance!)
    stance = [(-1, -0.145, -0.02), (1, 0.145, 0.02)]
    for side, fx, fy in stance:
        yaw = math.radians(-side * 12)
        # Boot footplate
        objs.append(box_obj(f"Trooper_Boot_{side}", (0.115, 0.255, 0.072),
                            center=(fx, fy - 0.055, 0.106), mat=m_white, bevel=0.022, segments=3, rot=(0, 0, yaw)))
        objs.append(box_obj(f"Trooper_BootSole_{side}", (0.118, 0.258, 0.022),
                            center=(fx, fy - 0.055, 0.079), mat=m_suit, bevel=0.006, rot=(0, 0, yaw)))
        # Ankle joint
        objs.append(cyl_obj(f"Trooper_Ankle_{side}", 0.052, 0.052, 0.065, center=(fx, fy, 0.165), mat=m_suit, segs=18, bevel=0.002))
        # Tapered white shin greave
        objs.append(cyl_obj(f"Trooper_Shin_{side}", 0.058, 0.078, 0.34,
                            center=(fx * 0.94, fy, 0.355), mat=m_white, segs=22, bevel=0.014, bevel_segs=3,
                            rot=(math.radians(3), math.radians(-side * 4), 0)))
        # Black knee joint + chamfered knee cap
        objs.append(sphere_obj(f"Trooper_KneeJoint_{side}", 0.066, center=(fx * 0.90, fy - 0.01, 0.548), mat=m_suit, segs=16, rings=12))
        objs.append(box_obj(f"Trooper_KneePad_{side}", (0.105, 0.058, 0.115),
                            center=(fx * 0.90, fy - 0.062, 0.556), mat=m_white, bevel=0.018, segments=3))
        # Sculpted thigh armor plate
        objs.append(cyl_obj(f"Trooper_Thigh_{side}", 0.080, 0.098, 0.35,
                            center=(fx * 0.84, fy, 0.76), mat=m_white, segs=22, bevel=0.018, bevel_segs=3,
                            rot=(math.radians(-2), math.radians(-side * 4), 0)))

    # Black undersuit pelvis + armored white codpiece + utility belt with 6 ammo canisters!
    objs.append(box_obj("Trooper_PelvisCore", (0.29, 0.19, 0.18), center=(0, 0, 0.96), mat=m_suit, bevel=0.036, segments=3))
    objs.append(box_obj("Trooper_Codpiece", (0.18, 0.16, 0.15), center=(0, -0.055, 0.95), mat=m_white, bevel=0.028, segments=3))
    objs.append(box_obj("Trooper_HipBack", (0.31, 0.10, 0.15), center=(0, 0.075, 0.97), mat=m_white, bevel=0.026, segments=3))
    for side in (-1, 1):
        objs.append(box_obj(f"Trooper_HipSide_{side}", (0.065, 0.21, 0.13), center=(side * 0.165, 0.0, 0.98), mat=m_white, bevel=0.020))

    # Waist belt + 6 beveled power canisters + buckle box
    objs.append(cyl_obj("Trooper_Belt", 0.180, 0.180, 0.062, center=(0, 0, 1.058), mat=m_white, segs=28, bevel=0.010))
    objs.append(box_obj("Trooper_Buckle", (0.095, 0.048, 0.068), center=(0, -0.175, 1.058), mat=m_white, bevel=0.008))
    for ang_d in (-140, -100, -52, 52, 100, 140):
        ang = math.radians(ang_d - 90)
        objs.append(box_obj(f"Trooper_Canister_{ang_d}", (0.048, 0.040, 0.074),
                            center=(math.cos(ang) * 0.184, math.sin(ang) * 0.184, 1.055),
                            mat=m_white, bevel=0.008, rot=(0, 0, ang + math.pi / 2)))
    # Cylindrical thermal canister mounted on lower back belt
    objs.append(cyl_obj("Trooper_BackCan", 0.032, 0.032, 0.20, center=(0, 0.195, 1.062),
                        mat=m_white, segs=20, bevel=0.006, rot=(0, math.pi / 2, 0)))

    # Abdomen ribbed black flex undersuit + broad heroic chamfered breastplate
    objs.append(cyl_obj("Trooper_Abdomen", 0.148, 0.165, 0.18, center=(0, 0, 1.155), mat=m_suit, segs=24, bevel=0.008))
    for rz in (1.12, 1.16, 1.20):
        objs.append(torus_obj(f"Trooper_AbRib_{rz:.2f}", 0.155, 0.012, center=(0, 0, rz), mat=m_suit, maj_seg=28, min_seg=8))

    # Heroic breastplate + angled chest relief plates + collar + back pack
    chest = box_obj("Trooper_Chest", (0.41, 0.27, 0.31), center=(0, -0.01, 1.375), mat=m_white, bevel=0.056, segments=4)
    objs.append(chest)
    for side in (-1, 1):
        objs.append(box_obj(f"Trooper_PecPlate_{side}", (0.145, 0.045, 0.13),
                            center=(side * 0.095, -0.140, 1.40), mat=m_white, bevel=0.014, rot=(math.radians(-10), math.radians(side * 6), 0)))
    objs.append(box_obj("Trooper_Backpack", (0.28, 0.11, 0.26), center=(0, 0.152, 1.38), mat=m_white, bevel=0.024, segments=3))
    for side in (-1, 1):
        objs.append(cyl_obj(f"Trooper_BackVent_{side}", 0.028, 0.028, 0.14, center=(side * 0.075, 0.205, 1.39), mat=m_white, segs=16, bevel=0.006))
    # Shoulder strap bridge & neck seal ring
    objs.append(torus_obj("Trooper_NeckSeal", 0.088, 0.024, center=(0, 0, 1.545), mat=m_suit, maj_seg=28, min_seg=12))

    # Broad curved Pauldrons (layered shoulder domes)
    for side in (-1, 1):
        objs.append(sphere_obj(f"Trooper_Pauldron_{side}", 0.112, center=(side * 0.255, 0.0, 1.455),
                               mat=m_white, segs=22, rings=14, scale=(1.05, 1.15, 0.88), rot=(0, math.radians(side * 24), 0)))

    # LEFT ARM (relaxed heroic hang slightly outward)
    objs.append(cyl_obj("Trooper_BicepL", 0.068, 0.056, 0.25, center=(-0.278, 0.0, 1.305),
                        mat=m_white, segs=20, bevel=0.012, rot=(0, math.radians(-10), 0)))
    objs.append(sphere_obj("Trooper_ElbowL", 0.054, center=(-0.300, 0.0, 1.168), mat=m_suit, segs=16, rings=10))
    objs.append(cyl_obj("Trooper_GauntletL", 0.056, 0.044, 0.24, center=(-0.315, -0.048, 1.055),
                        mat=m_white, segs=20, bevel=0.010, rot=(math.radians(24), math.radians(-8), 0)))
    objs.append(sphere_obj("Trooper_HandL", 0.042, center=(-0.328, -0.102, 0.940), mat=m_suit, segs=14, rings=10, scale=(0.85, 1.0, 1.25)))

    # RIGHT ARM (bent forward gripping futuristic prop blaster silhouette!)
    objs.append(cyl_obj("Trooper_BicepR", 0.068, 0.056, 0.25, center=(0.275, -0.025, 1.308),
                        mat=m_white, segs=20, bevel=0.012, rot=(math.radians(16), math.radians(10), 0)))
    objs.append(sphere_obj("Trooper_ElbowR", 0.054, center=(0.292, -0.065, 1.185), mat=m_suit, segs=16, rings=10))
    objs.append(cyl_obj("Trooper_GauntletR", 0.055, 0.044, 0.24, center=(0.280, -0.165, 1.205),
                        mat=m_white, segs=20, bevel=0.010, rot=(math.radians(82), 0, math.radians(-8))))
    objs.append(sphere_obj("Trooper_HandR", 0.042, center=(0.262, -0.285, 1.215), mat=m_suit, segs=14, rings=10))

    # Prop sci-fi blaster carbine held diagonally across torso chest-ready pose (compact depth!)
    g_rot = (math.radians(-42), math.radians(-10), math.radians(38))
    objs.append(box_obj("Trooper_BlasterBody", (0.048, 0.28, 0.064), center=(0.195, -0.225, 1.295), mat=m_gun, bevel=0.008, rot=g_rot))
    objs.append(cyl_obj("Trooper_BlasterBarrel", 0.017, 0.019, 0.13, center=(0.125, -0.315, 1.405),
                        mat=m_gun, segs=16, bevel=0.003, rot=(math.pi / 2 + g_rot[0], g_rot[1], g_rot[2])))
    objs.append(cyl_obj("Trooper_BlasterScope", 0.015, 0.015, 0.12, center=(0.190, -0.215, 1.340),
                        mat=m_gun, segs=14, bevel=0.002, rot=(math.pi / 2 + g_rot[0], g_rot[1], g_rot[2])))
    objs.append(box_obj("Trooper_BlasterGrip", (0.036, 0.046, 0.088), center=(0.245, -0.205, 1.228), mat=m_gun, bevel=0.006, rot=(math.radians(15), 0, 0)))

    # Sculptural glossy white helmet (iconic flared cheeks, brow ridge, dark visor slit, chin vents!)
    hz = 1.715
    objs.append(sphere_obj("Trooper_HelmDome", 0.132, center=(0, 0.008, hz + 0.040),
                           mat=m_white, segs=32, rings=20, scale=(0.94, 1.08, 1.06)))
    # Flared lower jaw & twin side cheek armor pods
    objs.append(box_obj("Trooper_HelmJaw", (0.236, 0.195, 0.138), center=(0, -0.022, hz - 0.032), mat=m_white, bevel=0.046, segments=4))
    for side in (-1, 1):
        objs.append(sphere_obj(f"Trooper_HelmCheek_{side}", 0.068, center=(side * 0.088, -0.060, hz - 0.045),
                               mat=m_white, segs=18, rings=12, scale=(0.90, 1.28, 1.05)))
        # Side aerator/respirator pod
        objs.append(cyl_obj(f"Trooper_HelmPod_{side}", 0.024, 0.028, 0.042,
                            center=(side * 0.062, -0.118, hz - 0.072), mat=m_visor, segs=16, bevel=0.004, rot=(math.pi / 2, 0, math.radians(side * 12))))

    # Dark brow visor band + sculpted visor eye slit lenses + chin vent grille
    objs.append(torus_obj("Trooper_BrowBand", 0.116, 0.012, center=(0, -0.018, hz + 0.056),
                          mat=m_visor, maj_seg=32, min_seg=10, arc=math.pi * 0.92, rot=(0, 0, -math.pi * 0.96)))
    objs.append(box_obj("Trooper_VisorBridge", (0.168, 0.036, 0.038), center=(0, -0.116, hz + 0.018), mat=m_visor, bevel=0.012, segments=3))
    for side in (-1, 1):
        objs.append(sphere_obj(f"Trooper_VisorEye_{side}", 0.034, center=(side * 0.048, -0.118, hz + 0.016),
                               mat=m_visor, segs=16, rings=10, scale=(1.25, 0.55, 0.65), rot=(0, math.radians(-side * 12), math.radians(-side * 18))))
    # Triangular chin vocoder frown grille
    objs.append(box_obj("Trooper_ChinVent", (0.088, 0.024, 0.046), center=(0, -0.125, hz - 0.058), mat=m_visor, bevel=0.008))
    for i in range(5):
        vx = -0.028 + i * 0.014
        objs.append(box_obj(f"Trooper_ChinBar_{i}", (0.005, 0.012, 0.036), center=(vx, -0.136, hz - 0.058), mat=m_white, bevel=0.001))

    return finalize_and_export(objs, "trooper_statue.glb", target_dims=(0.78, 0.56, 1.90), exact_scale_axis="z", uv_scale=1.6)


def build_french_horn():
    """23. french_horn.glb — 0.38m W x 0.20m D x 0.42m H iconic royal-blue metallic French horn."""
    objs = []
    m_blue = make_mat("Horn_RoyalBlue", hex_rgb("#1658d8"), metallic=0.90, roughness=0.14, coat_weight=0.95)
    m_silver = make_mat("Horn_Silver", hex_rgb("#dce0e6"), metallic=0.96, roughness=0.12)
    m_gold_trim = make_mat("Horn_Brass", hex_rgb("#d4ab48"), metallic=0.92, roughness=0.22)

    # Coiled main tubing loops (2.5 overlapping helical loops resting in X-Z plane facing -Y)
    loop_pts = []
    loop_r = []
    n_pts = 110
    for i in range(n_pts + 1):
        t = i / n_pts
        ang = t * 2.25 * math.tau + 0.35
        # Varying loop radius creates authentic nested French horn coil density
        rad = 0.105 + 0.013 * math.sin(t * 3.0 * math.pi) - 0.010 * t
        x = math.cos(ang) * rad - 0.015
        z = 0.195 + math.sin(ang) * rad
        y = -0.025 + t * 0.064 + 0.010 * math.cos(ang * 2.0)
        loop_pts.append((x, y, z))
        loop_r.append(0.009 + 0.0068 * t)
    objs.append(tube_obj("Horn_MainCoil", loop_pts, loop_r, sides=16, mat=m_blue))

    # Secondary inner tuning crook slide loop
    crook_pts = bezier_pts((-0.075, -0.01, 0.155), (-0.095, -0.035, 0.270), (0.035, -0.035, 0.295), (0.070, 0.005, 0.205), steps=24)
    objs.append(tube_obj("Horn_Crook", crook_pts, 0.0095, sides=14, mat=m_blue))
    # Tiny brace struts bridging coils
    for ang_d in (45, 135, 225, 315):
        a = math.radians(ang_d)
        objs.append(tube_obj(f"Horn_Brace_{ang_d}",
                             [(-0.015 + math.cos(a) * 0.10, -0.025, 0.195 + math.sin(a) * 0.10),
                              (-0.015 + math.cos(a) * 0.112, 0.040, 0.195 + math.sin(a) * 0.112)],
                             0.0038, 8, m_silver))

    # Graceful swept flared bell curving cleanly into rear throat of Horn_BellFlare
    bell_pts = bezier_pts(
        loop_pts[-1],
        (0.092, 0.068, 0.165),
        (0.108, 0.060, 0.235),
        (0.072, 0.042, 0.278),
        steps=22,
    )
    bell_r = [0.0155 + 0.010 * (i / 22.0) for i in range(23)]
    objs.append(tube_obj("Horn_BellNeck", bell_pts, bell_r, sides=24, mat=m_blue, cap_ends=False))

    # Hollow real-thickness flared bell cone + rolled silver lip rim facing gracefully forward-right!
    bell_prof = [
        (0.024, -0.096), (0.033, -0.064), (0.052, -0.030), (0.082, -0.006),
        (0.106, 0.008), (0.110, 0.013), (0.102, 0.015),
        (0.076, -0.002), (0.044, -0.030), (0.026, -0.068), (0.018, -0.096),
    ]
    bell_xf_rot = (math.radians(72), math.radians(-16), math.radians(14))
    objs.append(lathe_obj("Horn_BellFlare", bell_prof, 44, m_blue,
                          center=(0.090, -0.026, 0.306), rot=bell_xf_rot))
    objs.append(torus_obj("Horn_BellRim", 0.106, 0.0044, center=(0.094, -0.037, 0.310),
                          mat=m_silver, maj_seg=44, min_seg=10, rot=bell_xf_rot))

    # Leadpipe + tapered turned silver mouthpiece extending left-upward
    lead_pts = bezier_pts(loop_pts[0], (-0.145, -0.042, 0.250), (-0.160, -0.052, 0.318), (-0.165, -0.052, 0.358), steps=18)
    objs.append(tube_obj("Horn_Leadpipe", lead_pts, [0.009 - 0.0028 * (i / 18.0) for i in range(19)], sides=14, mat=m_blue))
    mp_prof = [(0.006, 0.0), (0.0055, 0.018), (0.0085, 0.032), (0.013, 0.040), (0.011, 0.042), (0.005, 0.030)]
    objs.append(lathe_obj("Horn_Mouthpiece", mp_prof, 24, m_silver,
                          center=lead_pts[-1], rot=(math.radians(-6), math.radians(-10), 0)))

    # 3 rotary valve casings + silver caps + finger lever spatulas!
    for i, vx in enumerate((-0.052, -0.015, 0.022)):
        vz = 0.200
        objs.append(cyl_obj(f"Horn_Valve_{i}", 0.016, 0.016, 0.046, center=(vx, -0.015, vz),
                            mat=m_blue, segs=22, bevel=0.003, rot=(math.pi / 2, 0, 0)))
        objs.append(cyl_obj(f"Horn_ValveCap_{i}", 0.014, 0.014, 0.010, center=(vx, -0.040, vz),
                            mat=m_silver, segs=22, bevel=0.002, rot=(math.pi / 2, 0, 0)))
        # Lever key spatula
        objs.append(box_obj(f"Horn_Key_{i}", (0.011, 0.006, 0.044), center=(vx, -0.052, vz + 0.038),
                            mat=m_silver, bevel=0.002, rot=(math.radians(-14), 0, 0)))
        objs.append(box_obj(f"Horn_KeyPaddle_{i}", (0.016, 0.008, 0.022), center=(vx, -0.058, vz + 0.062),
                            mat=m_gold_trim, bevel=0.003, rot=(math.radians(-14), 0, 0)))

    return finalize_and_export(objs, "french_horn.glb", target_dims=(0.38, 0.20, 0.42), exact_scale_axis="z", uv_scale=4.0)


def build_crossed_swords():
    """24. crossed_swords.glb — 0.96m W x 0.10m D x 0.72m H ornate wall-mounted crossed broadswords."""
    objs = []
    wood_img = tex_wood("Plaque_Oak_Tex", hex_rgb("#4f3320"), hex_rgb("#26160b"), seed=18)
    m_oak = make_mat("Sword_Oak", hex_rgb("#3a2415"), roughness=0.44, coat_weight=0.22, image=wood_img)
    m_felt = make_mat("Sword_Crimson", hex_rgb("#68181e"), roughness=0.90, sheen_weight=0.3)
    m_steel = make_mat("Sword_Steel", hex_rgb("#cbd2d9"), metallic=0.96, roughness=0.20)
    m_brass = make_mat("Sword_Brass", hex_rgb("#cc9f38"), metallic=0.92, roughness=0.26)
    m_leather = make_mat("Sword_Leather", hex_rgb("#2c1b12"), roughness=0.64)

    cz = 0.35
    # Central dark oak diamond plaque mount (rotated 45°) facing -Y, recessed cleanly behind swords!
    objs.append(box_obj("Swords_Plaque", (0.28, 0.034, 0.28), center=(0, 0.038, cz),
                        mat=m_oak, bevel=0.010, rot=(0, math.pi / 4, 0)))
    objs.append(box_obj("Swords_Felt", (0.20, 0.012, 0.20), center=(0, 0.020, cz),
                        mat=m_felt, bevel=0.004, rot=(0, math.pi / 4, 0)))
    # Brass diamond perimeter trim frame + 4 corner dome studs
    d = 0.195
    trim_pts = [(0, 0.016, cz - d), (d, 0.016, cz), (0, 0.016, cz + d), (-d, 0.016, cz)]
    objs.append(tube_obj("Swords_PlaqueTrim", trim_pts, 0.0085, sides=8, mat=m_brass, closed=True))
    for px, pz in [(0, cz - d + 0.028), (d - 0.028, cz), (0, cz + d - 0.028), (-d + 0.028, cz)]:
        objs.append(sphere_obj(f"Swords_Stud_{px:.2f}_{pz:.2f}", 0.0095, center=(px, 0.010, pz), mat=m_brass, segs=12, rings=8))

    # Build 2 complete intersecting medieval broadswords at ±49° from vertical, cleanly in front of plaque!
    for side, y_off in [(-1, -0.010), (1, -0.036)]:
        ang = math.radians(side * 49)
        sword_parts = []
        # Tapered double-edged forged steel blade with diamond cross-section & central fuller groove
        bm = bmesh.new()
        z_secs = [
            (0.0, 0.028, 0.010),
            (0.32, 0.024, 0.0085),
            (0.56, 0.018, 0.0068),
            (0.68, 0.002, 0.0018),
        ]
        rings = []
        for zz, hw, ht in z_secs:
            # 6-point beveled diamond blade with fuller pinch
            r_pts = [
                (-hw, 0.0, zz), (-hw * 0.25, -ht * 0.65, zz), (0.0, -ht, zz),
                (hw * 0.25, -ht * 0.65, zz), (hw, 0.0, zz),
                (hw * 0.25, ht * 0.65, zz), (0.0, ht, zz), (-hw * 0.25, ht * 0.65, zz),
            ]
            rings.append([bm.verts.new(p) for p in r_pts])
        for k in range(len(rings) - 1):
            for i in range(8):
                ni = (i + 1) % 8
                bm.faces.new((rings[k][i], rings[k][ni], rings[k + 1][ni], rings[k + 1][i]))
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
        blade = create_obj(f"Sword_Blade_{side}", bm, m_steel, smooth=False)
        sword_parts.append(blade)

        # Central fuller recess strip visually deepened (tiny dark steel groove ridge? skip, keep crisp bevel!)
        # Sculpted flared brass crossguard with curled quillon tips
        sword_parts.append(box_obj(f"Sword_GuardCenter_{side}", (0.072, 0.028, 0.026), center=(0, 0, -0.008), mat=m_brass, bevel=0.006))
        guard_pts = bezier_pts((-0.125, 0, 0.018), (-0.075, 0, -0.012), (0.075, 0, -0.012), (0.125, 0, 0.018), steps=18)
        sword_parts.append(tube_obj(f"Sword_Crossguard_{side}", guard_pts, [0.012 - 0.002 * math.sin(i / 18 * math.pi) for i in range(19)], sides=10, mat=m_brass))
        for qx in (-0.125, 0.125):
            sword_parts.append(sphere_obj(f"Sword_Quillon_{side}_{qx}", 0.014, center=(qx, 0, 0.018), mat=m_brass, segs=12, rings=8))

        # Fluted leather-wrapped grip + brass wire bands
        sword_parts.append(cyl_obj(f"Sword_Grip_{side}", 0.016, 0.018, 0.145, center=(0, 0, -0.088), mat=m_leather, segs=16, bevel=0.004))
        for bz in (-0.038, -0.070, -0.102, -0.134):
            sword_parts.append(torus_obj(f"Sword_Wire_{side}_{bz:.2f}", 0.0175, 0.0028, center=(0, 0, bz), mat=m_brass, maj_seg=18, min_seg=6))

        # Heavy beveled brass round wheel pommel + finial peen
        sword_parts.append(cyl_obj(f"Sword_Pommel_{side}", 0.032, 0.032, 0.024, center=(0, 0, -0.180),
                                   mat=m_brass, segs=24, bevel=0.006, rot=(math.pi / 2, 0, 0)))
        sword_parts.append(sphere_obj(f"Sword_Peen_{side}", 0.009, center=(0, 0, -0.214), mat=m_brass, segs=10, rings=8))

        # Position entire sword crossed symmetrically through plaque center!
        # Blade points upward-outward so pommels rest lower-left/lower-right framing plaque
        xf = Matrix.Translation((0.0, y_off, cz)) @ Euler((0, ang, 0), "XYZ").to_matrix().to_4x4() @ Matrix.Translation((0, 0, -0.16))
        for sp in sword_parts:
            sp.matrix_world = xf @ sp.matrix_world
            objs.append(sp)

    return finalize_and_export(objs, "crossed_swords.glb", target_dims=(0.96, 0.10, 0.72), exact_scale_axis="x", uv_scale=2.2)


def build_pub_tap_tower():
    """25. pub_tap_tower.glb — 0.48m W x 0.24m D x 0.52m H polished brushed-chrome 4-tap draft beer tower."""
    objs = []
    m_chrome = make_mat("Tap_BrushedChrome", hex_rgb("#cfd6dd"), metallic=0.96, roughness=0.17)
    m_brass = make_mat("Tap_Brass", hex_rgb("#cca03d"), metallic=0.92, roughness=0.22)
    m_black = make_mat("Tap_Nozzle", hex_rgb("#191b1f"), roughness=0.55)
    handle_mats = [
        ("AmberAle", make_mat("Tap_Amber", hex_rgb("#7a4420"), roughness=0.34, coat_weight=0.5)),
        ("EmeraldStout", make_mat("Tap_Emerald", hex_rgb("#145e34"), roughness=0.18, coat_weight=0.85)),
        ("CrimsonLager", make_mat("Tap_Crimson", hex_rgb("#8a1f24"), roughness=0.20, coat_weight=0.85)),
        ("RoyalBlonde", make_mat("Tap_Blonde", hex_rgb("#c9983c"), roughness=0.30, coat_weight=0.55)),
    ]

    # Thick circular flanged base collar + 6 hex mounting bolts at Z=0
    objs.append(cyl_obj("Tap_Flange", 0.088, 0.086, 0.016, center=(0, 0, 0.008), mat=m_chrome, segs=36, bevel=0.003))
    objs.append(cyl_obj("Tap_BaseCollar", 0.062, 0.052, 0.024, center=(0, 0, 0.026), mat=m_chrome, segs=32, bevel=0.004))
    for i in range(6):
        ang = math.tau * i / 6.0
        objs.append(cyl_obj(f"Tap_Bolt_{i}", 0.007, 0.007, 0.009,
                            center=(math.cos(ang) * 0.072, math.sin(ang) * 0.072, 0.019),
                            mat=m_chrome, segs=6, bevel=0.001))

    # Central brushed-chrome vertical pedestal pipe + machined T-junction hub collar
    objs.append(cyl_obj("Tap_Pipe", 0.044, 0.044, 0.285, center=(0, 0, 0.172), mat=m_chrome, segs=36, bevel=0.002))
    objs.append(cyl_obj("Tap_THubV", 0.050, 0.050, 0.095, center=(0, 0, 0.318), mat=m_chrome, segs=32, bevel=0.005))
    # Horizontal crossbar pipe + domed chrome end caps (total width 0.48m!)
    objs.append(cyl_obj("Tap_Crossbar", 0.040, 0.040, 0.440, center=(0, 0, 0.318),
                        mat=m_chrome, segs=36, bevel=0.003, rot=(0, math.pi / 2, 0)))
    for side in (-1, 1):
        objs.append(sphere_obj(f"Tap_EndCap_{side}", 0.040, center=(side * 0.220, 0, 0.318),
                               mat=m_chrome, segs=24, rings=14, scale=(0.48, 1.0, 1.0)))
        objs.append(torus_obj(f"Tap_EndRing_{side}", 0.041, 0.004, center=(side * 0.214, 0, 0.318),
                              mat=m_brass, maj_seg=28, min_seg=8, rot=(0, math.pi / 2, 0)))

    # 4 evenly spaced forward-projecting faucets + distinct colorful wooden/resin tap handles!
    for i, tx in enumerate((-0.165, -0.055, 0.055, 0.165)):
        # Shank collar projecting forward (-Y)
        objs.append(cyl_obj(f"Tap_Shank_{i}", 0.017, 0.014, 0.068, center=(tx, -0.062, 0.318),
                            mat=m_chrome, segs=20, bevel=0.002, rot=(math.pi / 2, 0, 0)))
        objs.append(cyl_obj(f"Tap_Body_{i}", 0.015, 0.016, 0.036, center=(tx, -0.098, 0.318),
                            mat=m_brass, segs=18, bevel=0.002, rot=(math.pi / 2, 0, 0)))
        # Curved downward pouring spout + black nozzle lip
        spout_pts = bezier_pts((tx, -0.106, 0.316), (tx, -0.132, 0.312), (tx, -0.142, 0.285), (tx, -0.142, 0.262), steps=10)
        objs.append(tube_obj(f"Tap_Spout_{i}", spout_pts, [0.010 - 0.002 * (k / 10.0) for k in range(11)], sides=12, mat=m_chrome))
        objs.append(cyl_obj(f"Tap_Nozzle_{i}", 0.0085, 0.0075, 0.012, center=(tx, -0.142, 0.258), mat=m_black, segs=14, bevel=0.001))

        # Bonnet pivot nut + brass ferrule stem angled slightly back (all 4 seated cleanly on bonnet!)
        tilt = math.radians(-10)
        objs.append(cyl_obj(f"Tap_Bonnet_{i}", 0.011, 0.011, 0.024, center=(tx, -0.098, 0.338), mat=m_brass, segs=14, bevel=0.002))
        tag, hm = handle_mats[i]
        base_y, base_z = -0.098, 0.348
        mid_off = 0.084
        # For Rx(tilt), local (0,0,+h) maps to (0, -h*sin(tilt), h*cos(tilt))
        cy = base_y - mid_off * math.sin(tilt)
        cz_h = base_z + mid_off * math.cos(tilt)
        # Distinct handle silhouettes!
        if i == 0:
            # Carved wooden barrel handle
            prof = [(0.009, 0.0), (0.014, 0.025), (0.020, 0.075), (0.019, 0.125), (0.014, 0.155), (0.008, 0.168)]
            objs.append(lathe_obj(f"Tap_Handle_{tag}", prof, 24, hm, center=(tx, base_y, base_z), rot=(tilt, 0, 0), close_top=True))
        elif i == 1:
            # Emerald tapered resin paddle
            objs.append(box_obj(f"Tap_Handle_{tag}", (0.036, 0.020, 0.168), center=(tx, cy, cz_h), mat=hm, bevel=0.008, rot=(tilt, 0, 0)))
        elif i == 2:
            # Crimson turned teardrop handle
            prof = [(0.009, 0.0), (0.011, 0.045), (0.022, 0.100), (0.021, 0.132), (0.012, 0.158), (0.004, 0.168)]
            objs.append(lathe_obj(f"Tap_Handle_{tag}", prof, 24, hm, center=(tx, base_y, base_z), rot=(tilt, 0, 0), close_top=True))
        else:
            # Honey oak hexagonal paddle handle
            objs.append(cyl_obj(f"Tap_Handle_{tag}", 0.012, 0.022, 0.165, center=(tx, cy, cz_h), mat=hm, segs=6, bevel=0.004, rot=(tilt, 0, 0)))
        # Brass front medallion badge on handle
        badge_h = 0.105
        objs.append(cyl_obj(f"Tap_Badge_{i}", 0.012, 0.012, 0.006,
                            center=(tx, base_y - badge_h * math.sin(tilt) - 0.017, base_z + badge_h * math.cos(tilt)),
                            mat=m_brass, segs=18, bevel=0.001, rot=(math.pi / 2 + tilt, 0, 0)))

    return finalize_and_export(objs, "pub_tap_tower.glb", target_dims=(0.48, 0.24, 0.52), exact_scale_axis="z", uv_scale=3.0)


def build_jukebox():
    """26. jukebox.glb — 0.84m W x 0.56m D x 1.48m H vintage Wurlitzer-style neon pub jukebox."""
    objs = []
    wood_img = tex_wood("Juke_Walnut_Tex", hex_rgb("#6d3e23"), hex_rgb("#31190c"), seed=23)
    m_walnut = make_mat("Juke_Walnut", hex_rgb("#4f2d19"), roughness=0.30, coat_weight=0.55, image=wood_img)
    m_ebony = make_mat("Juke_Ebony", hex_rgb("#171514"), roughness=0.42)
    m_chrome = make_mat("Chrome_Polished", hex_rgb("#d6dce2"), metallic=0.96, roughness=0.12)
    m_glass = make_mat("Juke_Glass", hex_rgb("#1c2430"), roughness=0.08, alpha=0.08, coat_weight=0.85)
    m_gold_disc = make_mat("Juke_GoldVinyl", hex_rgb("#f0bc2e"), metallic=0.92, roughness=0.18,
                           emission_color=(0.85, 0.62, 0.12), emission_strength=0.35)
    m_red_cloth = make_mat("Juke_SpeakerCloth", hex_rgb("#6b1b1c"), roughness=0.88,
                           emission_color=(0.95, 0.26, 0.14), emission_strength=0.95)

    m_cyan = make_mat("Juke_NeonCyan", hex_rgb("#24ebff"), emission_color=(0.12, 0.92, 1.0), emission_strength=9.5)
    m_magenta = make_mat("Juke_NeonMagenta", hex_rgb("#ff2ea8"), emission_color=(1.0, 0.18, 0.65), emission_strength=9.5)
    m_amber = make_mat("Juke_NeonAmber", hex_rgb("#ffb324"), emission_color=(1.0, 0.68, 0.12), emission_strength=9.5)
    m_btn_cream = make_mat("Juke_ButtonGlow", hex_rgb("#fff1c6"), emission_color=(1.0, 0.88, 0.56), emission_strength=3.0)

    strips_img = tex_jukebox_strips("Jukebox_Strips_Tex")
    m_strips = make_mat("Jukebox_Strips", hex_rgb("#e5d5a6"), roughness=0.30,
                        emission_color=(0.9, 0.82, 0.62), emission_strength=1.1, image=strips_img, emit_image="same")

    # Dark ebony plinth kickplate feet at Z=0
    objs.append(box_obj("Juke_Kickplate", (0.76, 0.50, 0.085), center=(0, 0.0, 0.0425), mat=m_ebony, bevel=0.012))

    # Main walnut lower cabinet body (Z = 0.08 .. 1.06) + semicircular arch dome crown (center Z = 1.06, R = 0.42!)
    objs.append(box_obj("Juke_BodyLower", (0.82, 0.54, 0.98), center=(0, 0.01, 0.57), mat=m_walnut, bevel=0.024, segments=3))
    objs.append(cyl_obj("Juke_ArchCrown", 0.41, 0.41, 0.54, center=(0, 0.01, 1.06),
                        mat=m_walnut, segs=44, bevel=0.022, bevel_segs=3, rot=(math.pi / 2, 0, 0)))

    # Helper to build seamless full U-arch path wrapping up left pilaster, over dome top, down right pilaster
    def arch_pts(half_w, z_base, z_spring, y_pos, n_arc=32):
        pts = [( -half_w, y_pos, z_base), (-half_w, y_pos, z_spring)]
        for i in range(1, n_arc):
            ang = math.pi - math.pi * (i / n_arc)
            pts.append((math.cos(ang) * half_w, y_pos, z_spring + math.sin(ang) * half_w))
        pts.extend([(half_w, y_pos, z_spring), (half_w, y_pos, z_base)])
        return pts

    # Sweeping rainbow neon tubing ribs (outer cyan, middle magenta, inner amber) separated by chrome ribs!
    objs.append(tube_obj("Juke_ChromeOuter", arch_pts(0.415, 0.09, 1.06, -0.258), 0.018, sides=12, mat=m_chrome))
    objs.append(tube_obj("Juke_NeonCyan", arch_pts(0.382, 0.11, 1.06, -0.272), 0.018, sides=12, mat=m_cyan))
    objs.append(tube_obj("Juke_ChromeMid1", arch_pts(0.354, 0.11, 1.06, -0.276), 0.009, sides=10, mat=m_chrome))
    objs.append(tube_obj("Juke_NeonMagenta", arch_pts(0.328, 0.11, 1.06, -0.274), 0.017, sides=12, mat=m_magenta))
    objs.append(tube_obj("Juke_ChromeMid2", arch_pts(0.302, 0.11, 1.06, -0.276), 0.009, sides=10, mat=m_chrome))
    objs.append(tube_obj("Juke_NeonAmber", arch_pts(0.278, 0.11, 1.06, -0.270), 0.015, sides=12, mat=m_amber))

    # Recessed dark interior record display bay cleanly Proud of front cabinet face (-0.260) inside upper arch!
    objs.append(cyl_obj("Juke_DisplayBack", 0.255, 0.255, 0.022, center=(0, -0.254, 1.03),
                        mat=m_ebony, segs=36, bevel=0.004, rot=(math.pi / 2, 0, 0)))
    # Full unobstructed gleaming gold vinyl platter + magenta label + chrome spindle + tonearm!
    objs.append(cyl_obj("Juke_GoldVinyl", 0.148, 0.148, 0.010, center=(0, -0.270, 1.055),
                        mat=m_gold_disc, segs=40, bevel=0.002, rot=(math.radians(90), 0, 0)))
    objs.append(cyl_obj("Juke_VinylLabel", 0.050, 0.050, 0.013, center=(0, -0.272, 1.055),
                        mat=m_magenta, segs=28, bevel=0.001, rot=(math.radians(90), 0, 0)))
    objs.append(cyl_obj("Juke_VinylSpindle", 0.009, 0.009, 0.018, center=(0, -0.276, 1.055),
                        mat=m_chrome, segs=12, bevel=0.001, rot=(math.radians(90), 0, 0)))
    # Chrome curved tonearm sweeping gracefully onto vinyl platter
    objs.append(tube_obj("Juke_Tonearm", [(0.155, -0.274, 0.96), (0.130, -0.282, 1.07), (0.044, -0.280, 1.055)],
                         0.006, 10, m_chrome))
    # Clear arched glass record window bay cover cleanly in front of vinyl & tonearm
    objs.append(cyl_obj("Juke_GlassWindow", 0.258, 0.258, 0.005, center=(0, -0.288, 1.03),
                        mat=m_glass, segs=36, bevel=0.002, rot=(math.pi / 2, 0, 0)))

    # Horizontal chrome-bezel title/selector button strip across waist (Z = 0.65 .. 0.84)
    objs.append(box_obj("Juke_SelectorBezel", (0.56, 0.052, 0.21), center=(0, -0.268, 0.745), mat=m_chrome, bevel=0.010))
    objs.append(box_obj("Juke_Strips", (0.48, 0.012, 0.105), center=(0, -0.292, 0.785), mat=m_strips, bevel=0.002, smooth=False))
    # Two rows of tiny glowing cream selection push-buttons
    for row_z in (0.695, 0.668):
        for i in range(10):
            bx = -0.18 + i * 0.040
            objs.append(box_obj(f"Juke_Btn_{row_z:.2f}_{i}", (0.022, 0.018, 0.018),
                                center=(bx, -0.295, row_z), mat=m_btn_cream, bevel=0.003))

    # Lower arched chrome speaker grille (9 vertical sculpted chrome ribs over glowing warm-red cloth!)
    objs.append(box_obj("Juke_SpeakerCloth", (0.48, 0.022, 0.48), center=(0, -0.262, 0.365), mat=m_red_cloth, bevel=0.008))
    objs.append(box_obj("Juke_SpeakerFrame", (0.53, 0.032, 0.036), center=(0, -0.270, 0.610), mat=m_chrome, bevel=0.008))
    objs.append(box_obj("Juke_SpeakerBaseTrim", (0.53, 0.032, 0.032), center=(0, -0.270, 0.125), mat=m_chrome, bevel=0.008))
    for i in range(9):
        gx = -0.20 + i * 0.050
        objs.append(box_obj(f"Juke_GrilleRib_{i}", (0.016, 0.036, 0.475), center=(gx, -0.276, 0.368), mat=m_chrome, bevel=0.005))

    # Iconic side chrome speed-line fins wrapping lower body sides
    for side in (-1, 1):
        for sz in (0.28, 0.38, 0.48):
            objs.append(box_obj(f"Juke_SpeedFin_{side}_{sz:.2f}", (0.026, 0.40, 0.018),
                                center=(side * 0.416, 0.02, sz), mat=m_chrome, bevel=0.005))

    return finalize_and_export(objs, "jukebox.glb", target_dims=(0.84, 0.56, 1.48), exact_scale_axis="z", uv_scale=1.5)


# ---------------------------------------------------------------------------
# Registry & Main Runner + Optional QA Contact Sheet Renderer
# ---------------------------------------------------------------------------

BUILDERS = [
    ("tufted_sofa", build_tufted_sofa),
    ("armchair", build_armchair),
    ("office_chair", build_office_chair),
    ("exec_chair", build_exec_chair),
    ("dining_chair", build_dining_chair),
    ("barstool", build_barstool),
    ("desk_lamp", build_desk_lamp),
    ("floor_lamp", build_floor_lamp),
    ("tiffany_lamp", build_tiffany_lamp),
    ("coffee_mug", build_coffee_mug),
    ("potted_plant", build_potted_plant),
    ("monitor_pc", build_monitor_pc),
    ("retro_fridge", build_retro_fridge),
    ("gas_stove", build_gas_stove),
    ("bed_frame", build_bed_frame),
    ("toilet_vanity", build_toilet_vanity),
    ("peephole_frame", build_peephole_frame),
    ("dundie_trophy", build_dundie_trophy),
    ("basketball_hoop", build_basketball_hoop),
    ("dna_helix", build_dna_helix),
    ("green_lantern", build_green_lantern),
    ("trooper_statue", build_trooper_statue),
    ("french_horn", build_french_horn),
    ("crossed_swords", build_crossed_swords),
    ("pub_tap_tower", build_pub_tap_tower),
    ("jukebox", build_jukebox),
]


def render_contact_sheets(generated_files):
    """Render two crisp EEVEE contact sheets of all exported .glb files for visual QA."""
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    batches = [generated_files[:13], generated_files[13:]]
    for b_idx, batch in enumerate(batches):
        if not batch:
            continue
        clear_scene()
        scene = bpy.context.scene
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.resolution_x = 1600
        scene.render.resolution_y = 900
        scene.render.resolution_percentage = 100
        scene.render.image_settings.file_format = "PNG"
        scene.eevee.taa_render_samples = 16 if hasattr(scene.eevee, "taa_render_samples") else 16

        # Neutral studio backdrop
        world = bpy.data.worlds.new("PreviewWorld")
        scene.world = world
        nt = world.node_tree
        if nt is not None:
            bg = nt.nodes.get("Background")
            if bg:
                bg.inputs["Color"].default_value = (0.14, 0.16, 0.20, 1.0)
                bg.inputs["Strength"].default_value = 0.85

        # Studio lights
        for name, energy, rot in [
            ("Key", 4.0, (math.radians(52), 0, math.radians(-35))),
            ("Fill", 1.8, (math.radians(65), 0, math.radians(135))),
            ("Rim", 2.4, (math.radians(40), 0, math.radians(180))),
        ]:
            ld = bpy.data.lights.new(name, "SUN")
            ld.energy = energy
            lo = bpy.data.objects.new(name, ld)
            lo.rotation_euler = rot
            scene.collection.objects.link(lo)

        # Floor grid plane
        m_floor = make_mat("PreviewFloor", hex_rgb("#262b34"), roughness=0.72)
        box_obj("Floor", (20.0, 20.0, 0.04), center=(0, 0, -0.02), mat=m_floor, bevel=0.0, smooth=False)

        cols = 5
        spacing_x = 1.95
        spacing_y = 2.35
        for idx, glb_path in enumerate(batch):
            bpy.ops.import_scene.gltf(filepath=glb_path)
            imported = [o for o in bpy.context.selected_objects if o.type == "MESH"]
            if not imported:
                continue
            # Normalize preview thumbnail height to ~1.05m visually so every asset reads unobstructed!
            mn = Vector((1e9, 1e9, 1e9))
            mx = Vector((-1e9, -1e9, -1e9))
            for o in imported:
                for corner in o.bound_box:
                    wc = o.matrix_world @ Vector(corner)
                    mn.x = min(mn.x, wc.x); mn.y = min(mn.y, wc.y); mn.z = min(mn.z, wc.z)
                    mx.x = max(mx.x, wc.x); mx.y = max(mx.y, wc.y); mx.z = max(mx.z, wc.z)
            sz = mx - mn
            max_dim = max(sz.x, sz.y, sz.z, 1e-4)
            sf = 1.05 / max_dim
            col = idx % cols
            row = idx // cols
            tx = (col - (cols - 1) * 0.5) * spacing_x
            ty = (1.0 - row) * spacing_y
            cx = 0.5 * (mn.x + mx.x)
            cy = 0.5 * (mn.y + mx.y)
            parent = bpy.data.objects.new(f"Cell_{idx}", None)
            scene.collection.objects.link(parent)
            for o in imported:
                o.parent = parent
            parent.scale = (sf, sf, sf)
            parent.location = (tx - cx * sf, ty - cy * sf, -mn.z * sf)
            parent.rotation_euler = (0, 0, math.radians(-18))

        cam_d = bpy.data.cameras.new("Cam")
        cam_d.lens = 35
        cam = bpy.data.objects.new("Cam", cam_d)
        cam.location = (0.0, -10.5, 6.2)
        cam.rotation_euler = (math.radians(58), 0, 0)
        scene.collection.objects.link(cam)
        scene.camera = cam

        out_png = os.path.join(PREVIEW_DIR, f"sheet_{b_idx + 1}.png")
        scene.render.filepath = out_png
        bpy.ops.render.render(write_still=True)
        print(f"[PREVIEW] Saved {out_png}")


def main():
    argv = sys.argv
    args = argv[argv.index("--") + 1:] if "--" in argv else []
    only = None
    do_preview = "--preview" in args
    if "--only" in args:
        i = args.index("--only")
        if i + 1 < len(args):
            only = {s.strip() for s in args[i + 1].split(",") if s.strip()}

    os.makedirs(OUT_DIR, exist_ok=True)
    results = []
    failed = []
    for name, fn in BUILDERS:
        if only and name not in only:
            continue
        clear_scene()
        try:
            out_path, sz, fsize = fn()
            results.append((name, out_path, sz, fsize))
        except Exception as exc:
            failed.append((name, str(exc)))
            print(f"[FAIL] {name}: {exc}")
            traceback.print_exc()

    print("\n=== SUMMARY ===")
    print(f"Generated: {len(results)} / {len(BUILDERS) if not only else len(only)}")
    if failed:
        print(f"Failed ({len(failed)}): {failed}")
        sys.exit(1)

    if do_preview:
        all_paths = [r[1] for r in results]
        render_contact_sheets(all_paths)


if __name__ == "__main__":
    main()
