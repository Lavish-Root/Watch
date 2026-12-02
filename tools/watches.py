"""Spatial Horology: every watch, the cushion and the box, built from numbers and rendered in Cycles.

Run with Blender's Python module (pip install bpy==4.2.23 on Python 3.11) from the kit's site folder:

    python3.11 tools/watches.py                 # everything into tools/render
    python3.11 tools/watches.py --only w1 --what top,cushion --samples 32

What it writes, per watch: <id>_top.png (straight down, cut out, 2:3), <id>_cushion.png (on the velvet roll, cut out
with its shadow, square), and for the signature watch <id>_top_nohands.png with each hand alone on a square
(<id>_hand_hour.png, _minute, _second) so the page can set them to the visitor's own time. Also cushion.png (the roll
alone), box.png (the box, open), detail_movement.png and detail_crown.png, and geometry.json: where each dial sits on
each picture, which the page reads through tools/prepare.mjs.

Units are millimetres. The watches are the house's own designs: nothing on them is copied from any maker, and the dials
carry no words, only the house's small applied mark.
"""
import bpy, bmesh, json, math, os, sys
from math import cos, sin, pi, radians
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

# ---------------------------------------------------------------- the collection

GOLD = (1.0, 0.78, 0.45)
ROSE = (0.98, 0.70, 0.56)
STEEL = (0.80, 0.80, 0.82)
BLACK_PVD = (0.10, 0.10, 0.11)

WATCHES = [
    # The signature watch: open-worked movement in a rose gold case on black leather. The page opens on it.
    dict(id="w1", name="Calibre Ouvert", metal=ROSE, case_d=41, dial="skeleton", dial_color=(0.02, 0.02, 0.025),
         hands="sword", hand_metal=ROSE, strap="leather", strap_color=(0.012, 0.011, 0.010), grain="calf",
         stitch=(0.012, 0.011, 0.010), bezel="polished"),
    # Ivory enamel, yellow gold, chestnut leather: the dress watch.
    dict(id="w2", name="Heure Ivoire", metal=GOLD, case_d=38, dial="enamel", dial_color=(0.86, 0.82, 0.72),
         hands="leaf", hand_metal=GOLD, indices="dots", strap="leather", strap_color=(0.20, 0.085, 0.035), grain="calf",
         stitch=(0.55, 0.42, 0.28), bezel="polished"),
    # Midnight sunray in steel on a steel bracelet.
    dict(id="w3", name="Minuit", metal=STEEL, case_d=40, dial="sunray", dial_color=(0.012, 0.03, 0.085),
         hands="dauphine", hand_metal=STEEL, indices="baton", strap="bracelet", bezel="polished"),
    # Forest green sunray in yellow gold on green leather.
    dict(id="w4", name="Forêt", metal=GOLD, case_d=39, dial="sunray", dial_color=(0.012, 0.07, 0.04),
         hands="dauphine", hand_metal=GOLD, indices="baton", strap="leather", strap_color=(0.025, 0.05, 0.03),
         grain="calf", stitch=(0.025, 0.05, 0.03), bezel="polished"),
    # Salmon dial with small seconds, steel, grey suede.
    dict(id="w5", name="Saumon", metal=STEEL, case_d=39, dial="sunray", dial_color=(0.62, 0.30, 0.20),
         hands="leaf", hand_metal=STEEL, indices="baton", subseconds=True, strap="leather",
         strap_color=(0.16, 0.16, 0.16), grain="suede", stitch=(0.16, 0.16, 0.16), bezel="polished"),
    # Black on black: ceramic-black case, black dial, gold hands.
    dict(id="w6", name="Nuit Noire", metal=BLACK_PVD, case_d=42, dial="matte", dial_color=(0.015, 0.015, 0.016),
         hands="sword", hand_metal=GOLD, indices="baton", index_metal=GOLD, strap="leather",
         strap_color=(0.014, 0.014, 0.015), grain="calf", stitch=(0.55, 0.45, 0.30), bezel="polished"),
]

# The time every still shows: ten past ten and thirty-five seconds, the hands framing the house's mark.
STILL_TIME = (10, 9, 35)

ARGS = dict(out=os.path.join(os.path.dirname(os.path.abspath(__file__)), "render"), only=None, what=None, samples=96)
argv = sys.argv[1:]
for i, a in enumerate(argv):
    if a.startswith("--"):
        ARGS[a[2:]] = argv[i + 1] if i + 1 < len(argv) else True
ARGS["samples"] = int(ARGS["samples"])
WHAT = set((ARGS["what"] or "top,cushion,hands,details,box,roll").split(","))
os.makedirs(ARGS["out"], exist_ok=True)

# ---------------------------------------------------------------- scene and materials

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = ARGS["samples"]
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 10
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.glossy_bounces = 6
    sc.cycles.transmission_bounces = 8
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    w = bpy.data.worlds.new("World")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.045, 0.043, 0.04, 1)
    bg.inputs["Strength"].default_value = 1.0
    return sc


def principled(name, color=(0.8, 0.8, 0.8), metallic=0.0, rough=0.4, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    for k, v in kw.items():
        b.inputs[k].default_value = v if not isinstance(v, tuple) else (*v, 1) if len(v) == 3 else v
    return m, b


def metal(name, color, rough=0.12, brushed=False):
    m, b = principled(name, color, 1.0, rough)
    if brushed:
        # Circular graining: the tangent runs round the watch's axis, so the highlight lies in rays.
        nt = m.node_tree
        t = nt.nodes.new("ShaderNodeTangent")
        t.direction_type = "RADIAL"
        t.axis = "Z"
        nt.links.new(t.outputs["Tangent"], b.inputs["Tangent"])
        b.inputs["Anisotropic"].default_value = 0.85
        b.inputs["Roughness"].default_value = 0.32
    return m


def dial_material(name, color, kind):
    if kind == "sunray":
        m = metal(name, color, brushed=True)
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Metallic"].default_value = 0.72
        b.inputs["Coat Weight"].default_value = 0.3
        b.inputs["Coat Roughness"].default_value = 0.08
        return m
    if kind == "enamel":
        m, b = principled(name, color, 0.0, 0.18)
        b.inputs["Coat Weight"].default_value = 1.0
        b.inputs["Coat Roughness"].default_value = 0.02
        b.inputs["Subsurface Weight"].default_value = 0.15
        return m
    m, b = principled(name, color, 0.0, 0.6)
    return m


def leather(name, color, grain):
    m, b = principled(name, color, 0.0, 0.42 if grain != "suede" else 0.95)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    bump = nt.nodes.new("ShaderNodeBump")
    if grain == "croc":
        v = nt.nodes.new("ShaderNodeTexVoronoi")
        v.feature = "DISTANCE_TO_EDGE"
        v.inputs["Scale"].default_value = 0.42
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (1.0, 0.55, 1.0)
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], v.inputs["Vector"])
        ramp = nt.nodes.new("ShaderNodeMapRange")
        ramp.inputs["From Max"].default_value = 0.12
        nt.links.new(v.outputs["Distance"], ramp.inputs["Value"])
        nt.links.new(ramp.outputs["Result"], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = 0.55
        b.inputs["Roughness"].default_value = 0.28
        b.inputs["Coat Weight"].default_value = 0.35
        b.inputs["Coat Roughness"].default_value = 0.2
    else:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = 1.8 if grain == "calf" else 9.0
        n.inputs["Detail"].default_value = 8.0
        nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        nt.links.new(n.outputs["Fac"], bump.inputs["Height"])
        bump.inputs["Strength"].default_value = 0.18 if grain == "calf" else 0.35
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    if grain == "suede":
        b.inputs["Sheen Weight"].default_value = 0.8
        b.inputs["Sheen Roughness"].default_value = 0.5
    return m


def velvet(name, color):
    m, b = principled(name, color, 0.0, 0.85)
    b.inputs["Sheen Weight"].default_value = 1.0
    b.inputs["Sheen Roughness"].default_value = 0.3
    b.inputs["Sheen Tint"].default_value = (0.75, 0.7, 0.64, 1)
    nt = m.node_tree
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 30.0
    n.inputs["Detail"].default_value = 4.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    nt.links.new(n.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def glass(name):
    """Sapphire as a clear sheet with a gleam at grazing angles: rays pass straight through, so the dial is seen as it
    is (a refracting solid hid the indices from the denoiser), and the crystal shows only where it catches the light."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    gl = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = 0.02
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.05
    mx = nt.nodes.new("ShaderNodeMixShader")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(lw.outputs["Fresnel"], mx.inputs["Fac"])
    nt.links.new(tr.outputs["BSDF"], mx.inputs[1])
    nt.links.new(gl.outputs["BSDF"], mx.inputs[2])
    nt.links.new(mx.outputs["Shader"], out.inputs["Surface"])
    return m


def emit_plane(name, size, loc, strength, color=(1, 1, 1), aim=(0, 0, 0)):
    """A glowing panel facing aim. Its light is set by its brightness, not a wattage, so it is the same at any scale."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = (size[0], size[1], 1)
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("Z", "Y").to_euler()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = strength
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(e.outputs["Emission"], out.inputs["Surface"])
    o.data.materials.append(m)
    o.visible_camera = False
    o.visible_shadow = False
    return o


def studio(scale=1.0):
    """A watch photographer's tent turned inside out: the ceiling over the lens kept dark, so a flat dial shows its
    own colour rather than a mirror of the light, and the light coming from the sides, low, where the bezel, the
    case and the indices pick it up as long highlights."""
    s = scale
    warm = (1.0, 0.94, 0.86)
    emit_plane("key", (220 * s, 220 * s), (-190 * s, -150 * s, 170 * s), 3.2, warm)
    emit_plane("fill", (180 * s, 180 * s), (210 * s, 40 * s, 140 * s), 1.1, (0.92, 0.95, 1.0))
    emit_plane("strip_l", (26 * s, 300 * s), (-170 * s, 20 * s, 95 * s), 6.0)
    emit_plane("strip_r", (26 * s, 300 * s), (170 * s, 20 * s, 95 * s), 4.0)
    emit_plane("rim", (300 * s, 34 * s), (0, 210 * s, 70 * s), 3.0, warm)
    emit_plane("front", (300 * s, 34 * s), (0, -220 * s, 60 * s), 1.6, warm)
    # A faint glow overhead, so polished flats read as dark steel and gold rather than black holes.
    emit_plane("ceiling", (500 * s, 500 * s), (0, 0, 420 * s), 0.12, warm)


# ---------------------------------------------------------------- geometry helpers

def obj_from_bm(name, bm, mat=None, smooth=True, sharp=35):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
        if sharp is not None:
            me.set_sharp_from_angle(angle=radians(sharp))
    if mat:
        me.materials.append(mat)
    return o


def lathe(name, profile, mat=None, seg=160, mod=None, sharp=35):
    """Turns a closed (r, z) profile round the Z axis. mod(theta, r, z) can move a point's radius (flutes, teeth)."""
    bm = bmesh.new()
    rings = []
    for k in range(seg):
        th = 2 * pi * k / seg
        ring = []
        for (r, z) in profile:
            rr = mod(th, r, z) if mod else r
            ring.append(bm.verts.new((rr * cos(th), rr * sin(th), z)))
        rings.append(ring)
    n = len(profile)
    for k in range(seg):
        a, b = rings[k], rings[(k + 1) % seg]
        for i in range(n - 1):
            try:
                bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name, bm, mat, sharp=sharp)


def rounded(r0, r1, z0, z1, e):
    """A closed lathe profile for a ring (r0 inner, r1 outer) or a disc (r0 = 0) with rounded corners of size e."""
    q = []
    def arc(cx, cz, a0, a1, n=4):
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n
            q.append((cx + e * cos(a), cz + e * sin(a)))
    if r0 <= 0:
        q.append((0.0, z0))
        arc(r1 - e, z0 + e, -pi / 2, 0)
        arc(r1 - e, z1 - e, 0, pi / 2)
        q.append((0.0, z1))
    else:
        arc(r0 + e, z0 + e, pi, 3 * pi / 2)
        arc(r1 - e, z0 + e, -pi / 2, 0)
        arc(r1 - e, z1 - e, 0, pi / 2)
        arc(r0 + e, z1 - e, pi / 2, pi)
        q.append(q[0])
    return q


def box(name, size, loc, mat=None, bevel=0.2, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = obj_from_bm(name, bm, mat, sharp=None)
    o.location = loc
    o.rotation_euler = rot
    if bevel:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 3
        m.harden_normals = True
    return o


def prism(name, outline, z0, z1, mat=None, bevel=0.1, ridge=0.0):
    """A flat shape (list of (x, y)) given thickness; ridge raises its centre line so a hand catches light in facets."""
    bm = bmesh.new()
    bot = [bm.verts.new((x, y, z0)) for x, y in outline]
    top = [bm.verts.new((x, y, z1 + (ridge * max(0, 1 - abs(x) / (max(abs(p[0]) for p in outline) + 1e-6))))) for x, y in outline]
    bm.faces.new(bot[::-1])
    bm.faces.new(top)
    n = len(outline)
    for i in range(n):
        bm.faces.new((bot[i], bot[(i + 1) % n], top[(i + 1) % n], top[i]))
    if ridge:
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj_from_bm(name, bm, mat, sharp=20)
    if bevel:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 2
    return o


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    for o in objs:
        for m in list(o.modifiers):
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    return o


def on_path(o, path):
    """Bends a strap built straight along +Y (y = distance along it, z = thickness) onto path(s) -> (y, z, angle)."""
    for v in o.data.vertices:
        s, t = v.co.y, v.co.z
        py, pz, a = path(s)
        # The thickness stands out along the path's normal.
        v.co.y = py - t * sin(a)
        v.co.z = pz + t * cos(a)


def strap_path(y0, z0, kind):
    """Where a strap goes after the lugs: gently over a wrist when lying flat, or round the velvet roll."""
    if kind == "flat":
        R = 140.0
        def f(s):
            a = s / R
            return y0 + R * sin(a), z0 - R * (1 - cos(a)), -a
        return f
    # Round the roll: the roll's top is at z = 0.4, its axis at z = 0.4 - RP.
    RP = 44.0
    cz = 0.4 - RP
    a0 = math.atan2(y0, z0 - cz)
    r0 = math.hypot(y0, z0 - cz)
    def g(s):
        k = min(1.0, s / 18.0)
        k = k * k * (3 - 2 * k)
        rr = r0 + (RP + 0.2 - r0) * k
        a = a0 + s / ((r0 + rr) / 2)
        return rr * sin(a), cz + rr * cos(a), -a
    return g


def strap_piece(name, width0, width1, length, thick, mat, stitch_mat=None, end="tip"):
    """One half of a strap, straight along +Y from 0 to length, thickness along +Z, its edges rounded."""
    bm = bmesh.new()
    NS, NW = 90, 10
    grid = []
    for i in range(NS + 1):
        s = length * i / NS
        w = width0 + (width1 - width0) * (s / length)
        if end == "tip" and s > length - width1 * 0.5:
            u = (s - (length - width1 * 0.5)) / (width1 * 0.5)
            w = w * math.sqrt(max(0.0, 1 - u * u))
        row = []
        for j in range(NW + 1):
            x = -w / 2 + w * j / NW
            row.append(x)
        grid.append((s, row))
    top, bot = [], []
    for s, row in grid:
        tr, br = [], []
        for j, x in enumerate(row):
            edge = abs(2 * j / NW - 1)
            dome = thick * (1 - 0.35 * edge ** 4)
            tr.append(bm.verts.new((x, s, dome)))
            br.append(bm.verts.new((x, s, 0.0)))
        top.append(tr)
        bot.append(br)
    for i in range(NS):
        for j in range(NW):
            bm.faces.new((top[i][j], top[i][j + 1], top[i + 1][j + 1], top[i + 1][j]))
            bm.faces.new((bot[i][j], bot[i + 1][j], bot[i + 1][j + 1], bot[i][j + 1]))
        bm.faces.new((top[i][0], top[i + 1][0], bot[i + 1][0], bot[i][0]))
        bm.faces.new((top[i][NW], bot[i][NW], bot[i + 1][NW], top[i + 1][NW]))
    for i in (0, NS):
        for j in range(NW):
            try:
                f = bm.faces.new((top[i][j], bot[i][j], bot[i][j + 1], top[i][j + 1]))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj_from_bm(name, bm, mat, sharp=60)
    parts = [o]
    if stitch_mat:
        # Saddle stitches a millimetre in from each edge.
        st = []
        s = 1.2
        while s < length - (width1 * 0.6 if end == "tip" else 1.5):
            w = width0 + (width1 - width0) * (s / length)
            for side in (-1, 1):
                st.append(box(f"{name}_st", (0.42, 1.25, 0.25), (side * (w / 2 - 1.05), s, thick * 0.97), stitch_mat, bevel=0.08))
            s += 2.0
        if st:
            parts.append(join(st, f"{name}_stitch"))
    return parts


# ---------------------------------------------------------------- a watch

def hand_shape(kind, length, width, tail=0.0):
    L, W = length, width
    if kind == "dauphine":
        return [(0, -tail), (W * 0.5, 0), (W * 0.5 * 0.55, L * 0.28), (0, L), (-W * 0.5 * 0.55, L * 0.28), (-W * 0.5, 0)]
    if kind == "leaf":
        pts = []
        for i in range(13):
            u = i / 12
            pts.append((W * 0.5 * math.sin(pi * (0.08 + 0.92 * u)) ** 0.8 * (1 - u * 0.15), L * u))
        right = pts
        left = [(-x, y) for x, y in pts[::-1]][1:-1]
        return [(0, -tail)] + right + left
    # sword
    return [(W * 0.32, -tail), (W * 0.5, L * 0.15), (W * 0.42, L * 0.82), (0, L), (-W * 0.42, L * 0.82), (-W * 0.5, L * 0.15), (-W * 0.32, -tail)]


def build_watch(cfg, mode):
    """mode 'flat' (lying straight, for the cut-outs) or 'roll' (round the velvet roll)."""
    R = cfg["case_d"] / 2
    mt = cfg["metal"]
    case_m = metal("case", mt, 0.1)
    brushed_m = metal("case_brushed", mt, 0.28)
    hand_m = metal("hands", cfg.get("hand_metal", mt), 0.08)
    idx_m = metal("indices", cfg.get("index_metal", cfg.get("hand_metal", mt)), 0.06)
    o = {}
    # Case middle with a polished flank, and the caseback.
    # The case is a ring: open over the dial, with the movement's well below it.
    well = 0.7 if cfg["dial"] == "skeleton" else 4.6
    o["case"] = lathe("case", [(0.0, -1.6), (R * 0.82, -1.6), (R * 0.9, -0.6), (R * 0.985, 0.6), (R, 2.0), (R, 4.8),
                               (R * 0.985, 6.2), (R * 0.95, 6.9), (R * 0.86, 6.9), (R * 0.86, well), (0.0, well)], case_m)
    # Bezel: a polished step or a fluted ring.
    flutes = cfg.get("bezel") == "fluted"
    mod = (lambda th, r, z: r - (0.16 * (0.5 + 0.5 * cos(th * 90)) if z > 7.9 else 0)) if flutes else None
    o["bezel"] = lathe("bezel", [(R * 0.86, 6.6), (R * 0.97, 6.6), (R * 0.985, 7.2), (R * 0.97, 8.1), (R * 0.93, 8.6),
                                 (R * 0.875, 8.7), (R * 0.86, 8.2), (R * 0.86, 6.6)], case_m, seg=720 if flutes else 160, mod=mod)
    o["crystal"] = lathe("crystal", [(0.0, 7.8), (R * 0.875, 7.8), (R * 0.875, 8.9), (R * 0.6, 9.15), (0.0, 9.25)], glass("glass"), sharp=None)
    o["crystal"].visible_shadow = False
    # Crown at three o'clock, knurled, with its tube.
    cr = lathe("crown", rounded(0, 3.1, 0, 3.2, 0.5), case_m, seg=96,
               mod=lambda th, r, z: r - (0.32 * (0.5 + 0.5 * cos(th * 28)) if r > 2.6 and 0.6 < z < 2.6 else 0))
    cr.rotation_euler = (0, radians(90), 0)
    cr.location = (R + 0.6, 0, 3.4)
    tube = lathe("tube", rounded(0, 1.4, 0, 1.6, 0.2), case_m, seg=48)
    tube.rotation_euler = (0, radians(90), 0)
    tube.location = (R - 0.6, 0, 3.4)
    o["crown"] = join([cr, tube], "crown")
    # Lugs: four arms that curve down to the strap's spring bars.
    sw = 20 if R >= 20 else 19
    lugs = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            bm = bmesh.new()
            NL = 14
            pts = []
            for i in range(NL + 1):
                u = i / NL
                y = R * 0.72 + (R * 0.28 + 7.0) * u
                zt = 6.3 - 3.0 * u ** 1.7
                zb = 1.2 + 0.6 * u
                w = 3.3 - 0.5 * u
                xc = sx * (sw / 2 + 1.7)
                pts.append((xc - w / 2, xc + w / 2, sy * y, zt, zb))
            rows = []
            for (x0, x1, y, zt, zb) in pts:
                rows.append([bm.verts.new((x0, y, zb)), bm.verts.new((x1, y, zb)), bm.verts.new((x1, y, zt)), bm.verts.new((x0, y, zt))])
            for i in range(NL):
                a, b = rows[i], rows[i + 1]
                for k in range(4):
                    bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
            bm.faces.new(rows[0][::-1])
            bm.faces.new(rows[-1])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            lg = obj_from_bm("lug", bm, case_m, sharp=None)
            bv = lg.modifiers.new("bevel", "BEVEL")
            bv.width = 0.55
            bv.segments = 4
            bv.harden_normals = True
            lugs.append(lg)
    o["lugs"] = join(lugs, "lugs")

    # The dial and what sits on it.
    dial_r = R * 0.86
    dz = 5.4
    dial_objs = []
    if cfg["dial"] == "skeleton":
        dial_objs += skeleton(R, dz, cfg)
    else:
        dm = dial_material("dial", cfg["dial_color"], cfg["dial"])
        dial = lathe("dial", [(0.0, dz - 0.4), (dial_r, dz - 0.4), (dial_r, dz), (0.0, dz)], dm, sharp=None)
        dial_objs.append(dial)
        if cfg.get("subseconds"):
            sub = lathe("sub", [(0.0, dz - 0.25), (R * 0.2, dz - 0.25), (R * 0.2, dz + 0.01), (0.0, dz + 0.01)],
                        principled("sub", tuple(c * 0.82 for c in cfg["dial_color"]), 0.0, 0.55)[0], sharp=None)
            sub.location = (0, -R * 0.42, 0)
            dial_objs.append(sub)
    # The rehaut: a sloped ring round the dial with the minute track printed as raised ticks.
    rh_col = (0.08, 0.08, 0.085) if cfg["dial"] in ("skeleton", "matte") else tuple(min(1, c * 1.05) for c in cfg["dial_color"])
    rehaut = lathe("rehaut", [(R * 0.86, 7.75), (R * 0.79, dz), (R * 0.86, dz), (R * 0.86, 7.75)],
                   principled("rehaut", rh_col, 0.0, 0.45)[0], sharp=None)
    dial_objs.append(rehaut)
    ticks = []
    tick_col = (0.92, 0.9, 0.85) if sum(cfg["dial_color"]) < 0.8 else (0.08, 0.07, 0.06)
    tick_m = principled("ticks", tick_col, 0.0, 0.5)[0]
    for k in range(60):
        th = 2 * pi * k / 60
        if k % 5 == 0:
            continue
        rr = R * 0.765
        t = box("tick", (0.18, 0.9, 0.06), (rr * sin(th), rr * cos(th), dz + 0.03), tick_m, bevel=0, rot=(0, 0, -th))
        ticks.append(t)
    dial_objs.append(join(ticks, "ticks"))
    # Applied indices: batons or polished dots, the twelve doubled.
    idx = []
    kind = cfg.get("indices", "baton")
    for k in range(12):
        th = 2 * pi * k / 12
        if cfg.get("subseconds") and k == 6:
            continue
        if cfg["dial"] == "skeleton":
            rr = R * 0.73
            idx.append(box("idx", (0.9, 2.6, 0.7), (rr * sin(th), rr * cos(th), dz + 0.6), idx_m, bevel=0.18, rot=(0, 0, -th)))
            continue
        if kind == "dots" and k % 3:
            rr = R * 0.68
            d = lathe("dot", rounded(0, 0.85, dz, dz + 0.55, 0.25), idx_m, seg=40)
            d.location = (rr * sin(th), rr * cos(th), 0)
            idx.append(d)
            continue
        rr = R * 0.64
        ln = R * (0.17 if k % 3 == 0 else 0.13)
        if k == 0:
            for dx in (-0.85, 0.85):
                idx.append(box("idx", (1.0, ln, 0.75), (dx, rr + ln / 2 - R * 0.04, dz + 0.37), idx_m, bevel=0.2))
        else:
            idx.append(box("idx", (1.15, ln, 0.75), ((rr + ln / 2 - R * 0.04) * sin(th), (rr + ln / 2 - R * 0.04) * cos(th), dz + 0.37),
                           idx_m, bevel=0.2, rot=(0, 0, -th)))
    # The house's mark under twelve: a small applied lozenge with a line through it.
    if cfg["dial"] != "skeleton":
        mk = prism("mark", [(0, 1.5), (1.05, 0), (0, -1.5), (-1.05, 0)], dz, dz + 0.5, idx_m, bevel=0.08, ridge=0.25)
        mk.location = (0, R * 0.4, 0)
        idx.append(mk)
    dial_objs.append(join(idx, "indices"))

    # Hands, each its own object so it can be rendered alone and turned.
    hs = cfg["hands"]
    hands = {}
    hl = {"hour": (R * 0.5, 2.6, 1.2, dz + 1.0), "minute": (R * 0.76, 2.1, 1.2, dz + 1.45), "second": (R * 0.8, 0.45, R * 0.22, dz + 1.9)}
    for nm, (ln, wd, tl, z) in hl.items():
        if nm == "second":
            shape = hand_shape("sword", ln, wd, tl)
            m = metal("second", cfg.get("hand_metal", mt), 0.1) if cfg["dial"] != "enamel" else principled("blued", (0.02, 0.04, 0.16), 1.0, 0.18)[0]
            p = prism(nm, shape, z, z + 0.18, m, bevel=0.03)
            cap = lathe("cap", rounded(0, 1.1, z - 0.3, z + 0.45, 0.25), m, seg=48)
            hands[nm] = join([p, cap], nm)
        else:
            if cfg["dial"] == "enamel" and False:
                pass
            p = prism(nm, hand_shape(hs, ln, wd, tl), z, z + 0.25, hand_m, bevel=0.05, ridge=0.22 if hs == "dauphine" else 0.12)
            hub = lathe("hub", rounded(0, 1.9 if nm == "hour" else 1.5, z - 0.1, z + 0.32, 0.2), hand_m, seg=48)
            hands[nm] = join([p, hub], nm)
    if cfg.get("subseconds"):
        # The small seconds take the seconds; its hand is part of the dial picture.
        sm = prism("subhand", hand_shape("sword", R * 0.17, 0.4, R * 0.05), dz + 0.5, dz + 0.65, hand_m, bevel=0.02)
        sm.rotation_euler = (0, 0, -radians(STILL_TIME[2] * 6))
        sm.location = (0, -R * 0.42, 0)
        dial_objs.append(sm)
        bpy.data.objects.remove(hands.pop("second"))
    h, m_, s_ = STILL_TIME
    rot = {"hour": (h % 12 + m_ / 60) * 30, "minute": m_ * 6 + s_ / 10, "second": s_ * 6}
    for nm, ob in hands.items():
        ob.rotation_euler = (0, 0, -radians(rot[nm]))
    o["dial"] = dial_objs
    o["hands"] = hands

    # The strap: two halves from the spring bars, flat or round the roll.
    # The spring bars sit between the lug tips; the strap starts just inside the case's edge, under them.
    y0 = R - 0.5
    sp = []
    if cfg["strap"] == "bracelet":
        sp += bracelet(sw, y0, mode, mt)
    else:
        lm = leather("leather", cfg["strap_color"], cfg["grain"])
        stm = principled("stitch", cfg.get("stitch", cfg["strap_color"]), 0.0, 0.6)[0]
        for sy, ln in ((1, 82), (-1, 102)):
            parts = strap_piece("strap", sw, 16, ln, 3.6, lm, stm, end="tip")
            path = strap_path(y0, 1.2, mode)
            for p in parts:
                for m in list(p.modifiers):
                    bpy.context.view_layer.objects.active = p
                    bpy.ops.object.modifier_apply(modifier=m.name)
                on_path(p, path)
                if sy < 0:
                    p.scale.y = -1
                    bpy.context.view_layer.objects.active = p
                    p.select_set(True)
                    bpy.ops.object.transform_apply(scale=True)
                    p.select_set(False)
                    p.data.flip_normals()
            sp += parts
        # Spring-bar keepers: the strap's end tucked under the lugs reads as a small dark gap; nothing else to draw.
    o["strap"] = sp
    return o


def bracelet(sw, y0, mode, mt):
    pol = metal("link_pol", mt, 0.08)
    bru = metal("link_bru", mt, 0.3)
    parts = []
    for sy in (1, -1):
        path = strap_path(y0, 1.4, mode)
        s = 0.0
        k = 0
        while s < 95:
            w = sw - min(4.0, s * 0.05)
            pitch = 6.2
            for (x, ww, m, hh, bv) in ((0, w * 0.3 - 0.2, pol, 3.7, 1.1), (-(w * 0.15 + w * 0.35 / 2), w * 0.35 - 0.15, bru, 3.3, 0.6),
                                       ((w * 0.15 + w * 0.35 / 2), w * 0.35 - 0.15, bru, 3.3, 0.6)):
                ln = pitch - 0.22
                b = box("link", (ww, ln, hh), (x, s + ln / 2, hh / 2), m, bevel=bv)
                bpy.context.view_layer.objects.active = b
                bpy.ops.object.modifier_apply(modifier="bevel")
                for v in b.data.vertices:
                    v.co = v.co + b.location
                b.location = (0, 0, 0)
                on_path(b, path)
                if sy < 0:
                    for v in b.data.vertices:
                        v.co.y = -v.co.y
                    b.data.flip_normals()
                parts.append(b)
            s += pitch
            k += 1
    return [join(parts, "bracelet")]


def gear(name, r, teeth, z, thick, mat, spokes=5, hub=0.8):
    rim_in = r * 0.78
    prof = [(rim_in, z), (r, z), (r, z + thick), (rim_in, z + thick), (rim_in, z)]
    g = lathe(name, prof, mat, seg=max(96, teeth * 6),
              mod=lambda th, rr, zz: rr - (0.06 * r * (0.5 - 0.5 * math.copysign(1, cos(th * teeth))) if rr > r * 0.95 else 0), sharp=None)
    parts = [g]
    for k in range(spokes):
        th = 2 * pi * k / spokes
        parts.append(box("spoke", (r * 0.11, rim_in, thick * 0.9), (sin(th) * rim_in / 2, cos(th) * rim_in / 2, z + thick / 2), mat, bevel=0.03, rot=(0, 0, -th)))
    parts.append(lathe("hub", rounded(0, hub, z - 0.1, z + thick + 0.25, 0.1), mat, seg=40))
    return join(parts, name)


def stroke(points, width, n=10):
    """The outline of a thick line through points, with round ends: the plan of a bridge."""
    pts = [Vector((x, y, 0)) for x, y in points]
    dense = []
    for i in range(len(pts) - 1):
        for k in range(n):
            dense.append(pts[i].lerp(pts[i + 1], k / n))
    dense.append(pts[-1])
    # Smooth the corners a little.
    for _ in range(3):
        dense = [dense[0]] + [(dense[i - 1] + dense[i] * 2 + dense[i + 1]) / 4 for i in range(1, len(dense) - 1)] + [dense[-1]]
    L, Rt = [], []
    for i, p in enumerate(dense):
        t = (dense[min(i + 1, len(dense) - 1)] - dense[max(i - 1, 0)]).normalized()
        nrm = Vector((-t.y, t.x, 0)) * (width / 2)
        L.append(p + nrm)
        Rt.append(p - nrm)
    def cap(c, t, flip):
        out = []
        a0 = math.atan2(t.y, t.x)
        for k in range(1, 8):
            a = a0 + (pi / 2 - pi * k / 8) * (1 if not flip else 1) + (pi if flip else 0)
            out.append(c + Vector((cos(a), sin(a), 0)) * (width / 2))
        return out
    t1 = (dense[-1] - dense[-2]).normalized()
    t0 = (dense[1] - dense[0]).normalized()
    ring = L + cap(dense[-1], t1, False) + Rt[::-1] + cap(dense[0], t0, True)
    return [(v.x, v.y) for v in ring]


def skeleton(R, dz, cfg):
    """An open-worked hand-wound movement of the house's own design: an anthracite plate cut back to its bones, the
    barrel under its toothed ratchet at twelve, a gold train stepping down to a steel escape wheel, the balance at
    seven with its spring, shaped polished bridges, rubies in gold settings and blued screws."""
    out = []
    floor_m = metal("floor", (0.055, 0.055, 0.06), 0.3, brushed=True)
    plate_m = metal("plate", (0.2, 0.2, 0.21), 0.22, brushed=True)
    gold_m = metal("wheels", (1.0, 0.76, 0.42), 0.16)
    steel_m = metal("steel", (0.88, 0.88, 0.9), 0.06)
    sun_m = metal("ratchet", (0.86, 0.86, 0.88), 0.2, brushed=True)
    blue_m = principled("blued", (0.02, 0.05, 0.22), 1.0, 0.16)[0]
    ruby_m, rb = principled("ruby", (0.7, 0.01, 0.05), 0.0, 0.04)
    rb.inputs["Coat Weight"].default_value = 1.0
    out.append(lathe("floor", [(0.0, 0.0), (R * 0.86, 0.0), (R * 0.86, 0.7), (0.0, 0.7)], floor_m, sharp=None))
    out.append(lathe("chapter", rounded(R * 0.66, R * 0.86, dz - 0.5, dz + 0.1, 0.12), metal("chapter", (0.09, 0.09, 0.1), 0.35, brushed=True)))
    # The plate's bones: an inner ring and curved spokes, all chamfered.
    out.append(lathe("plate_ring", rounded(R * 0.6, R * 0.67, 1.0, 2.0, 0.2), plate_m))
    bones = []
    for (pts, w) in ((((-0.62, 0.05), (-0.42, 0.12), (-0.25, 0.05)), 2.2), (((0.62, -0.1), (0.48, -0.2), (0.42, -0.36)), 2.0),
                     (((0.0, -0.64), (-0.08, -0.5), (-0.2, -0.36)), 2.0), (((0.35, 0.52), (0.28, 0.42), (0.2, 0.3)), 1.8)):
        bones.append(prism("bone", stroke([(x * R, y * R) for x, y in pts], w), 1.0, 2.0, plate_m, bevel=0.25))
    out += bones
    # Barrel, with the ratchet wheel over it.
    BX, BY = 0.0, R * 0.3
    bar = gear("barrel", R * 0.27, 84, 2.2, 1.7, gold_m, spokes=0, hub=1.4)
    bar.location = (BX, BY, 0)
    drum = lathe("drum", rounded(0, R * 0.21, 2.2, 3.9, 0.2), gold_m, seg=120)
    drum.location = (BX, BY, 0)
    out += [bar, drum]
    rat = lathe("ratchet", rounded(0, R * 0.2, 4.0, 4.7, 0.08), sun_m, seg=360,
                mod=lambda th, r, z: r - (R * 0.018 * ((th * 40 / (2 * pi)) % 1.0) if r > R * 0.18 else 0))
    rat.location = (BX, BY, 0)
    out.append(rat)
    sc = lathe("rscrew", rounded(0, 1.25, 4.7, 5.2, 0.25), blue_m, seg=40)
    sc.location = (BX, BY, 0)
    out.append(sc)
    # The train.
    wheels = [(0.0, 0.0, 0.2, 72, 2.6), (0.34, -0.08, 0.15, 64, 2.8), (0.24, -0.36, 0.115, 56, 3.0)]
    for (x, y, r, t, z) in wheels:
        g = gear("wheel", R * r, t, z, 0.6, gold_m, spokes=5 if r > 0.13 else 4, hub=0.55)
        g.location = (x * R, y * R, 0)
        out.append(g)
        pn = lathe("pinion", rounded(0, R * r * 0.22, z - 1.2, z + 0.1, 0.1), steel_m, seg=48,
                   mod=lambda th, rr, zz: rr * (0.82 + 0.18 * (0.5 + 0.5 * math.copysign(1, cos(th * 6)))))
        pn.location = (x * R, y * R, 0)
        out.append(pn)
    # The escape wheel: steel, fifteen hooked teeth.
    EX, EY = -0.04 * R, -0.5 * R
    er = R * 0.085
    esc = lathe("escape", [(er * 0.75, 3.2), (er, 3.2), (er, 3.6), (er * 0.75, 3.6), (er * 0.75, 3.2)], steel_m, seg=300,
                mod=lambda th, r, z: r + (er * 0.5 * ((th * 15 / (2 * pi)) % 1.0) ** 3 if r > er * 0.9 else 0), sharp=None)
    esc.location = (EX, EY, 0)
    out.append(esc)
    # The balance and its spring.
    bal_r = R * 0.19
    bx, by = -R * 0.33, -R * 0.3
    parts = [lathe("balance", rounded(bal_r * 0.86, bal_r, 3.3, 3.9, 0.08), gold_m)]
    for k in range(2):
        parts.append(box("bal_arm", (0.5, bal_r * 1.75, 0.35), (0, 0, 3.6), gold_m, bevel=0.05, rot=(0, 0, k * pi / 2 + pi / 4)))
    for k in range(18):
        th = 2 * pi * k / 18
        s = lathe("screw", rounded(0, 0.36, 3.4, 4.0, 0.1), gold_m, seg=20)
        s.location = (sin(th) * bal_r * 1.04, cos(th) * bal_r * 1.04, 0)
        parts.append(s)
    b = join(parts, "balance")
    b.location = (bx, by, 0)
    out.append(b)
    cu = bpy.data.curves.new("spring", "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("POLY")
    pts = []
    for i in range(480):
        a = i / 480 * 2 * pi * 12
        r = 0.7 + (bal_r * 0.74 - 0.7) * i / 480
        pts.append((bx + r * cos(a), by + r * sin(a), 3.05, 1))
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = c
    cu.bevel_depth = 0.06
    so = bpy.data.objects.new("spring", cu)
    bpy.context.scene.collection.objects.link(so)
    so.data.materials.append(metal("spring", (0.55, 0.62, 0.78), 0.15))
    out.append(so)
    # Bridges, polished and bevelled, each pivot under a ruby in a gold setting, held by blued screws.
    jewels = []
    bridges = [
        ([(-0.56, 0.5), (-0.3, 0.33), (0.0, 0.3), (0.3, 0.33), (0.56, 0.5)], 3.2, [(0.0, 0.3)], [(-0.52, 0.47), (0.52, 0.47)]),
        ([(0.58, 0.05), (0.34, -0.08), (0.24, -0.36), (0.06, -0.62)], 2.7, [(0.34, -0.08), (0.24, -0.36)], [(0.56, 0.04), (0.08, -0.6)]),
        ([(-0.64, -0.06), (-0.5, -0.18), (-0.33, -0.3)], 3.0, [(-0.33, -0.3)], [(-0.61, -0.08)]),
        ([(0.14, -0.66), (0.0, -0.58), (-0.04, -0.5)], 2.2, [(-0.04, -0.5)], [(0.12, -0.64)]),
    ]
    for (path, w, jw, screws) in bridges:
        out.append(prism("bridge", stroke([(x * R, y * R) for x, y in path], w), 4.3, 5.1, steel_m, bevel=0.32))
        for (x, y) in jw:
            j = lathe("jewel", rounded(0, 0.62, 5.0, 5.45, 0.2), ruby_m, seg=32)
            j.location = (x * R, y * R, 0)
            c = lathe("chaton", rounded(0.55, 1.05, 5.0, 5.4, 0.12), gold_m, seg=40)
            c.location = (x * R, y * R, 0)
            jewels += [j, c]
        for (x, y) in screws:
            sc = lathe("screw", rounded(0, 0.85, 5.0, 5.5, 0.2), blue_m, seg=32)
            sc.location = (x * R, y * R, 0)
            slot = box("slot", (1.7, 0.22, 0.3), (x * R, y * R, 5.5), floor_m, bevel=0)
            jewels += [sc, slot]
    out.append(join(jewels, "jewels"))
    return out


# ---------------------------------------------------------------- cameras and renders

def ortho_cam(cx, cy, width, aspect_w, aspect_h, z=200):
    cd = bpy.data.cameras.new("cam")
    cd.type = "ORTHO"
    cd.ortho_scale = width if aspect_w >= aspect_h else width * aspect_h / aspect_w
    cd.clip_end = 2000
    c = bpy.data.objects.new("cam", cd)
    bpy.context.scene.collection.objects.link(c)
    c.location = (cx, cy, z)
    bpy.context.scene.camera = c
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = aspect_w, aspect_h
    return c


def persp_cam(loc, look, lens, w, h, shift=(0, 0)):
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cd.clip_start = 1
    cd.clip_end = 3000
    cd.shift_x, cd.shift_y = shift
    c = bpy.data.objects.new("cam", cd)
    bpy.context.scene.collection.objects.link(c)
    c.location = loc
    d = Vector(look) - Vector(loc)
    c.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = c
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w, h
    return c


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("wrote", path, flush=True)


def project(cam, pts):
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    out = []
    for p in pts:
        v = world_to_camera_view(sc, cam, Vector(p))
        out.append((v.x * 100, (1 - v.y) * 100))
    return out


def ring_of(cam, R, z=8.6):
    """The bezel's circle on a picture: its centre and its width, in percent of the picture's width and height."""
    pts = [(R * 0.93 * cos(a), R * 0.93 * sin(a), z) for a in [i * pi / 18 for i in range(36)]]
    q = project(cam, pts)
    xs, ys = [p[0] for p in q], [p[1] for p in q]
    c = project(cam, [(0, 0, z)])[0]
    return dict(x=round(c[0], 2), y=round(c[1], 2), d=round(max(xs) - min(xs), 2))


def roll(mat_color=(0.05, 0.046, 0.043)):
    """The velvet roll the watches sit on, and the floor that keeps only its shadow."""
    RP = 44.0
    prof = []
    L = 50.0
    for i in range(13):
        a = -pi / 2 + pi * i / 12
        prof.append((RP * 0.86 + RP * 0.14 * cos(a) if False else 0, 0))
    # A cylinder along X with soft rounded ends: lathe a capsule profile round Z, then lay it on its side.
    pr = [(0.0, -L)]
    for i in range(9):
        a = -pi / 2 + (pi / 2) * i / 8
        pr.append((RP - 6 + 6 * cos(a), -L + 6 + 6 * sin(a)))
    for i in range(9):
        a = (pi / 2) * i / 8
        pr.append((RP - 6 + 6 * cos(a), L - 6 + 6 * sin(a)))
    pr.append((0.0, L))
    o = lathe("roll", pr, velvet("velvet", mat_color), seg=180, sharp=None)
    o.rotation_euler = (0, radians(90), 0)
    o.location = (0, 0, 0.4 - RP)
    bpy.ops.mesh.primitive_plane_add(size=900, location=(0, 0, 0.4 - 2 * RP))
    fl = bpy.context.object
    fl.is_shadow_catcher = True
    return o


def watch_set_visible(o, which):
    for k, v in o.items():
        objs = v if isinstance(v, list) else (list(v.values()) if isinstance(v, dict) else [v])
        for ob in objs:
            ob.hide_render = which is not None and ob not in which


# Over the roll from the front and a little above: the case about a third of the picture, the roll's ends in view.
CUSHION_CAM = ((0, -168, 236), (0, -6, -16), 80, 1536, 1536)

GEO = {}
GEO_PATH = os.path.join(ARGS["out"], "geometry.json")
if os.path.exists(GEO_PATH):
    GEO = json.load(open(GEO_PATH))


def do_watch(cfg):
    out = ARGS["out"]
    R = cfg["case_d"] / 2
    g = GEO.setdefault(cfg["id"], {})
    g["name"] = cfg["name"]
    if WHAT & {"top", "hands"}:
        reset()
        studio()
        o = build_watch(cfg, "flat")
        # Straight down: the case two fifths of the picture's width, the dial a little above the middle.
        W = cfg["case_d"] / 0.40
        cam = ortho_cam(0, -0.04 * W * 1.5, W, 1024, 1536)
        g["top"] = ring_of(cam, R)
        g["dial"] = dict(x=g["top"]["x"], y=g["top"]["y"], r=round(R * 0.8 / W * 100, 2))
        if "top" in WHAT:
            render(f"{out}/{cfg['id']}_top.png")
        if "hands" in WHAT and cfg.get("signature"):
            for ob in o["hands"].values():
                ob.hide_render = True
            render(f"{out}/{cfg['id']}_top_nohands.png")
            # Each hand alone at twelve on a square the size of the dial, its pivot in the middle.
            D = R * 1.72
            for ob in o.get("dial", []):
                pass
            for nm, ob in o["hands"].items():
                for k, v in o.items():
                    objs = v if isinstance(v, list) else (list(v.values()) if isinstance(v, dict) else [v])
                    for x in objs:
                        x.hide_render = True
                ob.hide_render = False
                ob.rotation_euler = (0, 0, 0)
                bpy.context.scene.camera.location = (0, 0, 200)
                bpy.context.scene.camera.data.ortho_scale = D
                sc = bpy.context.scene
                sc.render.resolution_x = sc.render.resolution_y = 768
                render(f"{out}/{cfg['id']}_hand_{nm}.png")
            g["hands"] = dict(d=round(D / W * 100, 2))
    if WHAT & {"cushion", "points"}:
        reset()
        studio()
        roll()
        o = build_watch(cfg, "roll")
        cam = persp_cam(*CUSHION_CAM)
        g["cushion"] = ring_of(cam, R)
        if cfg.get("signature"):
            # Where the zoom's callouts start, on the cushion picture.
            sp = strap_path(R - 0.5, 1.2, "roll")(7)
            pts = {"movement": (0.34 * R, -0.08 * R, 3.6), "case": (-0.985 * R, -0.25 * R, 4.0), "strap": (0, -sp[0], sp[1] + 3.6),
                   "jewels": (0.24 * R, -0.36 * R, 5.4), "hands": (0.76 * R * 0.55 * sin(radians(55)), 0.76 * R * 0.55 * cos(radians(55)), 6.9),
                   "crown": (R + 2.2, 0, 3.4)}
            g["points"] = {k: dict(zip(("x", "y"), (round(v, 2) for v in project(cam, [p])[0]))) for k, p in pts.items()}
        # --what points measures without rendering.
        if "cushion" in WHAT:
            render(f"{out}/{cfg['id']}_cushion.png")
    json.dump(GEO, open(GEO_PATH, "w"), indent=1)


def do_roll():
    reset()
    studio()
    roll()
    persp_cam(*CUSHION_CAM)
    render(f"{ARGS['out']}/cushion.png")


def do_details(cfg):
    out = ARGS["out"]
    reset()
    studio()
    o = build_watch(cfg, "flat")
    o["crystal"].hide_render = True
    # The movement close up, from low on the left: wheels, rubies and the balance.
    persp_cam((-34, -46, 40), (-3, -4, 3), 90, 1024, 1024)
    render(f"{out}/detail_movement.png")
    o["crystal"].hide_render = False
    # The crown and the flank of the case, from the side.
    persp_cam((58, -40, 26), (19, -2, 3.0), 110, 1024, 1024)
    render(f"{out}/detail_crown.png")
    # The balance and its spring, very close.
    R = cfg["case_d"] / 2
    bx, by = -0.33 * R, -0.3 * R
    o["crystal"].hide_render = True
    persp_cam((bx - 16, by - 26, 34), (bx, by, 3.4), 120, 1024, 1024)
    render(f"{out}/detail_balance.png")
    # An enamel dial at an angle, its indices standing proud.
    reset()
    studio()
    build_watch(WATCHES[1], "flat")
    persp_cam((-26, -52, 50), (0, 1, 5.5), 70, 1024, 1024)
    render(f"{out}/detail_dial.png")


def do_box():
    """The presentation box at three quarters: black lacquer with a gold line, ivory suede within, the signature watch
    on its velvet roll, the lid open behind. geometry.json keeps where the watch's dial sits on it, so the page can
    hand the watch from the cushion into the box."""
    reset()
    studio(1.4)
    roll()
    cfg = WATCHES[0]
    build_watch(cfg, "roll")
    lac, lb = principled("lacquer", (0.012, 0.012, 0.013), 0.0, 0.1)
    lb.inputs["Coat Weight"].default_value = 1.0
    lb.inputs["Coat Roughness"].default_value = 0.03
    suede = principled("suede", (0.74, 0.68, 0.58), 0.0, 0.95)[0]
    gold = metal("trim", GOLD, 0.12)
    W, D, T = 168.0, 150.0, 7.0
    z0, z1 = -92.0, -14.0
    H = z1 - z0
    zc = (z0 + z1) / 2
    for (nm, size, loc) in (("floor", (W, D, T), (0, 0, z0 + T / 2)), ("wall_f", (W, T, H), (0, -D / 2 + T / 2, zc)),
                            ("wall_b", (W, T, H), (0, D / 2 - T / 2, zc)), ("wall_l", (T, D, H), (-W / 2 + T / 2, 0, zc)),
                            ("wall_r", (T, D, H), (W / 2 - T / 2, 0, zc))):
        box(nm, size, loc, lac, bevel=1.6)
    for (nm, size, loc) in (("lin_f", (W - 2 * T, 1.2, H - 4), (0, -D / 2 + T + 0.6, zc + 2)), ("lin_b", (W - 2 * T, 1.2, H - 4), (0, D / 2 - T - 0.6, zc + 2)),
                            ("lin_l", (1.2, D - 2 * T, H - 4), (-W / 2 + T + 0.6, 0, zc + 2)), ("lin_r", (1.2, D - 2 * T, H - 4), (W / 2 - T - 0.6, 0, zc + 2))):
        box(nm, size, loc, suede, bevel=0.4)
    # The gold line round the rim.
    for (size, loc) in (((W - 3, 1.0, 0.7), (0, -D / 2 + 1.0, z1 + 0.2)), ((W - 3, 1.0, 0.7), (0, D / 2 - 1.0, z1 + 0.2)),
                        ((1.0, D - 3, 0.7), (-W / 2 + 1.0, 0, z1 + 0.2)), ((1.0, D - 3, 0.7), (W / 2 - 1.0, 0, z1 + 0.2))):
        box("trim", size, loc, gold, bevel=0.3)
    # The lid: a shallow tray hinged at the back, open a little past upright, lined in suede.
    LH = 26.0
    lid = [box("lid_top", (W, D, T), (0, 0, LH - T / 2), lac, bevel=1.6),
           box("lid_f", (W, T, LH), (0, -D / 2 + T / 2, LH / 2), lac, bevel=1.6), box("lid_b", (W, T, LH), (0, D / 2 - T / 2, LH / 2), lac, bevel=1.6),
           box("lid_l", (T, D, LH), (-W / 2 + T / 2, 0, LH / 2), lac, bevel=1.6), box("lid_r", (T, D, LH), (W / 2 - T / 2, 0, LH / 2), lac, bevel=1.6),
           box("lid_lin", (W - 2 * T, D - 2 * T, 1.2), (0, 0, LH - T - 0.6), suede, bevel=0.4)]
    hinge = bpy.data.objects.new("hinge", None)
    bpy.context.scene.collection.objects.link(hinge)
    hinge.location = (0, D / 2, z1)
    for p in lid:
        p.parent = hinge
        p.location = (p.location.x, p.location.y - D / 2, p.location.z)
    hinge.rotation_euler = (radians(-102), 0, 0)
    # The lid's lining stands upright behind the watch: a warm ground for it.
    cam = persp_cam((0, -340, 300), (0, 4, -40), 68, 1536, 1536)
    R = cfg["case_d"] / 2
    GEO["box"] = ring_of(cam, R)
    render(f"{ARGS['out']}/box.png")
    json.dump(GEO, open(GEO_PATH, "w"), indent=1)


WATCHES[0]["signature"] = True
for cfg in WATCHES:
    if ARGS["only"] and cfg["id"] not in ARGS["only"].split(","):
        continue
    if WHAT & {"top", "hands", "cushion", "points"}:
        do_watch(cfg)
if "details" in WHAT and (not ARGS["only"] or "w1" in ARGS["only"]):
    do_details(WATCHES[0])
if "roll" in WHAT and not ARGS["only"]:
    do_roll()
if "box" in WHAT and not ARGS["only"]:
    do_box()
