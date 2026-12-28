"""3D dizaynlarning ochilish sahnalari (Blender/Cycles). Hamma shakl shu faylda noldan yasaladi.
Kerak: pip install bpy numpy pillow. Ishga tushirish:
  python tools/wow3d.py <sahna> <papka> <kadrlar soni> [boshi oxiri] [eni] [sampl]"""
import sys
import os
import math
import numpy as np
import bpy
from mathutils import Vector

rnd = np.random.default_rng(5)
TAU = math.tau
ease = lambda t: t * t * t * (t * (6 * t - 15) + 10)
def seg(p, a, b): return ease(min(1, max(0, (p - a) / (b - a))))
def lerp(a, b, t): return a + (b - a) * t
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c] + [1]

# ---------- asboblar
def mat(color, rough=.5, metal=0., name='m', bump=None, noise=None, **kw):
    """bump: (masshtab, kuch); noise: (rang2, masshtab, keskinlik) — ikki rang aralashmasi"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k, v in kw.items():
        key = k.replace('_', ' ')
        b.inputs[key].default_value = srgb(v) if isinstance(v, str) else v
    if bump or noise:
        co = N.new('ShaderNodeTexCoord')
    if bump:
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = bump[0]
        n.inputs['Detail'].default_value = 5
        bp = N.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump[1]
        bp.inputs['Distance'].default_value = .03
        L.new(co.outputs['Object'], n.inputs['Vector'])
        L.new(n.outputs[0], bp.inputs['Height'])
        L.new(bp.outputs[0], b.inputs['Normal'])
    if noise:
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = noise[1]
        n.inputs['Detail'].default_value = 8
        r = N.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position = .5 - noise[2]
        r.color_ramp.elements[1].position = .5 + noise[2]
        r.color_ramp.elements[0].color = srgb(color)
        r.color_ramp.elements[1].color = srgb(noise[0])
        L.new(co.outputs['Object'], n.inputs['Vector'])
        L.new(n.outputs[0], r.inputs[0])
        L.new(r.outputs[0], b.inputs['Base Color'])
    return m
def gold(rough=.22, color='#e2ac55', **k): return mat(color, rough, 1., 'gold', **k)
def velvet(color, tint): return mat(color, .85, bump=(60, .12), Sheen_Weight=.8, Sheen_Roughness=.35, Sheen_Tint=tint)
def glow(color, power):
    m = bpy.data.materials.new('glow')
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    N.clear()
    e, o = N.new('ShaderNodeEmission'), N.new('ShaderNodeOutputMaterial')
    e.inputs[0].default_value = srgb(color)
    e.inputs[1].default_value = power
    L.new(e.outputs[0], o.inputs[0])
    return m
def picture(arr, rough=.5, metal=None, bump=0., emit=0., coat=0.):
    """arr: (h, w, 3|4) 0..1 sRGB rasm; metal: (h, w) 0..1 niqob; UV bo'yicha yopishtiriladi"""
    h, w = arr.shape[:2]
    def img(a, data=False):
        im = bpy.data.images.new('t', w, h, alpha=True, float_buffer=False)
        if data: im.colorspace_settings.name = 'Non-Color'
        px = np.ones((h, w, 4), np.float32)
        px[..., :3] = a[..., :3] if a.ndim == 3 else a[..., None]
        im.pixels.foreach_set(px[::-1].ravel())
        im.pack()
        return im
    m = mat('#ffffff', rough)
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N['Principled BSDF']
    t = N.new('ShaderNodeTexImage')
    t.image = img(arr)
    L.new(t.outputs[0], b.inputs['Base Color'])
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        L.new(t.outputs[0], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = emit
    if metal is not None:
        q = N.new('ShaderNodeTexImage')
        q.image = img(metal, True)
        L.new(q.outputs[0], b.inputs['Metallic'])
        if bump:
            bp = N.new('ShaderNodeBump')
            bp.inputs['Strength'].default_value = bump
            bp.inputs['Distance'].default_value = .03
            L.new(q.outputs[0], bp.inputs['Height'])
            L.new(bp.outputs[0], b.inputs['Normal'])
    return m
def link(o, m=None, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    return o
def empty(loc=(0, 0, 0)):
    o = link(bpy.data.objects.new('e', None))
    o.location = loc
    return o
def gridfaces(n, k, wrap=False):
    i, j = np.mgrid[0:n - 1, 0:k if wrap else k - 1]
    a, b = i * k + j, i * k + (j + 1) % k
    return np.stack([a, b, b + k, a + k], -1).reshape(-1, 4)
def mesh(V, F, m=None, smooth=True, parent=None, uv=None):
    me = bpy.data.meshes.new('g')
    me.from_pydata(np.asarray(V, float).reshape(-1, 3).tolist(), [], np.asarray(F).tolist())
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if uv is not None:
        l = me.uv_layers.new()
        idx = np.zeros(len(me.loops), int)
        me.loops.foreach_get('vertex_index', idx)
        l.data.foreach_set('uv', np.asarray(uv, np.float32).reshape(-1, 2)[idx].ravel())
    me.update()
    return link(bpy.data.objects.new('g', me), m, parent)
def surf(P, m=None, parent=None, wrap=False, thick=0., uv=False):
    n, k = P.shape[:2]
    g = None
    if uv: g = np.stack(np.meshgrid(np.linspace(0, 1, k), np.linspace(0, 1, n)), -1)
    o = mesh(P, gridfaces(n, k, wrap), m, parent=parent, uv=g)
    if thick:
        s = o.modifiers.new('s', 'SOLIDIFY')
        s.thickness = thick
    return o
def reshape(o, P):
    o.data.vertices.foreach_set('co', np.asarray(P, np.float32).ravel())
    o.data.update()
def lathe(prof, m, seg_=48, parent=None):
    a = np.linspace(0, TAU, seg_, endpoint=False)
    P = np.array([[(r * math.cos(t), r * math.sin(t), z) for t in a] for r, z in prof])
    return surf(P, m, parent, wrap=True)
def tube(pts, r, m, parent=None, cyclic=False, smooth=True):
    c = bpy.data.curves.new('c', 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = r
    c.bevel_resolution = 4
    s = c.splines.new('POLY')
    pts = np.asarray(pts, float)
    s.points.add(len(pts) - 1)
    s.points.foreach_set('co', np.c_[pts, np.ones(len(pts))].ravel())
    s.use_cyclic_u = cyclic
    s.use_smooth = smooth
    return link(bpy.data.objects.new('c', c), m, parent)
def plate(loops, depth, m, bevel=.02, parent=None):
    """Tekis shakl (teshiklari bilan), y o'qi bo'ylab qalinligi bor; nuqtalar (x, z)"""
    c = bpy.data.curves.new('p', 'CURVE')
    c.dimensions = '2D'
    c.fill_mode = 'BOTH'
    c.extrude = depth / 2
    c.bevel_depth = bevel
    c.bevel_resolution = 2
    for L in loops:
        s = c.splines.new('POLY')
        s.points.add(len(L) - 1)
        s.points.foreach_set('co', np.array([(x, z, 0, 1) for x, z in L], float).ravel())
        s.use_cyclic_u = True
    o = link(bpy.data.objects.new('p', c), m, parent)
    o.rotation_euler = (math.pi / 2, 0, 0)
    return o
def ball(r, loc, m, parent=None, sub=4, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=(0, 0, 0))
    o = bpy.context.object
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    o.data.materials.append(m)
    o.location, o.scale = loc, scale
    if parent: o.parent = parent
    return o
def copy(o, loc, rot=(0, 0, 0), s=1., parent=None):
    c = link(o.copy(), None, parent)
    c.location, c.rotation_euler, c.scale = loc, rot, (s, s, s) if np.isscalar(s) else s
    return c
def box(size, loc, m, bevel=.05, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments = bevel, 5
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    o.data.materials.append(m)
    o.location = loc
    if parent: o.parent = parent
    return o
def lamp(kind, loc, power, color='#ffffff', size=1., to=None, spot=60):
    l = bpy.data.lights.new('l', kind)
    l.energy, l.color = power, srgb(color)[:3]
    if kind == 'AREA': l.size = size
    elif kind != 'SUN': l.shadow_soft_size = size
    if kind == 'SPOT': l.spot_size, l.spot_blend = math.radians(spot), .8
    o = link(bpy.data.objects.new('l', l))
    o.location = loc
    if to is not None: o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o
def world(color, power=1.):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    b = w.node_tree.nodes['Background']
    b.inputs[0].default_value, b.inputs[1].default_value = srgb(color), power
def camera(loc, to, height, blur=0.):
    """height: 'to' nuqtasi tekisligida ko'rinadigan balandlik"""
    c = bpy.data.cameras.new('c')
    o = link(bpy.data.objects.new('c', c))
    bpy.context.scene.camera = o
    c.sensor_fit, c.sensor_height, c.clip_end = 'VERTICAL', 24, 500
    aim(o, loc, to, height)
    if blur:
        c.dof.use_dof, c.dof.aperture_fstop = True, blur
    return o
def aim(o, loc, to, height):
    d = (Vector(to) - Vector(loc))
    o.location = loc
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    o.data.lens = 24 * d.length / height
    o.data.dof.focus_distance = d.length

def rrect(a, b, r, cy, z):
    return [(sx * (a - r) + r * math.cos(t), cy + sy * (b - r) + r * math.sin(t), z) for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for t in np.linspace(q * math.pi / 2, (q + 1) * math.pi / 2, 7)]

# ---------- gullar
def petal(L, W, cup, curl, n=11, k=9, tip=.0, ruffle=0., ph=0., belly=.2):
    """Bitta gulbarg: +z ga o'sadi, ichi -y tomonda (markazga qaraydi)"""
    v, u = np.meshgrid(1 - (1 - np.linspace(0, 1, n)) ** 1.7, np.linspace(-1, 1, k), indexing='ij')
    w = W * (.16 + .84 * np.sin(np.pi / 2 * np.clip(v / .62, 0, 1))) * np.sqrt(np.clip(1 - (np.clip(v - .35, 0, 1) / .65) ** (3.2 - 1.6 * tip), .0015, 1)) * (1 - .35 * tip * v)
    x = u * w
    z = L * v
    y = -cup * W * (u * u) * (w / W) * (1 - .4 * v) + L * (belly * np.sin(np.pi * v * .95) + curl * v ** 4)
    y = y + ruffle * L * np.sin(u * 5 + ph) * v ** 3
    return np.stack([x, y, z], -1)
def bloom(o, n, spec, m=None, parent=None):
    """spec(i, t) -> (P, og'ish burchagi, markazdan masofa, balandlik); bitta to'rga yig'iladi"""
    V, F, base = [], [], 0
    for i in range(n):
        P, tilt, r, h = spec(i, i / max(1, n - 1))
        c, s = math.cos(tilt), math.sin(tilt)
        y, z = P[..., 1] * c + P[..., 2] * s, -P[..., 1] * s + P[..., 2] * c
        a = i * 2.39996
        y = y + r
        X = np.stack([P[..., 0] * math.cos(a) - y * math.sin(a), P[..., 0] * math.sin(a) + y * math.cos(a), z + h], -1)
        F.append(gridfaces(*P.shape[:2]) + base)
        base += P.shape[0] * P.shape[1]
        V.append(X.reshape(-1, 3))
    V = np.concatenate(V)
    if o: return reshape(o, V) or o
    o = mesh(V, np.concatenate(F), m, parent=parent)
    s = o.modifiers.new('s', 'SOLIDIFY')
    s.thickness = .012
    d = o.modifiers.new('d', 'SUBSURF')
    d.levels = d.render_levels = 1
    return o
_r = np.random.default_rng(9).uniform(-1, 1, (90, 4))
def rose(o, op, m=None, parent=None, n=42, R=1.):
    """op: 0 — g'uncha, 1 — to'liq ochilgan"""
    def spec(i, t):
        L = R * lerp(.62, 1.0, t ** .7)
        W = R * lerp(.20, .58, t ** .7) * (1 + .06 * _r[i, 0])
        tilt = lerp(-.10 + .12 * t, -.16 + 1.42 * t ** 1.15, op) + .05 * _r[i, 1]
        return petal(L, W, lerp(1.15, .5, t * (.3 + .7 * op)), lerp(-.02, .30 * t ** 1.5, op), ruffle=.025 * t, ph=3 * _r[i, 2], belly=lerp(.16, .22, t)), tilt, R * lerp(.01, .07 + .06 * op, t), R * (.10 - .18 * t * op)
    return bloom(o, n, spec, m, parent)
def leaf(L, W, m, loc, rot, parent=None):
    v, u = np.meshgrid(np.linspace(0, 1, 14), np.linspace(-1, 1, 9), indexing='ij')
    w = W * np.sin(np.pi * v ** .8) * (1 - .25 * v)
    P = np.stack([u * w, L * v, .16 * L * np.sin(np.pi * v) + .35 * W * np.abs(u) * np.sin(np.pi * v) + .012 * np.sin(v * 40 - np.abs(u) * 8)], -1)
    o = surf(P, m, parent)
    o.location, o.rotation_euler = loc, rot
    return o
def rosy(color, deep, tint='#ffffff'): return mat(deep, .5, noise=(color, .9, .32), Subsurface_Weight=.25, Subsurface_Radius=(.3, .12, .08), Subsurface_Scale=.12, Sheen_Weight=.25, Sheen_Tint=tint)
def wreath(R, center, mats, lf, parts, size=.3, y=0., opn=.9):
    """Doira bo'ylab gul guruhlari. parts: [(burchak boshi, oxiri, gullar soni)]"""
    pro = [rose(None, o_, mm, n=30, R=1.) for mm in mats for o_ in (opn, opn * .55)]
    for q in pro: q.location = (0, 0, -300)
    lp = leaf(1., .3, lf, (0, 0, -300), (0, 0, 0))
    for a0, a1, n in parts:
        for i in range(n):
            a = math.radians(lerp(a0, a1, (i + .5) / n)) + rnd.uniform(-.03, .03)
            edge = 1 - abs(2 * (i + .5) / n - 1)
            s = size * lerp(.45, 1.15, edge) * rnd.uniform(.85, 1.15)
            rr = R + rnd.uniform(-.5, .5) * size
            p = (center[0] + rr * math.cos(a), y - .1 - .25 * s, center[1] + rr * math.sin(a))
            copy(pro[rnd.integers(len(pro))], p, (math.radians(90) + rnd.uniform(-.35, .35), rnd.uniform(-.4, .4), rnd.uniform(0, 6)), s)
            for _ in range(3):
                b = a + rnd.choice([-1, 1]) * rnd.uniform(.5, 1.5)
                copy(lp, (p[0], y + .02, p[2]), (math.radians(90) + rnd.uniform(-.4, .1), 0, 0), s * rnd.uniform(1.3, 2.1)).rotation_euler = (math.radians(90 + rnd.uniform(-25, 5)), -b + math.pi / 2 + rnd.uniform(-.4, .4), 0)

# ---------- naqsh rasmlari (Pillow)
def draw(w, h, fn, ss=2):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (w * ss, h * ss), (0, 0, 0))
    fn(ImageDraw.Draw(im), ss)
    return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
def star(cx, cy, R, k=8, inner=.62, rot=0.):
    return [(cx + (R if i % 2 == 0 else R * inner) * math.cos(rot + i * math.pi / k), cy + (R if i % 2 == 0 else R * inner) * math.sin(rot + i * math.pi / k)) for i in range(2 * k)]
def tiles(w, h, c, bg, a, b, line):
    """Sakkiz qirrali yulduz va xochlardan koshin"""
    def fn(g, s):
        g.rectangle([0, 0, w * s, h * s], fill=bg)
        for i in range(-1, w // c + 2):
            for j in range(-1, h // c + 2):
                x, y = i * c * s, j * c * s
                g.polygon(star(x, y, .54 * c * s, rot=math.pi / 8 * 0, inner=.7654), fill=a, outline=line, width=int(2.4 * s))
                g.polygon(star(x, y, .30 * c * s, rot=math.pi / 8, inner=.7), fill=line)
                g.polygon(star(x, y, .22 * c * s, rot=0, inner=.6), fill=b)
                X, Y = x + c * s / 2, y + c * s / 2
                g.polygon(star(X, Y, .26 * c * s, 4, .5), fill=b, outline=line, width=int(2 * s))
                g.ellipse([X - .07 * c * s, Y - .07 * c * s, X + .07 * c * s, Y + .07 * c * s], fill=line)
    return draw(w, h, fn)
def scroll(g, s, x, y, a, L, col, depth=3, wd=3., side=1):
    """Islimiy novda: burilib boruvchi chiziq, barg va gulchalar"""
    pts = [(x, y)]
    k = side * 1.5 / L
    for i in range(44):
        a += k * (L / 44) * (1 + 3.4 * (i / 44) ** 2)
        x += math.cos(a) * L / 44
        y += math.sin(a) * L / 44
        pts.append((x, y))
        if i in (10, 20, 30):
            b = a - side * 1.1
            q = L * .16
            lf = [(x + q * (t * math.cos(b) - wv * math.sin(b)), y + q * (t * math.sin(b) + wv * math.cos(b))) for t, wv in [(0, 0), (.35, .22), (.7, .2), (1, 0), (.7, -.12), (.35, -.12)]]
            g.polygon([(px * s, py * s) for px, py in lf], fill=col)
        if i == 15 and depth > 1: scroll(g, s, x, y, a - side * .5, L * .62, col, depth - 1, wd * .75, -side)
    g.line([(px * s, py * s) for px, py in pts], fill=col, width=max(1, int(wd * s)), joint='curve')
    for q in range(5):
        c = (x + L * .05 * math.cos(q * TAU / 5), y + L * .05 * math.sin(q * TAU / 5))
        r = L * .038
        g.ellipse([(c[0] - r) * s, (c[1] - r) * s, (c[0] + r) * s, (c[1] + r) * s], fill=col)

# ---------- sahnalar: har biri upd(p) qaytaradi, p: 0 yopiq .. 1 ochiq
def parda():
    world('#3a0a10', .25)
    vel, g = velvet('#7a0614', '#ff8a7a'), gold()
    n, k = 60, 260
    z = np.linspace(-4.6, 4.7, n)
    halves = []
    def half(sd, p):
        op = lambda a, b: seg(p, a, b)
        t = (z + 1.0) / 5.6                                             # 0 — bog'lanish joyi
        full = np.where(z > -1, lerp(1.62, .30, np.clip(t, 0, 1) ** .8), lerp(1.62, 1.28, np.clip(-t * 1.6, 0, 1) ** .7))
        lag = np.array([op(.02 + .10 * abs(q), .80 + .20 * min(1, abs(q))) for q in t])
        inn = full * lag
        u = np.linspace(0, 1, k)
        X = inn[:, None] + (2.9 - inn[:, None]) * u[None]
        amp = .12 + .12 * lag[:, None]
        ph = TAU * 11 * u[None] + .5 * np.sin(z[:, None] * .7 + u[None] * 7) + 1.1 * lag[:, None] * np.sin(z[:, None] * .5)
        Y = amp * np.sin(ph) + .035 * np.sin(2.3 * ph + z[:, None] * .4) + .1 * np.sin(p * 9 + z[:, None]) * (p * (1 - p))
        return np.stack([sd * (X - .012), Y, np.repeat(z[:, None], k, 1)], -1)
    trims = []
    for sd in (-1, 1):
        o = surf(half(sd, 0), vel, thick=.02)
        tr = surf(half(sd, 0)[:, :4], g)
        tr.location = (0, -.035, 0)
        halves.append((sd, o, tr))
    # tepadagi qatlama parda va zarhal popuk
    v2 = velvet('#5e0410', '#ff7a6a')
    for i in range(5):
        cx = -2.4 + i * 1.2
        a, r = np.meshgrid(np.linspace(0, math.pi, 34), np.linspace(0, 1, 30), indexing='ij')
        wv = .05 * np.sin(r * 38)
        P = np.stack([cx - .66 * np.cos(a) * (1 - .04 * r), -.42 - .25 * np.sin(a) - wv, 4.25 - np.sin(a) * (.05 + 1.05 * r) + .25 * (1 - r)], -1)
        surf(P, v2, thick=.02)
        e = P[:, -1] + [0, -.03, 0]
        tube(e, .035, g)
        for q in range(3, 31):
            tube([e[q], e[q] - [0, 0, .20]], .013, g)
    for i in range(6):
        t = empty((-3 + i * 1.2, -.62, 4.05))
        ball(.12, (0, 0, 0), g, t, 3)
        lathe([(.02, .0), (.10, -.1), (.07, -.2), (.13, -.62), (0.0, -.62)], g, 20, t)
    # sahna
    wall = mat('#4a0c18', .6, bump=(3, .2))
    mesh([(-9, 6, -5), (9, 6, -5), (9, 6, 14), (-9, 6, 14)], [(0, 1, 2, 3)], wall)
    fl = mat('#2a0509', .18, Coat_Weight=.6)
    mesh([(-6, -1, -3.7), (6, -1, -3.7), (6, 6, -3.7), (-6, 6, -3.7)], [(0, 1, 2, 3)], fl)
    a = np.linspace(0, TAU, 120, endpoint=False)
    ring = np.stack([1.45 * np.cos(a), np.full(120, 3.), .15 + 1.45 * np.sin(a)], -1)
    tube(ring, .045, g, cyclic=True)
    wreath(1.45, (0, .15), [rosy('#f6d9cf', '#d98f86'), rosy('#c02338', '#7a0a1c'), rosy('#fff1e4', '#e8c3a6')], mat('#3f4a2a', .5), [(195, 300, 11), (28, 78, 6)], .34, 3.)
    for x in (-1.2, 1.2):
        lathe([(.0, -3.7), (.32, -3.7), (.3, -3.6), (.08, -3.45), (.05, -2.0), (.2, -1.9), (.0, -1.88)], g, 32).location = (x, 3.2, 0)
    li = lamp('SPOT', (0, -2, 9), 0, '#ffd9a0', .6, (0, 3.6, 0), 40)
    bk = lamp('AREA', (0, 3, 8.5), 0, '#ffb070', 4, (0, 5.5, -2))
    lamp('AREA', (-3, -8, 5), 620, '#ffd2b0', 3, (0, 0, 0))
    lamp('AREA', (4, -7, -1), 160, '#ff9a80', 3, (0, 0, 0))
    cam = camera((0, -15, 0), (0, 0, 0), 8)
    def upd(p):
        for sd, o, tr in halves:
            P = half(sd, p)
            reshape(o, P)
            reshape(tr, P[:, :4])
        li.data.energy = 6500 * seg(p, .1, .9)
        bk.data.energy = 1300 * seg(p, .1, .9)
        aim(cam, (0, -15, 0), (0, 0, 0), lerp(8, 7.4, seg(p, 0, 1)))
    return upd

def arch(hw, spring, top, n=26, sign=1):
    """O'tkir ravoq yarmi: pastdan cho'qqigacha"""
    t = np.linspace(0, 1, n)
    x = hw * np.cos(t * math.pi / 2) ** .86
    z = spring + (top - spring) * np.sin(t * math.pi / 2) ** 1.12
    return [(sign * a, b) for a, b in zip(x, z)]
def darvoza():
    world('#ffd9a8', .5)
    B, g = -4.6, gold(.28)
    hole = [(1.32, B)] + arch(1.32, 1.0, 3.0) + arch(1.32, 1.0, 3.0, sign=-1)[::-1][1:] + [(-1.32, B)]
    tl = tiles(1024, 2048, 128, '#0c2f6e', '#137f97', '#f2efe2', '#e4b85e')
    W = [(-3.4, -6), (3.4, -6), (3.4, 6), (-3.4, 6)]
    wall = plate([W, hole], .5, None, .0)
    m = picture(tl, .22, coat=.5)
    N, L = m.node_tree.nodes, m.node_tree.links
    co, mp = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (.16, .08, 1)
    L.new(co.outputs['Object'], mp.inputs[0])
    for q in [q for q in N if q.type == 'TEX_IMAGE']: L.new(mp.outputs[0], q.inputs[0])
    wall.data.materials.append(m)
    for off, r, mm in ((0, .075, g), (.17, .05, mat('#0f6f8c', .2, Coat_Weight=.6)), (.29, .035, g)):
        pts = [(-1.32 - off, B)] + arch(1.32 + off, 1.0, 3.0 + off * 1.15, sign=-1) + arch(1.32 + off, 1.0, 3.0 + off * 1.15)[::-1][1:] + [(1.32 + off, B)]
        tube([(x, -.27, z) for x, z in pts], r, mm)
    # eshik tabaqalari: o'yma naqsh
    w, h = 512, 1536
    def carve(gr, s):
        gr.rectangle([0, 0, w * s, h * s], fill=(0, 0, 0))
        for j in range(5):
            y0 = 40 + j * 298
            gr.rounded_rectangle([44 * s, y0 * s, (w - 44) * s, (y0 + 268) * s], 14 * s, outline='white', width=9 * s)
            cx, cy = w / 2, y0 + 134
            for R in (104, 70, 34): gr.line([(a * s, b * s) for a, b in star(cx, cy, R, 8, .74, math.pi / 8) + star(cx, cy, R, 8, .74, math.pi / 8)[:2]], fill='white', width=7 * s)
            for sx in (-1, 1):
                for sy in (-1, 1): scroll(gr, s, cx + sx * 172, cy + sy * 16, math.pi / 2 * sy, 92, (255, 255, 255), 1, 5, -sx * sy)
    c = draw(w, h, carve)[..., 0]
    wood = np.array([.26, .125, .055]) + .06 * (np.sin(np.linspace(0, 90, w))[None, :, None] * np.sin(np.linspace(0, 9, h))[:, None, None])
    col = wood * (1 - c[..., None]) + np.array([.90, .66, .30]) * c[..., None]
    dm = picture(np.clip(col, 0, 1), .34, c, .9, coat=.35)
    doors = []
    for sd in (-1, 1):
        piv = empty((sd * 1.31, .0, 0))
        half = [(0, B)] + arch(1.31, 1.0, 2.98, sign=1)[::-1] + [(1.31, B)]
        F = plate([[(-sd * 1.31 + sd * x, z) for x, z in half]], .12, None, .015, piv)
        dd = dm.copy()
        F.data.materials.append(dd)
        N, L = dd.node_tree.nodes, dd.node_tree.links
        co, mp = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeMapping')
        mp.inputs['Location'].default_value = (0 if sd < 0 else 1, .61, 0)
        mp.inputs['Scale'].default_value = (1 / 1.31, 1 / 7.6, 1)
        L.new(co.outputs['Object'], mp.inputs[0])
        for q in [q for q in N if q.type == 'TEX_IMAGE']: L.new(mp.outputs[0], q.inputs[0])
        ax = -sd * 1.13
        a = np.linspace(0, TAU, 40, endpoint=False)
        ball(.10, (ax, -.1, -.55), g, piv, 3)
        tube([(ax + .17 * math.cos(t), -.17, -.75 + .19 * math.sin(t)) for t in a], .032, g, piv, True)
        doors.append((sd, piv))
    # ichkari: quyoshli bog' va uzoqdagi gumbazlar
    y, x = np.mgrid[0:900, 0:600] / 900.
    sky = np.stack([np.interp(y, [0, .45, .62, 1], c_) for c_ in ([.98, 1, 1, .99], [.80, .90, .95, .90], [.62, .74, .84, .78])], -1)
    sm = lambda e, v: np.clip(v / e + .5, 0, 1)
    X = (x - .333) / .333
    def lay(sky, m, c_): return sky * (1 - m[..., None]) + np.array(c_) * m[..., None]
    for cx, r, b, c_ in ((-.62, .20, .60, (.93, .74, .56)), (.62, .20, .60, (.93, .74, .56)), (0, .34, .57, (.90, .66, .48))):
        d = np.maximum(np.hypot((X - cx) / r, (b - y) / (r * .52)) - 1, y - b)
        bulge = sm(.05, -d)
        body = sm(.01, r * .92 - np.abs(X - cx)) * sm(.01, y - b)
        spike = sm(.012, .012 - np.abs(X - cx)) * sm(.01, y - (b - r * .52 - .06)) * sm(.01, b - y)
        sky = lay(sky, np.clip(bulge + body + spike, 0, 1), c_)
    for cx in (-.92, .92):
        sky = lay(sky, sm(.01, .055 - np.abs(X - cx)) * sm(.01, y - .28), (.91, .70, .52))
        sky = lay(sky, sm(.01, .075 - np.abs(X - cx)) * sm(.01, y - .30) * sm(.01, .325 - y), (.88, .64, .46))
    haze = np.exp(-((y - .72) / .12) ** 2)[..., None] * .75
    sky = sky * (1 - haze) + np.array([1., .93, .80]) * haze
    sm_ = picture(np.clip(sky, 0, 1), 1., emit=1.)
    mesh([(-4.8, 16, -5), (4.8, 16, -5), (4.8, 16, 9.4), (-4.8, 16, 9.4)], [(0, 1, 2, 3)], sm_, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    stone = mat('#f1dcc0', .35, noise=('#e2c39c', 2, .3))
    mesh([(-9, -3, B + .6), (9, -3, B + .6), (9, 16, B + .6), (-9, 16, B + .6)], [(0, 1, 2, 3)], stone)
    bush = mat('#5d7a3c', .7, noise=('#89a052', 6, .2))
    for i in range(9):
        for sd in (-1, 1):
            q = ball(.55, (sd * (1.75 + rnd.uniform(0, .5)), 2 + i * 1.2, B + 1.0), bush, None, 5, (1, 1, rnd.uniform(.9, 1.25)))
            t = q.modifiers.new('d', 'DISPLACE')
            t.strength = .22
            t.texture = bpy.data.textures.get('n') or bpy.data.textures.new('n', 'CLOUDS')
            t.texture.noise_scale = .16
    pr = [rose(None, .9, rosy(a_, b_), n=18) for a_, b_ in (('#fff4ea', '#f2c9b0'), ('#f3a9a0', '#d56a68'))]
    for q in pr: q.location = (0, 0, -300)
    for i in range(80):
        copy(pr[i % 2], (rnd.choice([-1, 1]) * rnd.uniform(1.35, 2.2), rnd.uniform(1.6, 10), B + rnd.uniform(1.1, 1.75)), (rnd.uniform(.4, 1.3), rnd.uniform(-.5, .5), rnd.uniform(0, 6)), rnd.uniform(.12, .22))
    lamp('AREA', (0, 7, 7), 1500, '#ffd9a0', 4, (0, 2, -3))
    lamp('AREA', (-4, -9, 6), 900, '#ffe6c8', 4, (0, 0, 0))
    lamp('AREA', (4, -8, -2), 260, '#a8c8ff', 4, (0, 0, 0))
    cam = camera((0, -16, 0), (0, 0, 0), 8)
    def upd(p):
        for sd, d in doors: d.rotation_euler = (0, 0, sd * math.radians(-104) * seg(p, 0, .82))
        t = seg(p, .15, 1)
        aim(cam, (0, lerp(-16, -8.4, t), lerp(0, -.6, t)), (0, lerp(0, 7, t), lerp(0, .1, t)), lerp(8, 14.2, t))
    return upd

def uzuk():
    world('#0f3a30', .35)
    vel, g = velvet('#06483a', '#8fe0c0'), gold(.12, '#f0b45a')
    ground = mat('#0a3a2f', .5, Sheen_Weight=.5, Sheen_Tint='#b6ffe2')
    x, y = np.meshgrid(np.linspace(-7, 7, 220), np.linspace(-6, 12, 260))
    d = np.hypot(x, y - .1)
    zz = (.16 * np.sin(x * 1.3 + 1.6 * np.sin(y * .7)) + .11 * np.sin(y * 1.9 + 1.3 * np.sin(x * .9 + 1)) + .05 * np.sin(4 * x + 2.4 * y)) * np.clip((d - 1.5) / 1.6, 0, 1) - .02
    zz += .5 * np.clip((y - 3) / 5, 0, 1) ** 2
    surf(np.stack([x, y, zz], -1), ground)
    box((2.5, 2.2, 1.0), (0, 0, .5), vel, .16)
    cush = mat('#fbf3e6', .45, Sheen_Weight=.4)
    box((2.2, 1.9, .3), (0, 0, .98), cush, .14)
    box((2.0, .08, .06), (0, 0, 1.14), mat('#b8a98f', .8), .03)
    tube([*rrect(1.265, 1.115, .15, 0, .99)], .028, g, cyclic=True)
    lid = empty((0, 1.1, 1.02))
    box((2.5, 2.2, .72), (0, -1.1, .37), vel, .16, lid)
    box((2.1, 1.8, .06), (0, -1.1, -.0), cush, .03, lid)
    tube([*rrect(1.265, 1.115, .15, -1.1, .02)], .028, g, lid, True)
    a = np.linspace(0, TAU, 60, endpoint=False)
    for t, rr in ((0, .6),):
        lathe([(.0, .735), (.42, .737), (.40, .745), (0, .745)], g, 48, lid).location = (0, -1.1, 0)
    ring = empty((0, 0, 1.12))
    tube([(.56 * math.cos(t), 0, .40 + .56 * math.sin(t)) for t in a], .062, g, ring, True)
    dia = mat('#ffffff', 0., Transmission_Weight=.55, IOR=1.9, Coat_Weight=1., Emission_Color='#eaf4ff', Emission_Strength=.22)
    def gem(R, loc, par):
        k = 16
        rows = [(0, .30), (.56, .30), (.80, .20), (1., .06), (1., .0), (.55, -.42), (0, -.82)]
        V, F = [], []
        for i, (r, z) in enumerate(rows):
            for j in range(k):
                t = TAU * (j + (.5 if i % 2 else 0)) / k
                V.append((R * r * math.cos(t), R * r * math.sin(t), R * z))
        for i in range(len(rows) - 1):
            for j in range(k):
                q = (j + 1) % k
                A, B_, C, D_ = i * k + j, i * k + q, (i + 1) * k + j, (i + 1) * k + q
                F += [(A, B_, C), (B_, D_, C)] if i % 2 == 0 else [(A, B_, D_), (A, D_, C)]
        o = mesh(V, F, dia, False, par)
        o.location = loc
        return o
    top = gem(.33, (0, 0, 1.30), ring)
    for t in range(4):
        u = TAU * (t + .5) / 4
        tube([(.10 * math.cos(u), .10 * math.sin(u), .98), (.28 * math.cos(u), .28 * math.sin(u), 1.18), (.31 * math.cos(u), .31 * math.sin(u), 1.36)], .026, g, ring)
    for i in range(1, 6):
        for sd in (-1, 1):
            t = math.pi / 2 + sd * (.20 + i * .17)
            q = gem(.075, (.62 * math.cos(t), 0, .40 + .62 * math.sin(t)), ring)
            q.rotation_euler = (0, math.pi / 2 - t, 0)
    pm = rosy('#fdeee2', '#e6c3a8')
    pr = rose(None, .85, pm, n=34)
    pr.location = (0, 0, -300)
    lf = mat('#4f7f5a', .45)
    for x_, y_, s in ((-1.85, .6, .62), (-1.45, 1.75, .5), (-2.2, -.6, .42), (1.95, 1.2, .55), (1.75, -1.35, .4), (2.4, .1, .45)):
        copy(pr, (x_, y_, .28), (rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), rnd.uniform(0, 6)), s)
        for q in range(4): leaf(s * 1.7, s * .42, lf, (x_, y_, .12), (rnd.uniform(0, .25), 0, q * 1.6 + rnd.uniform(-.4, .4)))
    lamp('AREA', (-4, -3, 7), 620, '#fff2dc', 2.5, (0, 0, 1))
    lamp('AREA', (4, 3, 5), 340, '#bfffe8', 2, (0, 0, 1))
    k = lamp('SPOT', (1.2, -4.5, 6), 0, '#ffffff', .12, (0, 0, 2.2), 30)
    for i in range(14):
        q = ball(.05, (rnd.uniform(-2, 2), rnd.uniform(-6, -2), rnd.uniform(4, 7.5)), glow('#fff3d8', 14), None, 1)
        q.visible_camera = False
    cam = camera((0, -9, 7.2), (0, 0, 1), 7.6, 3.)
    def upd(p):
        lid.rotation_euler = (math.radians(-108) * seg(p, 0, .75), 0, 0)
        ring.scale = [lerp(.6, 1.0, seg(p, .15, .7))] * 3
        ring.rotation_euler = (0, 0, lerp(-1.1, -.28, seg(p, .1, 1)))
        k.data.energy = 900 * seg(p, .2, .8)
        t = seg(p, .1, 1)
        aim(cam, (0, -9, lerp(7.2, 4.6, t)), (0, 0, lerp(1, .55, t)), lerp(7.6, 6.6, t))
    return upd

def marvarid():
    world('#ecd3c6', .42)
    sh = mat('#fbeee2', .22, noise=('#e9b9a8', .8, .35), Coat_Weight=.7, Sheen_Weight=.3, Subsurface_Weight=.15, Subsurface_Radius=(.4, .2, .15))
    def shell(flip):
        t, r = np.meshgrid(np.linspace(-1.42, 1.42, 170), np.linspace(.03, 1, 50), indexing='ij')
        rib = np.cos(t * 17)
        R = r * (1.75 + .07 * rib * r ** 3) * (1 - .10 * np.abs(t / 1.42) ** 3)
        h = .72 * np.sin(np.pi * np.clip(r, 0, 1) ** .75 * .96) ** .8 * np.cos(t * .95) ** .6 + .055 * rib * r ** .8
        P = np.stack([R * np.sin(t), -R * np.cos(t), (h if flip else -h)], -1)
        return P
    base = empty((0, 1.0, .85))
    lo = surf(shell(False), sh, base, thick=.05)
    up = empty((0, 1.0, .88))
    surf(shell(True), sh, up, thick=.05)
    pearl = ball(.42, (0, -.05, .78), mat('#fff6ee', .1, Coat_Weight=1., Sheen_Weight=.3, Sheen_Tint='#ffd0e0', Subsurface_Weight=.3), None, 6)
    x, y = np.meshgrid(np.linspace(-8, 8, 260), np.linspace(-7, 14, 300))
    z = .15 * np.sin(x * 1.1 + 1.8 * np.sin(y * .6)) + .12 * np.sin(y * 1.7 + 1.5 * np.sin(x * .8 + 1)) + .035 * np.sin(5 * x + 3 * y) + .5 * np.clip((y - 4) / 5, 0, 1) ** 2
    surf(np.stack([x, y, z * np.clip(np.hypot(x, y) / 2.4, .15, 1)], -1), mat('#f3e4d4', .3, Sheen_Weight=.5, Coat_Weight=.15))
    pm = mat('#fff8f0', .12, Coat_Weight=1.)
    pb = ball(.1, (0, 0, -300), pm, None, 3)
    for i in range(70):
        a, d = rnd.uniform(0, TAU), rnd.uniform(1.9, 4.6)
        copy(pb, (d * math.cos(a), d * math.sin(a), .22 + .1 * math.sin(d * 3)), s=rnd.uniform(.5, 1.7))
    # marvarid shodasi
    s = np.linspace(0, 1, 90)
    for i, q in enumerate(s):
        copy(pb, (-2.6 + 5.4 * q, -2.1 + .55 * math.sin(q * 7) - .3 * q, .22), s=.95)
    g = gold(.2, '#eebf86')
    st = [[(R * math.cos(a), R * math.sin(a), 0) for R, a in ((.42 if i % 2 == 0 else .19, i * math.pi / 5) for i in range(10))]]
    for x_, y_, r_ in ((-1.9, 2.4, .3), (2.0, -1.0, 1.0)):
        o = mesh([(a, b, 0) for a, b, _ in st[0]] + [(0, 0, .13), (0, 0, -.05)], [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)], mat('#e7a98f', .6, bump=(30, .6)), False)
        o.location, o.rotation_euler = (x_, y_, .3), (.1, .1, r_)
    lamp('AREA', (-4, -2, 7), 520, '#fff0dd', 3, (0, 0, 0))
    lamp('AREA', (4, 4, 4), 330, '#ffd9e4', 3, (0, 0, .5))
    inn = lamp('POINT', (0, -.6, 1.6), 0, '#ffe2c0', .3)
    cam = camera((0, -9, 7), (0, 0, .8), 7.8, 3.5)
    def upd(p):
        up.rotation_euler = (math.radians(lerp(2, -82, seg(p, 0, .85))), 0, 0)
        inn.data.energy = 70 * seg(p, .15, .8)
        t = seg(p, .05, 1)
        pearl.location.z = lerp(.62, .84, seg(p, .2, .9))
        aim(cam, (0, -9, lerp(7, 4.8, t)), (0, 0, lerp(.8, .4, t)), lerp(7.8, 6.7, t))
    return upd

def marmar():
    world('#1a140c', .4)
    def marble():
        m = mat('#050506', .12, Coat_Weight=.5)
        N, L = m.node_tree.nodes, m.node_tree.links
        b = N['Principled BSDF']
        co, n = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Distortion'].default_value = .55, 9, 1.1
        L.new(co.outputs['Object'], n.inputs[0])
        vals = []
        for lo, col in ((.012, '#f0bb62'),):
            s = N.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; s.inputs[1].default_value = .5
            a = N.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'
            r = N.new('ShaderNodeValToRGB')
            r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = lo * .35, lo
            r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (1, 1, 1, 1), (0, 0, 0, 1)
            L.new(n.outputs[0], s.inputs[0]); L.new(s.outputs[0], a.inputs[0]); L.new(a.outputs[0], r.inputs[0])
            vals.append(r)
        n2 = N.new('ShaderNodeTexNoise')
        n2.inputs['Scale'].default_value, n2.inputs['Detail'].default_value, n2.inputs['Distortion'].default_value = 1.1, 10, 1.6
        r2 = N.new('ShaderNodeValToRGB')
        r2.color_ramp.elements[0].position, r2.color_ramp.elements[1].position = .52, .8
        r2.color_ramp.elements[0].color, r2.color_ramp.elements[1].color = srgb('#060607'), srgb('#4a4745')
        L.new(co.outputs['Object'], n2.inputs[0]); L.new(n2.outputs[0], r2.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        L.new(vals[0].outputs[0], mx.inputs[0]); L.new(r2.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = srgb('#e9b050')
        L.new(mx.outputs[2], b.inputs['Base Color']); L.new(vals[0].outputs[0], b.inputs['Metallic'])
        return m
    mm, g = marble(), gold(.18)
    zs = np.linspace(-4.8, 4.8, 34)
    cx = .55 * np.sin(zs * .8 + .6) + .16 * np.sin(zs * 2.7) + np.random.default_rng(3).uniform(-.13, .13, 34)
    slabs = []
    for sd in (-1, 1):
        e = empty()
        plate([[(x + sd * .035, z) for x, z in zip(cx, zs)] + [(sd * 4.2, 4.8), (sd * 4.2, -4.8)]], .5, mm, .015, e)
        tube([(x + sd * .03, -.26, z) for x, z in zip(cx, zs)], .05, g, e, smooth=False)
        tube([(x + sd * .03, 0, z) for x, z in zip(cx, zs)], .18, g, e, smooth=False)
        slabs.append((sd, e))
    gl = mesh([(-4, .9, -5), (4, .9, -5), (4, .9, 5), (-4, .9, 5)], [(0, 1, 2, 3)], glow('#ffcf7a', 2.))
    N, L = gl.active_material.node_tree.nodes, gl.active_material.node_tree.links
    ad, tr = N.new('ShaderNodeAddShader'), N.new('ShaderNodeBsdfTransparent')
    L.new(N['Emission'].outputs[0], ad.inputs[0]); L.new(tr.outputs[0], ad.inputs[1]); L.new(ad.outputs[0], N['Material Output'].inputs[0])
    bg = mat('#120d08', .7, bump=(1.2, .5))
    mesh([(-9, 5, -9), (9, 5, -9), (9, 5, 9), (-9, 5, 9)], [(0, 1, 2, 3)], bg)
    a = np.linspace(0, TAU, 140, endpoint=False)
    rings = []
    for R, r, t in ((1.5, .05, .35), (1.66, .02, -.25), (1.36, .02, .6)):
        o = tube([(R * math.cos(q), 0, R * math.sin(q)) for q in a], r, g, None, True)
        o.location = (0, 2.4, .5)
        rings.append((o, t))
    fl = []
    for i in range(150):
        k = rnd.uniform(.02, .085)
        q = mesh([(-k, 0, 0), (0, .3 * k, k * 1.1), (k * .9, 0, .2 * k), (.1 * k, -.2 * k, -k)], [(0, 1, 2, 3)], g, False)
        ang, rr = rnd.uniform(0, TAU), 1.55 + rnd.normal(0, .42)
        fl.append((q, (rr * math.cos(ang) * .95, rnd.uniform(.6, 4), .5 + rr * math.sin(ang) * 1.25), rnd.uniform(0, 6, 3)))
    lamp('AREA', (-4, -8, 5), 700, '#fff0d8', 3, (0, 0, 0))
    lamp('AREA', (4, -6, -3), 220, '#ffcf90', 3, (0, 0, 0))
    lamp('AREA', (0, -1, 5.5), 520, '#ffdca0', 2, (0, 3, 0))
    lamp('AREA', (0, 4.4, .5), 240, '#ffb860', 2.4, (0, -5, .5))
    cam = camera((0, -14, 0), (0, 0, 0), 8)
    def upd(p):
        t = seg(p, .12, .95)
        for sd, e in slabs:
            e.location = (sd * (.02 + 1.85 * t), 0, -sd * .12 * t)
            e.rotation_euler = (0, sd * math.radians(3) * t, sd * math.radians(-26) * t)
        gl.active_material.node_tree.nodes['Emission'].inputs[1].default_value = 7 * seg(p, 0, .2) * (1 - seg(p, .22, .66))
        gl.hide_render = p > .74
        gl.location.y = 2.2 * t
        for o, q in rings:
            o.rotation_euler = (q + 1.6 * (1 - t), 0, q * 3 * (1 - t))
        for q, P, r in fl:
            b = seg(p, .1, 1)
            q.location = (P[0] * b, P[1], .5 + (P[2] - .5) * b)
            q.rotation_euler = r + 3 * b
        aim(cam, (0, -14, 0), (0, 0, 0), lerp(8, 7.2, t))
    return upd

def kitob():
    world('#2a1c44', .5)
    g = gold(.25)
    w, h = 900, 1765
    def orn(gr, s, inner=True):
        for q, wd in ((36, 9), (58, 3), (86, 3)): gr.rounded_rectangle([q * s, q * s, (w - q) * s, (h - q) * s], 22 * s, outline='white', width=wd * s)
        for sx in (0, 1):
            for sy in (0, 1):
                X, Y = (w - 118 if sx else 118), (h - 118 if sy else 118)
                a = math.atan2(-1 if sy else 1, -1 if sx else 1)
                scroll(gr, s, X, Y, a - .75, 250, (255, 255, 255), 3, 6, 1)
                scroll(gr, s, X, Y, a + .75, 250, (255, 255, 255), 3, 6, -1)
        if not inner: return
        cx, cy = w / 2, h / 2
        for R, k_, wd in ((235, 12, 7), (205, 12, 3)): gr.line([(x * s, y * s) for x, y in star(cx, cy, R, k_, .86) + star(cx, cy, R, k_, .86)[:1]], fill='white', width=wd * s, joint='curve')
        for i in range(8): scroll(gr, s, cx + 40 * math.cos(i * TAU / 8), cy + 40 * math.sin(i * TAU / 8), i * TAU / 8, 118, (255, 255, 255), 2, 5, 1)
        gr.ellipse([(cx - 34) * s, (cy - 34) * s, (cx + 34) * s, (cy + 34) * s], outline='white', width=6 * s)
    c = draw(w, h, orn)[..., 0]
    lea = np.array([.20, .09, .36]) * (1 + .10 * np.random.default_rng(2).normal(0, 1, (h, w, 1)))
    cov = picture(np.clip(lea * (1 - c[..., None]) + np.array([.95, .72, .36]) * c[..., None], 0, 1), .36, c, .8, coat=.2)
    ci = draw(w, h, lambda gr, s: orn(gr, s, False))[..., 0]
    pap = np.array([.985, .955, .895]) * (1 + .012 * np.random.default_rng(4).normal(0, 1, (h, w, 1)))
    page = picture(np.clip(pap * (1 - ci[..., None]) + np.array([.80, .58, .27]) * ci[..., None], 0, 1), .55, ci * .8, .25)
    plain = mat('#f7ecd9', .8)
    W, H = 2.55, 5.0
    lth = mat('#331659', .42, bump=(40, .4))
    box((W + .16, .1, H + .16), (W / 2, .42, 0), lth, .04)
    box((W, .60, H), (W / 2, .08, 0), plain, .02)
    for i in range(12): box((W + .004, .004, H + .004), (W / 2, -.18 + i * .045, 0), mat('#d9c6a4', .9), .001)
    f = mesh([(0, -.225, -H / 2), (W, -.225, -H / 2), (W, -.225, H / 2), (0, -.225, H / 2)], [(0, 1, 2, 3)], page, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    hinge = empty((-.05, -.18, 0))
    box((W + .16, .09, H + .16), (W / 2 + .06, -.09, 0), lth, .04, hinge)
    mesh([(0.02, -.1365, -H / 2 - .04), (W + .1, -.1365, -H / 2 - .04), (W + .1, -.1365, H / 2 + .04), (.02, -.1365, H / 2 + .04)], [(0, 1, 2, 3)], cov, parent=hinge, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    # ikki varaq ketidan ochiladi
    lv = []
    for i in range(3):
        e = empty((0, -.215 + .003 * i, 0))
        n_ = 30
        u, v = np.meshgrid(np.linspace(0, 1, n_), np.linspace(0, 1, 6))
        o = surf(np.stack([u * W, 0 * u, (v - .5) * H], -1), plain, e)
        lv.append((e, o, u, v, .10 + .08 * i))
    lathe([(0, -H / 2 - .06), (.33, -H / 2 - .06), (.33, H / 2 + .06), (0, H / 2 + .06)], lth, 40).location = (0, .12, 0)
    for z in (-1.7, -.6, .6, 1.7): lathe([(.33, z - .05), (.37, z - .03), (.37, z + .03), (.33, z + .05)], g, 40).location = (0, .12, 0)
    bgm = mat('#20123f', .5, noise=('#3b2468', .5, .4))
    mesh([(-14, 5, -12), (14, 5, -12), (14, 5, 12), (-14, 5, 12)], [(0, 1, 2, 3)], bgm)
    sp = ball(.016, (0, 0, -300), glow('#ffd890', 22), None, 1)
    pt = []
    for i in range(90):
        q = copy(sp, (0, 0, -300), s=rnd.uniform(.4, 1.5))
        pt.append((q, rnd.uniform(-1.2, 3.8), rnd.uniform(-2.4, -.6), rnd.uniform(-3.6, 3.6), rnd.uniform(0, 1)))
    lamp('AREA', (-3, -8, 6), 900, '#ffe9cf', 3, (1.5, 0, 0))
    lamp('AREA', (6, -6, -2), 300, '#b9a0ff', 3, (1.5, 0, 0))
    gl = lamp('AREA', (1.5, -.7, 0), 0, '#ffd48a', 2.4, (1.5, 3, 0))
    wm = lamp('AREA', (1.3, -10, 5), 0, '#ffd9a0', 4, (1.3, 0, 0))
    cam = camera((1.275, -15, 0), (1.275, 0, 0), 7.6)
    def upd(p):
        hinge.rotation_euler = (0, 0, math.radians(-168) * seg(p, 0, .68))
        for e, o, u, v, d in lv:
            t = seg(p, d, d + .62)
            e.rotation_euler = (0, 0, math.radians(-172) * t)
            b = .55 * math.sin(math.pi * t)
            reshape(o, np.stack([u * W * (1 - .10 * b), b * np.sin(u * math.pi * .55) ** 2, (v - .5) * H], -1))
        gl.data.energy = 130 * seg(p, .30, .50) * (1 - seg(p, .62, .92))
        wm.data.energy = 520 * seg(p, .5, 1)
        for q, x, y, z, ph in pt:
            s = seg(p, .05 + .3 * ph, .6 + .4 * ph)
            q.location = (1.5 + (x - 1.5) * s, y, z * s + .3 * p) if .02 < s < .985 else (0, 0, -300)
        t = seg(p, .3, 1)
        aim(cam, (1.275, -15, 0), (1.275, 0, 0), lerp(7.6, 5.62, t))
    return upd

def nilufar():
    world('#0a2233', .5)
    wt = mat('#02141c', .03, Coat_Weight=1.)
    N, L = wt.node_tree.nodes, wt.node_tree.links
    x, y = np.meshgrid(np.linspace(-14, 14, 420), np.linspace(-8, 26, 480))
    P0 = np.stack([x, y, np.zeros_like(x)], -1)
    water = surf(P0, wt)
    pm = mat('#d8568f', .42, noise=('#ffd9e6', .7, .3), Subsurface_Weight=.35, Subsurface_Radius=(.5, .15, .25), Subsurface_Scale=.15, Emission_Color='#ff9cc4', Emission_Strength=.06)
    def lotus(o, op, s, m, parent=None):
        n = 34
        def spec(i, t):
            L_ = s * lerp(.95, 1.55, t ** .8)
            return petal(L_, s * lerp(.24, .42, t), .8, lerp(-.10, .02, op), tip=.8, belly=lerp(.20, .16, op)), lerp(.0, .10 + 1.02 * t ** .9, op) + .05 * _r[i, 1], s * lerp(.05, .16, t), s * (.12 - .10 * t)
        return bloom(o, n, spec, m, parent)
    big = lotus(None, 0, 1., pm)
    big.location = (0, 0, .12)
    core = lathe([(0, .5), (.17, .5), (.2, .46), (.1, .1), (0, .1)], mat('#f2c14e', .5, Emission_Color='#ffc850', Emission_Strength=1.2), 28)
    core.location = (0, 0, .15)
    pad_ = mat('#1f5a3a', .35, noise=('#3f8a55', 1.4, .3), Coat_Weight=.4)
    def lily(r, loc, rot):
        a, q = np.meshgrid(np.linspace(.16, TAU - .16, 70), np.linspace(0, 1, 14), indexing='ij')
        R = r * q * (1 + .02 * np.sin(a * 9))
        o = surf(np.stack([R * np.cos(a), R * np.sin(a), .03 + .10 * r * q ** 7 + .012 * r * np.cos(a * 14) * q], -1), pad_)
        o.location, o.rotation_euler = loc, (0, 0, rot)
    for r, X, Y in ((1.3, -.95, .75), (1.15, 1.25, .45), (.8, .35, -1.35), (.95, -2.2, -1.5), (1., 2.4, -2.0), (1.1, -2.2, 4.2), (.9, 1.8, 5.2), (1.2, 3.2, 3.0), (.8, -3.6, 2.2), (1.2, -.6, 8.5), (1.3, 3.5, 9.5), (1.2, -4.3, 7.5)):
        lily(r, (X, Y, rnd.uniform(0, .02)), rnd.uniform(0, 6))
    side = lotus(None, .8, 1., pm)
    side.location = (0, 0, -300)
    for X, Y, s in ((-2.2, 4.2, .62), (1.8, 5.4, .55), (3.5, 9.5, .7), (-4.2, 7.6, .7)): copy(side, (X, Y, .1), (0, 0, X), s)
    # suzuvchi chiroqlar
    lt = []
    for X, Y in ((-1.5, 6.6), (2.5, 7.4), (.3, 11.5), (-3.1, 12.), (4.2, 14.), (-1.5, 17.), (1.8, 19.)):
        e = empty((X, Y, .3))
        box((.42, .42, .5), (0, 0, 0), glow('#ff9a3c', 1.9), .03, e)
        box((.6, .6, .05), (0, 0, -.27), mat('#3a2010', .6), .01, e)
        lt.append(e)
    ball(2.0, (2.9, 60, 13.2), glow('#e6efff', 1.8), None, 5)
    r = np.random.default_rng(8)
    st = ball(.06, (0, 0, -300), glow('#dfe9ff', 5), None, 1)
    for i in range(130): copy(st, (r.uniform(-20, 20), 70, r.uniform(3, 34)), s=r.uniform(.4, 1.4))
    ff = ball(.016, (0, 0, -300), glow('#ffe08a', 30), None, 1)
    fl = [(copy(ff, (0, 0, 0), s=r.uniform(.6, 1.4)), r.uniform(-2.2, 2.2), r.uniform(-1.5, 3), r.uniform(.5, 4.2), r.uniform(0, 6)) for i in range(34)]
    mesh([(-60, 25.9, 0), (60, 25.9, 0), (60, 90, 0), (-60, 90, 0)], [(0, 1, 2, 3)], wt)
    hill = mat('#0a2436', 1.)
    X = np.linspace(-40, 40, 120)
    for Y, a, b in ((50, 5.2, 1.), (42, 3.0, 2.3)):
        top = a * (.55 + .28 * np.sin(X * .13 * b + b) + .17 * np.sin(X * .31 * b))
        surf(np.stack([np.stack([X, X * 0 + Y, X * 0 - .1], -1), np.stack([X, X * 0 + Y, top], -1)]), hill)
    lamp('AREA', (-4, -4, 7), 460, '#cfe0ff', 3, (0, 0, .8))
    lamp('AREA', (4, 5, 4), 380, '#ffb0d0', 2, (0, 0, .8))
    inn = lamp('POINT', (0, 0, 1.), 0, '#ffcf90', .15)
    cam = camera((0, -11, 5.4), (0, 0, 1.6), 8.2)
    def upd(p):
        o = seg(p, 0, .95)
        lotus(big, lerp(.02, 1, o), 1.12, None)
        inn.data.energy = 75 * o
        d = np.hypot(x, y)
        reshape(water, np.stack([x, y, .010 * np.sin(x * 2.2 + y * 1.3 + p * 4) + .008 * np.sin(y * 3.1 - x + p * 5) + .05 * np.sin(d * 5 - p * 16) * np.exp(-((d - 1.2 - 5 * p) / 1.4) ** 2) * (1 - p)], -1))
        for q, X_, Y_, Z_, ph in fl: q.location = (X_ + .3 * math.sin(ph + p * 3), Y_, Z_ + .25 * math.sin(ph * 2 + p * 4))
        t = seg(p, 0, 1)
        aim(cam, (0, -11, lerp(5.4, 3.7, t)), (0, 0, lerp(1.6, 2.1, t)), lerp(8.2, 7.6, t))
    return upd

def qandil():
    world('#2a1c14', .18)
    g = gold(.16, '#eebc72')
    cr = mat('#ffffff', .02, Transmission_Weight=.85, IOR=1.5, Coat_Weight=1.)
    drop = mesh([(0, 0, .16)] + [(.05 * math.cos(i * TAU / 6), .05 * math.sin(i * TAU / 6), -.02) for i in range(6)] + [(0, 0, -.12)], [(0, 1 + i, 1 + (i + 1) % 6) for i in range(6)] + [(7, 1 + (i + 1) % 6, 1 + i) for i in range(6)], cr, False)
    bead = ball(.036, (0, 0, -300), cr, None, 2)
    drop.location = (0, 0, -300)
    flame = []
    hub = empty((0, 0, 0))
    lathe([(0, 2.9), (.05, 2.9), (.05, 1.9), (.16, 1.8), (.07, 1.65), (.24, 1.35), (.1, 1.1), (.13, .5), (.3, .25), (.12, .0), (.0, -.05)], g, 40, hub)
    tube([(0, 0, 2.9), (0, 0, 9)], .03, g, hub)
    a = np.linspace(0, TAU, 90, endpoint=False)
    for R, z, k, drops in ((1.62, .25, 14, 56), (1.12, .95, 10, 40), (.62, 1.62, 6, 24)):
        tube([(R * math.cos(t), R * math.sin(t), z) for t in a], .035, g, hub, True)
        tube([(R * math.cos(t), R * math.sin(t), z - .1) for t in a], .018, g, hub, True)
        for i in range(drops):
            t = TAU * i / drops
            for q in range(3): copy(bead, (R * math.cos(t), R * math.sin(t), z - .16 - q * .075), parent=hub)
            copy(drop, (R * math.cos(t), R * math.sin(t), z - .50), (0, 0, t), 1.15, hub)
        for i in range(k):
            t = TAU * (i + .5) / k
            arm = [(lerp(.12, R, s) * math.cos(t), lerp(.12, R, s) * math.sin(t), z - .28 * math.sin(math.pi * s) + .15 * (1 - s)) for s in np.linspace(0, 1, 14)]
            tube(arm, .022, g, hub)
            c = (R * math.cos(t), R * math.sin(t))
            lathe([(0, z + .02), (.085, z + .05), (.05, z + .1), (.04, z + .1), (.04, z + .32), (0, z + .32)], mat('#fff6e6', .5), 16, hub).location = (c[0], c[1], 0)
            m = glow('#ffb75e', 0)
            f = ball(.045, (c[0], c[1], z + .42), m, hub, 2, (1, 1, 2.))
            flame.append((m, i / k * .35 + (1.62 - R) * .25))
        for i in range(k):                                              # munchoq shodalari
            t0, t1 = TAU * i / k, TAU * (i + 1) / k
            for s in np.linspace(.06, .94, 13):
                t = lerp(t0, t1, s)
                copy(bead, (R * math.cos(t), R * math.sin(t), z - .18 - .24 * math.sin(math.pi * s)), s=.8, parent=hub)
    for i in range(26):
        t = TAU * i / 26
        for q in range(16):
            s = q / 15
            R = lerp(1.05, .08, s) + .16 * math.sin(math.pi * s)
            copy(bead, (R * math.cos(t), R * math.sin(t), lerp(-.05, -1.05, s ** .8)), parent=hub)
    copy(drop, (0, 0, -1.28), s=2.2, parent=hub)
    # zal: shift va devordagi hoshiyalar
    wl = mat('#8c6f56', .7)
    gm = gold(.35)
    mesh([(-9, 6, -9), (9, 6, -9), (9, 6, 9), (-9, 6, 9)], [(0, 1, 2, 3)], wl)
    for X in (-3.4, 0, 3.4):
        for e, r in ((0, .06), (.18, .025)):
            pts = [(X - 1.35 + e, -8)] + [(x_ + X, z_) for x_, z_ in arch(1.35 - e, 1.2, 3.3 - e, sign=-1)] + [(x_ + X, z_) for x_, z_ in arch(1.35 - e, 1.2, 3.3 - e)[::-1][1:]] + [(X + 1.35 - e, -8)]
            tube([(x_, 5.95, z_) for x_, z_ in pts], r, gm)
    fill = lamp('AREA', (0, -8, 3), 60, '#ffd9b0', 5, (0, 0, 0))
    big = lamp('POINT', (0, 0, .9), 0, '#ffb870', 1.2)
    bk = lamp('AREA', (0, 3.4, -7), 0, '#ffb877', 3, (0, 6, 0))
    cam = camera((0, -13, -2.6), (0, 0, -.7), 8)
    def upd(p):
        for m, d in flame: m.node_tree.nodes['Emission'].inputs[1].default_value = 46 * seg(p, .05 + d, .25 + d)
        big.data.energy = 1100 * seg(p, .05, .9)
        fill.data.energy = lerp(330, 260, seg(p, .1, .9))
        bk.data.energy = 420 * seg(p, .2, 1)
        hub.rotation_euler = (0, 0, lerp(-.5, 0, seg(p, 0, 1)))
        t = seg(p, 0, 1)
        hub.location.z = lerp(.6, 1.25, t)
        aim(cam, (0, -13, lerp(-3.6, -2.2, t)), (0, 0, lerp(.4, -.45, t)), lerp(6.4, 7.8, t))
    return upd

def oy():
    world('#2b2a63', .7)
    y, x = np.mgrid[0:1000, 0:500] / 1000.
    cs = np.array([[.10, .09, .28], [.24, .19, .47], [.55, .37, .62], [.96, .69, .68]])
    sky = np.stack([np.interp(y, [0, .4, .72, 1], cs[:, i]) for i in range(3)], -1)
    mesh([(-9, 12, -13), (9, 12, -13), (9, 12, 13), (-9, 12, 13)], [(0, 1, 2, 3)], picture(sky, 1., emit=.95), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    g = gold(.28, '#ffd08a', Emission_Color='#ffb84d', Emission_Strength=.10)
    # hilol: ikki doira orasi
    R, d = 1.25, .52
    a = np.linspace(math.radians(52), math.radians(308), 70)
    out = np.c_[R * np.cos(a), R * np.sin(a)]
    r2 = math.hypot(out[0, 0] - d, out[0, 1])
    b0 = math.atan2(out[0, 1], out[0, 0] - d)
    b = np.linspace(TAU - b0, b0, 60)
    inn = np.c_[d + r2 * np.cos(b), r2 * np.sin(b)]
    moon = empty((0, 1.2, 1.2))
    k = 18
    ta = np.linspace(0, TAU, k, endpoint=False)
    mid = []
    o_ = np.c_[R * np.cos(a), R * np.sin(a)]
    ib = np.linspace(b0, TAU - b0, 70)
    i_ = np.c_[d + r2 * np.cos(ib), r2 * np.sin(ib)]
    c_, hw = (o_ + i_) / 2, np.hypot(*(o_ - i_).T) / 2
    nr = (o_ - i_) / np.maximum(np.hypot(*(o_ - i_).T), 1e-6)[:, None]
    P = np.array([[(c_[i, 0] + nr[i, 0] * hw[i] * math.cos(t), -.75 * hw[i] * math.sin(t) - .0, c_[i, 1] + nr[i, 1] * hw[i] * math.cos(t)) for t in ta] for i in range(70)])
    surf(P, g, moon, wrap=True)
    def star3(s, loc, par=None, m=g):
        pts = star(0, 0, s, 5, .46, math.pi / 2)
        o = mesh([(X, 0, Z) for X, Z in pts] + [(0, -.32 * s, 0), (0, .32 * s, 0)], [((i + 1) % 10, i, 10) for i in range(10)] + [(i, (i + 1) % 10, 11) for i in range(10)], m, False, par)
        o.location = loc
        return o
    hang = []
    for X, Z, s in ((-1.35, .15, .20), (-.75, -1.05, .15), (.95, -.35, .24), (1.45, 1.35, .16), (.35, .55, .28)):
        e = empty((X, .8, 7))
        tube([(0, 0, 0), (0, 0, Z + 1.2 - 7 + s)], .006, g, e)
        star3(s, (0, 0, Z + 1.2 - 7), e)
        hang.append((e, X))
    dot = ball(.028, (0, 0, -300), glow('#fff2d0', 7), None, 1)
    for i in range(110): copy(dot, (rnd.uniform(-5, 5), 11, rnd.uniform(-2, 8)), s=rnd.uniform(.4, 1.6))
    cm = mat('#fff3f0', .9, Subsurface_Weight=.5, Subsurface_Radius=(1, .6, .7), Subsurface_Scale=.5, Sheen_Weight=.4)
    def cloud(seed, w):
        r = np.random.default_rng(seed)
        mb = bpy.data.metaballs.new('mb')
        mb.resolution = mb.render_resolution = .07
        for i in range(26):
            e = mb.elements.new()
            u = r.uniform(-1, 1)
            e.co = (u * w, r.uniform(-.35, .35), (1 - u * u) * r.uniform(-.1, .75))
            e.radius = lerp(.42, .85, (1 - abs(u))) * r.uniform(.8, 1.15)
        o = link(bpy.data.objects.new(f'mb{seed}', mb), None)
        bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(o)
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        me.materials.append(cm)
        q = link(bpy.data.objects.new('cl', me))
        t = q.modifiers.new('d', 'DISPLACE')
        t.strength, t.mid_level = .26, .5
        t.texture = bpy.data.textures.get('c') or bpy.data.textures.new('c', 'CLOUDS')
        t.texture.noise_scale, t.texture.noise_depth = .30, 4
        return q
    pr = [cloud(s, w) for s, w in ((1, 1.5), (2, 1.9), (3, 1.3))]
    for q in pr: q.location = (0, 0, -300)
    cl = []
    for i, (X, Y, Z, s, dx) in enumerate(((-1.1, -1.2, 3.2, 1.0, -2.0), (1.2, -.9, 2.4, 1.05, 2.4), (-1.2, -.4, 1.0, 1.15, -2.3), (1.0, -1.4, .4, 1.1, 2.3), (-.9, -1.6, -.7, 1.15, -1.9), (1.3, -.7, -1.4, 1.15, 1.7), (0, -1.1, 1.7, .95, -3.6), (.2, -1.9, -.2, .9, 3.6),
                                       (-1.4, -1.3, -2.5, 1.2, -.35), (1.3, -1.1, -2.8, 1.25, .35), (0, -1.9, -3.5, 1.4, 0), (-2, .6, -2.2, 1.2, 0), (2.1, .8, -2.0, 1.1, 0), (0, 1.8, -3.0, 1.5, 0))):
        cl.append((copy(pr[i % 3], (X, Y, Z), (0, 0, rnd.uniform(-.3, .3)), s), X, Z, dx, .02 * i % .12))
    lamp('AREA', (4, -6, 7), 900, '#ffd3b8', 4, (0, 0, 0))
    lamp('AREA', (-5, -5, -3), 420, '#a99cff', 4, (0, 0, 0))
    ml = lamp('POINT', (.5, -.4, 1.3), 60, '#ffcf8a', .4)
    lamp('AREA', (0, -10, 3), 420, '#ffe6c4', 3, (0, 1, 1))
    cam = camera((0, -15, 0), (0, 0, 0), 8)
    def upd(p):
        for q, X, Z, dx, d in cl:
            t = seg(p, d, .88 + d)
            q.location.x = X + dx * t
            q.location.z = Z + (0 if abs(dx) < .5 else .25 * dx * (1 if dx > 0 else -1) * .3 * t) - (.55 * t if abs(dx) < .5 else 0)
        moon.rotation_euler = (math.radians(6), math.radians(lerp(-30, 18, seg(p, 0, 1))), math.radians(lerp(60, 8, seg(p, 0, 1))))
        for e, X in hang: e.rotation_euler = (0, .05 * math.sin(p * 5 + X * 3) * (1 - .6 * p), 0)
        ml.data.energy = 40 + 130 * seg(p, .2, 1)
        aim(cam, (0, -15, 0), (0, 0, 0), lerp(8, 7.7, seg(p, 0, 1)))
    return upd

def atirgul():
    world('#4a2a30', .4)
    m1, m2 = rosy('#ffe0d6', '#e58a8c', '#fff0ea'), rosy('#fff4ec', '#eab7a2')
    lf = mat('#2f4a2c', .4, noise=('#4d6b3c', 2, .3), Coat_Weight=.3)
    big = rose(None, 0, m1, n=64, R=1.75)
    big.rotation_euler = (math.radians(50), 0, 0)
    big.location = (0, 0, 1.15)
    side = [(rose(None, .1, m, n=36, R=1.), loc, rot, s, d) for m, loc, rot, s, d in (
        (m2, (-1.45, .5, 3.35), (.9, -.3, 0), .85, .15), (m2, (1.55, .6, 2.9), (.95, .4, 0), .95, .1), (m1, (-1.75, .3, -.75), (.95, -.3, 1), .8, .2), (m2, (1.6, .2, -.55), (.9, .3, 2), .75, .25), (m1, (.35, .9, 4.1), (.8, 0, 2), .7, .2))]
    for o, loc, rot, s, d in side: o.location, o.rotation_euler, o.scale = loc, rot, (s, s, s)
    for i in range(70):
        a = rnd.uniform(0, TAU)
        r = rnd.uniform(1.3, 2.6)
        X, Z = r * math.cos(a) * .9, 1.4 + r * math.sin(a) * 1.1
        if Z < -1.6: continue
        leaf(rnd.uniform(.9, 1.5), rnd.uniform(.28, .42), lf, (X * .8, .9 + rnd.uniform(0, .7), Z), (math.radians(80 + rnd.uniform(-25, 15)), -a + math.pi / 2 + rnd.uniform(-.7, .7), 0))
    bg = mat('#1a1216', .8, noise=('#3a2228', .4, .4))
    mesh([(-12, 6, -12), (12, 6, -12), (12, 6, 12), (-12, 6, 12)], [(0, 1, 2, 3)], bg)
    dew = mat('#ffffff', 0., Transmission_Weight=1., IOR=1.33)
    lamp('AREA', (-4, -6, 6), 560, '#fff0e2', 2.4, (0, 0, 1))
    lamp('AREA', (5, -3, 3), 200, '#ffc0b8', 2, (0, 0, 1))
    lamp('AREA', (0, 4, 6), 300, '#ffe0c0', 2, (0, 0, 1))
    bk = ball(.045, (0, 0, -300), glow('#ffb98a', 1.6), None, 2)
    for i in range(44): copy(bk, (rnd.uniform(-5, 5), 5.5, rnd.uniform(-6, 6)), s=rnd.uniform(.4, 1.5))
    pt = []
    pp = surf(petal(.34, .15, .5, .2), m1, thick=.006)
    pp.location = (0, 0, -300)
    for i in range(16): pt.append((copy(pp, (0, 0, 0), s=rnd.uniform(.8, 1.3)), rnd.uniform(-1.8, 1.8), rnd.uniform(-2.5, -1), rnd.uniform(-3.4, 1), rnd.uniform(0, 6, 3)))
    cam = camera((0, -12, .5), (0, 0, .3), 8, 1.6)
    def upd(p):
        t = seg(p, 0, .97)
        rose(big, lerp(.02, 1, t), n=64, R=1.75)
        big.rotation_euler = (math.radians(lerp(38, 58, t)), 0, lerp(-.7, 0, t))
        for o, loc, rot, s, d in side: rose(o, lerp(.1, .85, seg(p, d, .95)), n=36, R=1.)
        for q, X, Y, Z, r in pt:
            q.location = (X + .3 * math.sin(r[0] + p * 3), Y, Z + 1.9 * (1 - seg(p, .1, 1)))
            q.rotation_euler = r + 2.5 * (1 - p)
        aim(cam, (0, -12, .5), (0, 0, lerp(1.1, .15, t)), lerp(5.6, 7.7, t))
    return upd

def hydmat(a, b, eye='#d9d8a0'):
    """Gortenziya barglari: har gulcha rangi a va b orasida, o'rtasi och yashil"""
    m = mat(a, .55, bump=(9, .25), Subsurface_Weight=.3, Subsurface_Radius=(.3, .15, .12), Subsurface_Scale=.1, Sheen_Weight=.2)
    N, L = m.node_tree.nodes, m.node_tree.links
    inf, co, ln, r, m1, m2 = (N.new('ShaderNode' + k) for k in ('ObjectInfo', 'TexCoord', 'VectorMath', 'ValToRGB', 'Mix', 'Mix'))
    ln.operation = 'LENGTH'
    L.new(co.outputs['Object'], ln.inputs[0])
    L.new(ln.outputs['Value'], r.inputs[0])
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .08, .5
    for q in (m1, m2): q.data_type = 'RGBA'
    L.new(inf.outputs['Random'], m1.inputs[0])
    m1.inputs[6].default_value, m1.inputs[7].default_value = srgb(a), srgb(b)
    L.new(r.outputs[0], m2.inputs[0])
    m2.inputs[6].default_value = srgb(eye)
    L.new(m1.outputs[2], m2.inputs[7])
    L.new(m2.outputs[2], N['Principled BSDF'].inputs['Base Color'])
    return m
def floret(m, eye, cup=.10):
    """To'rt yaproqli gulcha, +z ga qaragan"""
    V, F, base = [], [], 0
    v, u = np.meshgrid(np.linspace(0, 1, 10), np.linspace(-1, 1, 11), indexing='ij')
    for i in range(4):
        a = i * TAU / 4 + (.09 if i % 2 else -.05)
        w = .60 * np.sin(np.pi * np.clip(.05 + .87 * v ** .95, 0, 1)) ** .6
        y = v * (1 - .10 * np.abs(u) ** 1.5 * v) * (1.02 if i % 2 else .96)
        x = u * w
        z = cup * v ** 1.6 - .10 * u * u * v + .02 * np.sin(u * 6 + i * 2) * v + (.05 if i % 2 else 0) - .22 * np.clip(v - .75, 0, 1) ** 1.2
        V.append(np.stack([x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z], -1).reshape(-1, 3))
        F.append(gridfaces(10, 11) + base)
        base += 110
    o = mesh(np.concatenate(V), np.concatenate(F), m)
    s = o.modifiers.new('s', 'SOLIDIFY')
    s.thickness = .02
    d = o.modifiers.new('d', 'SUBSURF')
    d.levels = d.render_levels = 1
    o.location = (0, 0, -300)
    e = ball(.085, (0, 0, -300), eye, None, 2)
    return o, e
def hydrangea(pro, loc, R, n=95, s=.36, squash=.8, parent=None, front=(0, -1, .25)):
    """Yumaloq to'pgul: gulchalar yarim shar ustiga tekis taqsimlanadi (kameraga qaragan tomoni)"""
    from mathutils import Matrix
    root = empty(loc)
    if parent: root.parent = parent
    f = Vector(front).normalized()
    for i in range(int(n * 1.35)):
        z = 1 - 2 * (i + .5) / (n * 1.35)
        a = i * 2.39996
        d = Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z))
        if d.dot(f) < -.15: continue
        d = (d + Vector(rnd.uniform(-.06, .06, 3))).normalized()
        q = d.to_track_quat('Z', 'Y') @ Matrix.Rotation(rnd.uniform(0, TAU), 4, 'Z').to_quaternion()
        k = s * .92 * R * rnd.uniform(.88, 1.1)
        p = Vector((d.x, d.y, d.z * squash)) * R * rnd.uniform(.95, 1.04)
        fl, e = pro
        c = copy(fl, p, q.to_euler(), k, root)
        copy(e, p + d * .03 * k, s=k, parent=root)
    ball(R * .84, (0, 0, 0), mat('#6d6a50', .9), root, 4, (1, 1, squash))
    return root
def sprig(loc, n, H, m, stem, parent=None, sp=.5):
    """Mayda gulli novda"""
    root = empty(loc)
    if parent: root.parent = parent
    for i in range(n):
        x, y, z = rnd.uniform(-sp, sp), rnd.uniform(-.25, .15), H * rnd.uniform(.55, 1)
        tube([(0, 0, 0), (x * .35, y * .5, z * .55), (x, y, z)], .012, stem, root)
        for _ in range(4):
            copy(m[0], (x + rnd.uniform(-.09, .09), y + rnd.uniform(-.06, .03), z + rnd.uniform(-.08, .08)), (math.radians(70) + rnd.uniform(-.6, .6), rnd.uniform(-.6, .6), rnd.uniform(0, 6)), rnd.uniform(.08, .13), root)
    return root
PINK, MINT, PLUM, CREAM, TEAL = ('#f3a3ae', '#fbd0cf'), ('#a9dcc9', '#dcf2e4'), ('#7d1741', '#c25a86'), ('#fbe6cf', '#fff6ea'), ('#5fa9a4', '#a6d8cd')
def pros(*names):
    eye = mat('#e8dfa0', .5)
    return {k: floret(hydmat(*globals()[k]), eye) for k in names}
def silk(m, x0, x1, z0, z1, y, amp=.3, n=300, k=260, edge=0., ph=0.):
    """Tik osilgan ipak; edge: yuqori va pastki cheti to'lqinli"""
    v, u = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, k), indexing='ij')
    X, Z = x0 + (x1 - x0) * u, z0 + (z1 - z0) * v
    Z = Z + edge * (1 - v) * (np.sin(u * 7 + ph) * .6 + .4 * np.sin(u * 15 + 1 + ph)) + edge * v * (np.sin(u * 6 + 2 + ph) * .7 + .3 * np.sin(u * 13 + ph))
    q = X * .62 + Z + .5 * np.sin(X * .8 + 1.1 + ph) + .22 * np.sin(Z * .9 + X * .5 + ph)
    f = 0
    for c, w, h, tl in ((-4.6, .55, .8, .3), (-3.2, .28, .7, -.2), (-2.3, .6, 1., .15), (-1.0, .22, .55, -.3), (-.2, .5, .9, .25), (1.1, .3, .8, -.12), (1.9, .55, 1.1, .2), (3.0, .24, .7, -.25), (3.7, .45, 1., .1), (4.8, .3, .8, -.2), (5.7, .5, 1., .15)):
        d = (q - c - tl * X) / w                       # har bir burma: bir yoni tik, bir yoni yotiq
        f = f + h * np.where(d > 0, np.exp(-d * d * 1.1), np.exp(-d * d * .28))
    f = 1.5 * f
    return surf(np.stack([X, y + amp * f * .5, Z], -1), m)

def konvert(paper, inner, g):
    """Ekranni to'ldirgan konvert: cho'ntak, ichidagi qog'oz, yuqori qopqoq va uning ilgak balandligi"""
    # konvert: old cho'ntak (yon qanotlar va pastki qopqoq), ichida oq qog'oz
    cho = empty()
    for s in (-1, 1): plate([[(s * x, z) for x, z in ((.12, -1.95), (.3, -1.45), (5.4, 5.0), (5.4, -6), (.25, -6))][::s]], .03, paper, .012, cho)
    apex = [(.62 * math.sin(t), -1.18 + .30 * (math.cos(t))) for t in np.linspace(-.95, .95, 24)]
    ps = [(-5.4, -5.2)] + apex + [(5.4, -5.2), (5.4, -7), (-5.4, -7)]
    plate([ps], .03, paper, .012, cho).location.y = -.06
    qog = empty()
    plate([[(-2.5, -6), (2.5, -6), (2.5, 4.7), (-2.5, 4.7)]], .02, inner, .01, qog).location.y = .1
    for k, w in ((.0, .016), (.09, .007)):
        tube([(sx * (1.5 - k), .08, z) for sx, z in ((-1, -5), (-1, 3.2 - k), (1, 3.2 - k), (1, -5))], w, g, qog, False, False)
    # yuqori qopqoq
    H = 4.7
    flap = empty((0, -.13, H))
    tip = [(.62 * math.sin(t), -1.02 - .34 * math.cos(t) - H) for t in np.linspace(-.72, .72, 24)]
    slope = (3.0) / 3.4
    fp = [(-5.4, 0), (-5.4, tip[0][1] + (5.4 - .41) * slope)] + tip + [(5.4, tip[0][1] + (5.4 - .41) * slope), (5.4, 0)]
    plate([fp], .035, paper, .014, flap)
    bk = plate([[(x * .97, z * .97 - .02) for x, z in fp]], .004, inner, 0, flap)
    bk.location.y = .03
    return cho, qog, flap, H

def gortenziya():
    world('#3a1a30', .35)
    paper = mat('#6a2448', .72, bump=(45, .16), Sheen_Weight=.25, Sheen_Tint='#c06a94')
    inner = mat('#eef0f8', .7, bump=(40, .1))
    g = gold(.3, '#eab35c', Emission_Color='#c98f3a', Emission_Strength=.18)
    silk(mat('#34102b', .46, Sheen_Weight=.8, Sheen_Roughness=.3, Sheen_Tint='#e08ac0'), -4.5, 4.5, -5.5, 5.5, 3.6, -.55)
    P = pros('PINK', 'MINT', 'CREAM')
    gul = empty((0, 1.7, 0))
    hydrangea(P['PINK'], (-.55, .1, -3.55), 1.25, 105, .34, parent=gul)
    hydrangea(P['MINT'], (1.35, -.1, -4.1), 1.0, 90, .36, parent=gul)
    hydrangea(P['CREAM'], (-2.0, -.3, -4.35), .8, 70, .38, parent=gul)
    st = mat('#7f8a4c', .6)
    sprig((-1.5, .5, -3.6), 7, 1.5, P['CREAM'], st, gul, .5)
    sprig((1.45, .5, -3.7), 7, 1.55, P['CREAM'], st, gul, .45)
    lf = mat('#3c5a3a', .45, noise=('#5f7d4c', 2, .3), Coat_Weight=.2)
    for x, z, r in ((-1.55, -3.1, -.7), (.55, -3.2, .75), (1.7, -3.55, .5), (.75, -3.5, .2)): leaf(1.0, .34, lf, (x, .5, z), (math.radians(75), r, 0), gul)
    cho, qog, flap, H = konvert(paper, inner, g)
    # oltin nishon: gortenziya va oval hoshiya
    em = empty((0, -.045, -H + .55))
    em.parent = flap
    tube([(.62 * math.cos(t), 0, .84 * math.sin(t)) for t in np.linspace(0, TAU, 80, endpoint=False)], .009, g, em, True)
    fl = [(.115 * abs(math.cos(2 * t)) ** .45 * math.cos(t) + 0, .115 * abs(math.cos(2 * t)) ** .45 * math.sin(t)) for t in np.linspace(0, TAU, 64, endpoint=False)]
    dk = mat('#6a2448', .6)
    for i in range(19):
        a, r = i * 2.39996, .36 * math.sqrt((i + .3) / 19)
        o = plate([fl], .012, g, .006, em)
        o.location = (r * math.cos(a) * 1.08, -.006 * (i % 3), .27 + r * math.sin(a) * .78)
        o.rotation_euler = (math.pi / 2, rnd.uniform(0, 1.5), 0)
        ball(.014, (o.location.x, -.03, o.location.z), dk, em, 2)
    tube([(0, 0, .02), (.015, 0, -.2), (-.04, 0, -.42), (-.07, 0, -.6)], .013, g, em)
    for s, z in ((1, -.4), (-1, -.3)):
        t = np.linspace(0, 1, 16)
        up = [(s * (.02 + .3 * q), z + .17 * q + .075 * math.sin(math.pi * q)) for q in t]
        dn = [(s * (.02 + .3 * q), z + .17 * q - .065 * math.sin(math.pi * q)) for q in t[::-1]]
        if s > 0: plate([up + dn[1:-1]], .012, g, .005, em)
        else: tube([(0, 0, .02), (-.1, 0, .1), (-.17, 0, .16)], .009, g, em)
    lamp('AREA', (-4, -7, 7), 760, '#ffe9e2', 2.2, (0, 0, 0))
    lamp('AREA', (4, -5, -3), 170, '#ffd6e4', 3, (0, 0, -2.5))
    lamp('AREA', (-3, -1.5, 5.5), 330, '#ff9ed2', 1.2, (1, 2, 2))
    cam = camera((0, -13, 0), (0, 0, 0), 8)
    def upd(p):
        t = seg(p, 0, .55)
        flap.rotation_euler = (-math.radians(lerp(0, 165, t)), 0, 0)
        flap.hide_render = t > .97
        for c in flap.children_recursive: c.hide_render = t > .97
        a, b = seg(p, .30, .88), seg(p, .38, .95)
        cho.location.z, qog.location.z = -9.5 * a, lerp(0, -10.5, b) + .35 * seg(p, .1, .4)
        u = seg(p, .38, 1)
        gul.location.z = lerp(-1.8, 0, u)
        gul.rotation_euler = (0, 0, lerp(.35, 0, u))
        aim(cam, (0, -13, .2), (0, 0, 0), lerp(8.3, 7.9, seg(p, 0, 1)))
    return upd

def bantik():
    """Ko'k kigiz konvert va pushti atlas bantik; oxirida ism va rasm uchun bo'sh ko'k sahifa"""
    world('#c9d2f2', .55)
    paper = mat('#6f86d6', .95, bump=(70, .55), noise=('#9aacec', 38, .22), Sheen_Weight=.35, Sheen_Tint='#dfe6ff')
    inner = mat('#fbeeec', .8, bump=(40, .12))
    g = gold(.3, '#e2b27a')
    atlas = mat('#f7aaa6', .3, Sheen_Weight=.35, Sheen_Roughness=.3, Sheen_Tint='#ffe9e4', Coat_Weight=.2)
    bg = mat('#8fa3e4', .95, bump=(70, .3), noise=('#a3b4ee', 38, .25))
    mesh([(-9, 2.6, -9), (9, 2.6, -9), (9, 2.6, 9), (-9, 2.6, 9)], [(0, 1, 2, 3)], bg)
    cho, qog, flap, H = konvert(paper, inner, g)
    def bow(root):
        t, u = np.meshgrid(np.linspace(0, 1, 70), np.linspace(-1, 1, 25), indexing='ij')
        for sd in (-1, 1):
            a = TAU * t
            q = (1 - np.cos(a)) / 2                                      # 0 tugunda, 1 eng chetda
            hw = .10 + .30 * q ** .7 * (1 - .12 * q) * np.sqrt(np.clip(1 - .55 * q ** 6, 0, 1))
            x = sd * (.06 + .92 * q ** .85 * (1 - .13 * np.abs(u) ** 2.5 * q ** 3))
            z = .30 * q ** 1.1 + u * hw - .05 * np.sin(np.pi * q) + .06 * u * q * np.sin(a)
            y = -.26 * np.sin(a) * (1 - .25 * u * u) - .035 * np.cos(u * 9 + sd) * (1 - q) ** 1.5 - .03 * np.sin(q * 5 + u * 2)
            surf(np.stack([x, y - .1, z], -1), atlas, root, thick=.012)
            s, v = np.meshgrid(np.linspace(0, 1, 60), np.linspace(-1, 1, 21), indexing='ij')
            w = .075 + .17 * s ** .8
            ang = .62 + .12 * sd * .4
            L = 1.12 * s + (-.17 * (1 - np.abs(v)) * s ** 6)             # uchi qaldirg'och dumi shaklida
            cx, cz = L * math.sin(ang) + .10 * np.sin(s * 4), -L * math.cos(ang)
            X, Z = cx + v * w * math.cos(ang), cz + v * w * math.sin(ang)
            Y = -.05 - .09 * np.sin(s * 5 + 1) * s - .035 * np.cos(v * 7) * (1 - s)
            surf(np.stack([sd * X, Y, Z], -1), atlas, root, thick=.012)
        th, ph = np.meshgrid(np.linspace(0, TAU, 60, endpoint=False), np.linspace(0, np.pi, 30), indexing='ij')
        r = 1 + .06 * np.cos(ph * 9)
        surf(np.stack([.135 * np.sin(ph) ** .6 * np.cos(th) * r, -.16 - .15 * np.sin(ph) ** .6 * np.sin(th) * r, .17 * np.cos(ph) + .02], -1).transpose(1, 0, 2), atlas, root, wrap=True)
        return root
    b = empty((0, -.08, -H - 1.02))
    b.parent = flap
    bow(b)
    b.scale = (1.02, 1.02, 1.02)
    # yakuniy sahifadagi lenta va bantik
    low = empty((0, 2.45, -3.1))
    x, u = np.meshgrid(np.linspace(-3.4, 3.4, 200), np.linspace(-1, 1, 15), indexing='ij')
    surf(np.stack([x, .06 - .05 * np.sin(x * 2.3) - .03 * np.cos(u * 6 + x), .16 * u + .05 * np.sin(x * 1.3)], -1), atlas, low, thick=.01)
    bow(empty((0, -.05, 0))).parent = low
    lamp('AREA', (-4, -7, 7), 1250, '#fff1e6', 1.6, (0, 0, 0))
    lamp('AREA', (5, -5, -2), 150, '#dfe6ff', 3, (0, 0, -1))
    cam = camera((0, -13, 0), (0, 0, 0), 8)
    def upd(p):
        t = seg(p, .06, .58)
        flap.rotation_euler = (-math.radians(165 * t), 0, 0)
        for c in flap.children_recursive: c.hide_render = t > .97
        a, k = seg(p, .34, .9), seg(p, .42, .98)
        cho.location.z, qog.location.z = -9.5 * a, lerp(0, -10.5, k) + .35 * seg(p, .1, .4)
        w = seg(p, .5, 1)
        low.rotation_euler = (0, lerp(.25, 0, w), 0)
        low.scale = (lerp(.8, 1, w),) * 3
        b.rotation_euler = (0, .05 * math.sin(p * 30) * (1 - seg(p, .05, .2)), 0)
        aim(cam, (0, -13, .2), (0, 0, 0), lerp(8.3, 7.9, seg(p, 0, 1)))
    return upd

def still(ratio, alpha=True):
    s = bpy.context.scene
    s['ratio'], s.render.film_transparent = ratio, alpha
def gullar(kinds):
    world('#cfa8b4', .5)
    P = pros(*{k[0] for k in kinds}, 'CREAM')
    lf = mat('#3c5a3a', .45, noise=('#5f7d4c', 2, .3), Coat_Weight=.2)
    for k, x, z, R in kinds: hydrangea(P[k], (x, -.2 * (k == 'PINK'), z), R, 100, .35)
    st = mat('#7f8a4c', .6)
    for x in (-1.75, 1.7): sprig((x, .5, -.2), 8, 1.35, P['CREAM'], st, None, .45)
    for x, z, r in ((-1.3, .1, -.8), (.15, .15, .35), (1.5, .0, .7), (-.3, .1, -.1)): leaf(1.05, .36, lf, (x, .5, z), (math.radians(75), r, 0))
    lamp('AREA', (-4, -7, 6), 700, '#fff0e8', 2.4, (0, 0, 0))
    lamp('AREA', (5, -4, 1), 200, '#ffd6e4', 3, (0, 0, 0))
    camera((0, -13, -.3), (0, 0, -.3), 3.7 * 1.05)
    still(1.05)
    return lambda p: None
def gulbir(): return gullar([('PINK', -.75, -.1, 1.12), ('MINT', 1.05, -.55, .88), ('CREAM', -1.75, -1.1, .62)])
def gulikki(): return gullar([('PLUM', .85, 0, 1.05), ('PINK', -.55, -.6, .8), ('PLUM', 1.7, -1.0, .6), ('CREAM', -1.6, -1.1, .55)])
def shoyi():
    world('#e6d8cc', .45)
    silk(mat('#f3e6d6', .45, Sheen_Weight=.5, Sheen_Tint='#ffffff', Coat_Weight=.1), -2.3, 2.3, -3.35, 3.35, 0, -.5, edge=.22)
    pb = ball(.075, (0, 0, -300), mat('#fff8f0', .12, Coat_Weight=1.), None, 3)
    for i in range(26):
        t = i / 25
        copy(pb, (1.42 + .3 * math.sin(t * 5), -1.3, 1.9 - 2.6 * t))
        copy(pb, (-1.75 + .22 * math.sin(t * 6 + 1), -1.3, -.2 - 2.4 * t))
    lamp('AREA', (-5, -4, 5), 620, '#fff2e2', 1.6, (0, 0, 0))
    lamp('AREA', (5, -5, 0), 90, '#ffd9e4', 3, (0, 0, 0))
    camera((0, -13, 0), (0, 0, 0), 7.4)
    still(2.0)
    return lambda p: None
def zal():
    """Shirinliklar turgan oltin likopcha, orqada ravoqlar va pardalar"""
    world('#5a3348', .3)
    wall = mat('#5b3247', .8, bump=(6, .1))
    H = 9
    def ar(cx, hw, sp): return [(cx - hw, -4)] + [(cx + hw * math.cos(t), sp + hw * math.sin(t)) for t in np.linspace(math.pi, 0, 30)] + [(cx + hw, -4)]
    plate([[(-7, -4), (-7, H), (7, H), (7, -4)], ar(-2.25, 1.35, 3.3), ar(2.25, 1.35, 3.3)], .5, wall, .03).location.y = 5
    mesh([(-9, 8, -6), (9, 8, -6), (9, 8, 11), (-9, 8, 11)], [(0, 1, 2, 3)], mat('#2a1522', .9))
    cur = mat('#e0a89a', .7, Sheen_Weight=.5, Sheen_Tint='#ffe0d0')
    def pard(cx, w, z0, z1, lean, y):
        v, u = np.meshgrid(np.linspace(0, 1, 60), np.linspace(0, 1, 220), indexing='ij')
        sq = 1 - .45 * np.sin(np.pi * np.clip(v * 1.2, 0, 1)) ** 2
        surf(np.stack([cx + lean * (1 - sq) + (u - .5) * w * sq, y + .13 * np.cos(u * 55) + .05 * np.sin(u * 23 + 3 * v), z0 + (z1 - z0) * v], -1), cur)
    pard(-2.9, 1.7, -3, 5.2, -.6, 5.7)
    pard(2.9, 1.7, -3, 5.2, .6, 5.7)
    P = pros('TEAL', 'MINT', 'PINK')
    for x, z, R in ((-2.7, .9, .85), (-1.9, .2, .7), (-3.1, -.2, .8), (2.8, 1.5, .75), (3.0, .3, .9)): hydrangea(P['TEAL'], (x, 3.6, z), R, 80, .36)
    # stol va likopcha
    x, y = np.meshgrid(np.linspace(-7, 7, 160), np.linspace(-4, 5, 140))
    surf(np.stack([x, y, -2.75 + .05 * np.sin(x * 2 + np.sin(y * 3)) + .04 * np.sin(y * 4 + x)], -1), mat('#8a6a70', .85, bump=(30, .5), Sheen_Weight=.4))
    g = gold(.27, '#c88f52')
    lathe([(0, -2.7), (.95, -2.7), (.98, -2.62), (.7, -2.5), (.3, -2.36), (.17, -2.1), (.26, -1.92), (.15, -1.72), (.2, -1.45), (.5, -1.3), (1.5, -1.2), (2.02, -1.08), (2.06, -1.0), (1.95, -1.03), (1.4, -1.1), (0, -1.12)], g, 80)
    # beze: burama krem
    t, h = np.meshgrid(np.linspace(0, TAU, 84, endpoint=False), np.linspace(0, 1, 34))
    R = .40 * (np.sin(np.pi * np.clip(.18 + .82 * h, 0, 1)) ** .75) * (1 + .17 * np.cos(7 * (t + 2.6 * h))) * (1 - .15 * h)
    mr = mat('#d98f92', .55, noise=('#eeb4ae', 2.2, .3), Subsurface_Weight=.35, Subsurface_Radius=(.3, .15, .1), Subsurface_Scale=.12)
    bz = surf(np.stack([R * np.cos(t), R * np.sin(t), .56 * h ** .9], -1), mr, wrap=True)
    bz.location = (0, 0, -300)
    for lev, (rr, n, z) in enumerate(((1.4, 13, -1.02), (.98, 10, -.66), (.55, 6, -.28), (.1, 1, .08))):
        for i in range(n):
            a = TAU * i / n + lev * .4
            px, py = .42 + rr * math.cos(a) * .92, rr * math.sin(a) * .9
            if px < -.35 and lev < 3: continue
            d = Vector((rr * math.cos(a), rr * math.sin(a), .9 if lev else .45)).normalized()
            e = d.to_track_quat('Z', 'Y').to_euler()
            copy(bz, (px, py, z + rnd.uniform(-.04, .04)), e, rnd.uniform(.92, 1.12))
    # chapda mayda feruza gullar, pastga oqib tushadi
    st = mat('#5d7a4e', .6)
    fl, ey = P['TEAL']
    f2, e2 = P['MINT']
    for i in range(300):
        u = rnd.uniform(0, 1)
        a = rnd.uniform(0, TAU)
        r = rnd.uniform(0, 1) ** .5
        c = Vector((lerp(-.25, -1.95, u), -.55, lerp(.55, -1.75, u ** 1.7)))
        w = lerp(.85, .32, u)
        q = c + Vector((w * r * math.cos(a), rnd.uniform(-.55, .3), w * r * math.sin(a)))
        copy((fl, f2)[i % 3 == 0], q, (math.radians(75) + rnd.uniform(-.8, .8), rnd.uniform(-.7, .7), rnd.uniform(0, 6)), rnd.uniform(.12, .2))
        copy(ey, q + Vector((0, -.02, 0)), s=.13)
        if i % 4 == 0: tube([(c.x, .1, c.z - .2), ((c.x + q.x) / 2, -.2, (c.z + q.z) / 2 - .05), tuple(q)], .012, st)
    lf = mat('#48694a', .5)
    for i in range(34):
        u = rnd.uniform(0, 1)
        leaf(.5, .13, lf, (lerp(.1, -1.9, u) + rnd.uniform(-.4, .4), -.4, lerp(.4, -1.6, u ** 1.7) + rnd.uniform(-.3, .3)), (math.radians(80), rnd.uniform(-2.6, 2.6), 0))
    lamp('AREA', (-5, -6, 6), 900, '#ffe6d4', 2.2, (0, 0, -.5))
    lamp('AREA', (4, -3, 5), 260, '#ffc4cf', 2, (0, 1, 0))
    lamp('AREA', (0, -3, 8), 420, '#ffd9b8', 3, (0, 5, 1))
    for s in (-1, 1): lamp('POINT', (s * 2.2, 7, 2.5), 45, '#ff9a90', .9)
    camera((0, -14, 1.1), (0, 0, .75), 8.0, 1.1)
    still(1.75, False)
    return lambda p: None

def fbm(w, h, n0, oct_=6, seed=1, gain=.55):
    from PIL import Image
    r, out, a, tot = np.random.default_rng(seed), np.zeros((h, w)), 1., 0.
    for i in range(oct_):
        k = n0 * 2 ** i
        g = Image.fromarray((r.random((max(2, int(k * h / w) + 2), k + 2)) * 255).astype('uint8'))
        out += a * (np.asarray(g.resize((w, h), Image.BICUBIC), float) / 255 - .5)
        tot += a
        a *= gain
    return out / tot * 2
def moon(n=900):
    """To'lin oy rasmi (RGBA): dengizlari, kraterlari va nurlari bilan"""
    y, x = np.mgrid[-1:1:n * 1j, -1:1:n * 1j]
    r = np.hypot(x, y)
    q = fbm(n, n, 3, 6, 11)
    sea = np.clip((q + .55 * np.exp(-((x + .3) ** 2 + (y + .25) ** 2) / .16) + .35 * np.exp(-((x - .35) ** 2 + (y + .1) ** 2) / .08) - .16) / .22, 0, 1)
    v = .86 - .30 * sea + .16 * fbm(n, n, 14, 5, 12, .7)
    rg = np.random.default_rng(3)
    for i in range(420):
        a, d = rg.uniform(0, TAU), rg.uniform(0, .97) ** .5
        cx, cy, R = d * math.cos(a), d * math.sin(a), .012 + .055 * rg.random() ** 5
        sq = max(.3, math.sqrt(max(0, 1 - d * d)))                # chetdagilar siqilgan ko'rinadi
        u, w = (x - cx) * math.cos(a) + (y - cy) * math.sin(a), -(x - cx) * math.sin(a) + (y - cy) * math.cos(a)
        k = np.hypot(u / sq, w) / R
        v += (.07 * np.exp(-((k - 1) / .25) ** 2) - .06 * np.exp(-(k / .8) ** 4)) * (1 if R > .02 else .6)
    for cx, cy, s in ((.12, .62, 1.), (-.42, .1, .6), (.55, -.45, .5)):
        k, t = np.hypot(x - cx, y - cy), np.arctan2(y - cy, x - cx)
        v += s * .10 * np.exp(-k / .2) * np.clip(np.sin(t * 9 + 2 * np.sin(t * 5)) + .3, 0, 1) + s * .2 * np.exp(-(k / .03) ** 2)
    v = np.clip(v, .12, 1.12) * (1 - .34 * r ** 5)
    c = np.clip(np.stack([v * 1.02, v * .76 - .03, v * .46 - .04], -1), 0, 1) ** 1.05
    return np.clip(np.concatenate([c, np.clip((1 - r) * n / 3, 0, 1)[..., None]], -1), 0, 1)
def emissive(arr, power=1.):
    m = picture(arr, 1., emit=power)
    L = m.node_tree.links
    b = m.node_tree.nodes['Principled BSDF']
    for l in list(b.inputs['Base Color'].links): L.remove(l)
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    b.inputs['Specular IOR Level'].default_value = 0
    return m
def range_(m, d0, d1, wid, hgt, base, seed, k=520, n=200, sharp=1., lift=lambda u: 0):
    """Tog' tizmasi: d0..d1 uzoqlikda, qirrali shovqindan"""
    q, a, w = 0, 1., 0
    for i in range(6):                                            # har qatlam qirrali: |shovqin|
        q = q + a * (1 - np.abs(fbm(k, n, 4 * 2 ** i, 1, seed + i, 1.)) * sharp) ** 2 * (1 if i == 0 else np.clip(q / w, 0, 1))
        w += a
        a *= .5
    q = q / w
    v, u = np.meshgrid(np.linspace(0, 1, n), np.linspace(-1, 1, k), indexing='ij')
    z = base + hgt * np.clip(q, 0, 1) ** 1.5 * np.sin(np.pi * np.clip(v * .62, 0, 1)) ** 1.1 + lift(u) * np.sin(np.pi * v / 2)
    return surf(np.stack([u * wid, d0 + (d1 - d0) * v, z], -1), m)
def snowy(rock, snow, z0, z1):
    m = mat(rock, .9)
    N, L = m.node_tree.nodes, m.node_tree.links
    g, s, mr, no, ad, mx = (N.new('ShaderNode' + t) for t in ('NewGeometry', 'SeparateXYZ', 'MapRange', 'TexNoise', 'Math', 'Mix'))
    L.new(g.outputs['Position'], s.inputs[0])
    no.inputs['Scale'].default_value, no.inputs['Detail'].default_value = .35, 6
    L.new(g.outputs['Position'], no.inputs['Vector'])
    ad.operation, ad.use_clamp = 'MULTIPLY_ADD', False
    L.new(no.outputs[0], ad.inputs[0])
    ad.inputs[1].default_value = 7
    L.new(s.outputs['Z'], ad.inputs[2])
    L.new(ad.outputs[0], mr.inputs[0])
    mr.inputs[1].default_value, mr.inputs[2].default_value = z0 + 3.5, z1 + 3.5
    mx.data_type = 'RGBA'
    L.new(mr.outputs[0], mx.inputs[0])
    mx.inputs[6].default_value, mx.inputs[7].default_value = srgb(rock), srgb(snow)
    L.new(mx.outputs[2], N['Principled BSDF'].inputs['Base Color'])
    return m
def join(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    return bpy.context.object
def wheat(m, m2, H=1., bend=.25, seed=0):
    """Bitta boshoq: poya, donlar va qiltiqlar"""
    r = np.random.default_rng(seed)
    t = np.linspace(0, 1, 12)
    P = np.c_[bend * H * t ** 2.6, 0 * t, H * (t - .12 * bend * t ** 4)]
    ob = [tube(P, .009, m2)]
    d = Vector(P[-1] - P[-2]).normalized()
    side = Vector((-d.z, 0, d.x))
    for i in range(9):
        c = Vector(P[-1]) + d * (.036 * i - .02)
        for s in (-1, 1):
            for w in ((side, Vector((0, 1, 0)))[i % 2],):
                g = ball(.03, c + w * s * .026, m, None, 2, (.62, .62, 1.35))
                ax = (d + w * s * .45).normalized()
                g.rotation_euler = ax.to_track_quat('Z', 'Y').to_euler()
                e = c + w * s * .03
                L = r.uniform(.16, .30)
                f = (d + w * s * .22 + Vector(r.uniform(-.1, .1, 3))).normalized()
                ob.append(g)
                ob.append(tube([e, e + f * L * .5, e + f * L + Vector((.02, 0, -.015))], .0032, m))
    lf = np.linspace(0, 1, 10)
    for s, z in ((1, .35), (-1, .55)):
        c = np.c_[s * .30 * lf + bend * H * z ** 2.6, 0 * lf, z * H + .26 * lf - .34 * lf ** 2]
        wd = .013 * np.sin(np.pi * np.clip(lf * .93 + .07, 0, 1))
        ob.append(surf(np.stack([c + np.c_[0 * wd, -wd, wd], c + np.c_[0 * wd, wd, -wd]], 1), m2))
    o = join(ob)
    o.location = (0, 0, -300)
    return o
def juft(at, s):
    """Kelin-kuyov orqadan ko'rinishi"""
    R = empty(at)
    R.scale = (s, s, s)
    suit = mat('#15131a', .75, Sheen_Weight=.3)
    skin, hair = mat('#c98f6c', .55, Subsurface_Weight=.1), mat('#1c110c', .85)
    gown = mat('#f6e7d3', .6, Sheen_Weight=.4, Subsurface_Weight=.1)
    def body(prof, m, x, fold=0, k=0, tr=0.):
        a = np.linspace(0, TAU, 96, endpoint=False)
        P = []
        for z, rx, ry in prof:
            f = 1 + fold * max(0, 1 - z / .95) * np.cos(a * k + 2.2 * math.sin(z * 4)) + fold * .5 * max(0, 1 - z / .95) * np.cos(a * (k // 2) + 1)
            q = max(0, 1 - z / .95)
            P.append(np.c_[x + rx * f * np.cos(a) + tr * q ** 2, ry * f * np.sin(a) - .22 * q ** 2 * (tr > 0), np.full(96, z)])
        return surf(np.array(P), m, R, wrap=True)
    x = -.30
    body([(.80, .02, .02), (.80, .175, .125), (.95, .17, .12), (1.12, .165, .115), (1.30, .19, .125), (1.40, .20, .12), (1.46, .165, .10), (1.51, .085, .07), (1.57, .055, .055)], suit, x)
    for q in (-1, 1): tube([(x + q * .085, 0, 0), (x + q * .085, 0, .45), (x + q * .075, 0, .9)], .082, suit, R)
    tube([(x - .13, 0, 1.44), (x - .20, 0, 1.38), (x - .24, .01, 1.26), (x - .262, .02, 1.12), (x - .25, -.02, .86)], .056, suit, R)
    tube([(x + .13, 0, 1.44), (x + .20, 0, 1.38), (x + .24, 0, 1.26), (x + .26, .0, 1.12), (.0, -.02, .87)], .056, suit, R)
    ball(.045, (.015, -.02, .83), skin, R, 3)
    for q in (-1, 1): ball(.068, (x + q * .178, 0, 1.415), suit, R, 3, (1, .95, .8))
    ball(.05, (x, 0, 1.58), skin, R, 3, (1, 1, 1.2))
    ball(.105, (x, .0, 1.70), skin, R, 4, (.85, 1, 1.18))
    ball(.112, (x, -.02, 1.735), hair, R, 4, (.88, 1, 1.05))
    x = .30
    body([(0, .52, .46), (.12, .47, .42), (.35, .37, .33), (.6, .265, .24), (.8, .185, .165), (.95, .13, .105), (1.02, .118, .095), (1.15, .135, .10), (1.28, .155, .105), (1.36, .14, .09), (1.40, .06, .05)], gown, x, .10, 13, .28)
    tube([(x - .145, 0, 1.31), (x - .23, .0, 1.08), (.03, -.02, .85)], .034, gown, R)
    tube([(x + .145, 0, 1.31), (x + .21, .0, 1.08), (x + .20, -.03, .86)], .034, gown, R)
    ball(.034, (x + .20, -.03, .83), skin, R, 3)
    ball(.04, (x, 0, 1.44), skin, R, 3, (1, 1, 1.4))
    ball(.10, (x, 0, 1.57), skin, R, 4, (.85, 1, 1.15))
    ball(.108, (x, -.02, 1.60), hair, R, 4, (.9, 1, 1.02))
    ball(.062, (x, -.10, 1.60), hair, R, 3)
    veil = mat('#fff3e2', .7, Alpha=.5, Sheen_Weight=.5)
    v, u = np.meshgrid(np.linspace(0, 1, 60), np.linspace(-1, 1, 60), indexing='ij')
    w = .07 + .40 * v ** 1.2
    surf(np.stack([x + u * w + .45 * v ** 2.2, -.13 - .30 * v ** 1.5 + .035 * np.cos(u * 14 + 2 * v) * v + .05 * u * u, 1.63 - 1.52 * v + .05 * u * u * v], -1), veil, R)
    return R
SKY = [(0, '#3d3742'), (.30, '#5d4d58'), (.42, '#8f6a72'), (.50, '#d0877c'), (.60, '#f3b48a'), (1, '#f3b48a')]
def dala(sky=True):
    """Bug'doyzor, tog'lar va shom osmoni; kamera (0,-13,0), ufq ekran o'rtasida"""
    G = -4.5
    if sky:
        h = np.linspace(0, 1, 512)
        c = np.array([[int(k[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, k in SKY])
        a = np.stack([np.interp(h, [q for q, _ in SKY], c[:, i]) for i in range(3)], -1)[:, None].repeat(64, 1)
        D = 460
        o = mesh([(-150, D, -150), (150, D, -150), (150, D, 150), (-150, D, 150)], [(0, 1, 2, 3)], emissive(a, 1.9), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    range_(snowy('#5d4b57', '#ffd9c8', 3.5, 9), 300, 420, 150, 31, -5, 26)
    range_(mat('#4a3a3a', .95, noise=('#5d4a40', .06, .3)), 170, 260, 90, 15, -6, 33, lift=lambda u: 6 * np.clip(u + .1, 0, 1))
    range_(mat('#3a2f22', .95, noise=('#57452a', .1, .3)), 95, 165, 60, 5, -5.5, 45, lift=lambda u: 5.5 * np.clip(u, 0, 1) ** 1.3 + 2 * np.clip(-u - .3, 0, 1))
    x, y = np.meshgrid(np.linspace(-1, 1, 160), np.linspace(0, 1, 200) ** 1.6)
    y = -3 + 125 * y
    surf(np.stack([x * (6 + y * .4 + 3), y, G - .12 + .5 * np.sin(x * 4 + y * .06) * np.clip(y / 60, 0, 1)], -1), mat('#8a5a20', .95, noise=('#c48a35', 1.2, .3), bump=(3, 1.)))
    m, m2 = mat('#dba95a', .5, noise=('#f0cf8a', 4, .3), Subsurface_Weight=.2, Subsurface_Radius=(.3, .15, .05)), mat('#a8782e', .6)
    pr = [wheat(m, m2, 1.0, b, i) for i, b in enumerate((.12, .3, .45, -.25, .2))]
    r = np.random.default_rng(8)
    for i in range(9500):
        d = 14.9 + 75 * r.random() ** 1.9                       # yaqinda zich, uzoqda siyrak
        X = r.uniform(-1, 1) * (.165 * d + .8)
        if abs(X - .25) < 1.35 and 28 < d < 33.5 and r.random() < .7: continue
        q = copy(pr[r.integers(5)], (X, d - 13, G - .1 - .34 * max(0, 18 - d)), (r.uniform(-.12, .12), r.uniform(-.02, .2), r.uniform(-.7, .7)), r.uniform(.85, 1.3) * (1.35 + .006 * d) * (.72 if abs(X - .1) < 3.2 and 21 < d < 32 else 1))
    juft((.0, 18, G - .1), 2.45)
    lamp('SUN', (0, 0, 0), 3.2, '#ffc79a', .06, (.55, -.75, -.42))
    lamp('SUN', (0, 0, 0), 1.5, '#ffd9b5', .3, (-.45, .8, -.5))
def tolinoy(manzara=True):
    world('#7a6068', .55)
    if manzara: dala()
    paper = mat('#4b2f26', .92, bump=(55, .3), noise=('#5a3a2e', 30, .25), Sheen_Weight=.35, Sheen_Tint='#c08a6a')
    inner = mat('#f4efec', .8, bump=(40, .1))
    g = gold(.28, '#e7ac62', Emission_Color='#c98a3a', Emission_Strength=.25)
    cho, qog, flap, H = konvert(paper, inner, g)
    art = empty((0, -.05, -H))
    art.parent = flap
    M = moon()
    a = np.linspace(0, TAU, 90, endpoint=False)
    R, cz = .98, 1.5
    disc = mesh([(R * math.cos(t), 0, cz + R * math.sin(t)) for t in a], [tuple(range(90))], emissive(M[..., :3], 1.5), False, art, uv=[(.5 + .495 * math.cos(t), .5 + .495 * math.sin(t)) for t in a])
    r = np.random.default_rng(6)
    xs = np.linspace(-5.4, 5.4, 420)
    for lay, (z0, amp, y) in enumerate(((.74, .62, -.012), (.42, .40, -.028))):
        n = 1 - np.abs(np.interp(xs, np.linspace(-5.4, 5.4, 23), r.uniform(-1, 1, 23)))
        n = n * .74 + .26 * (1 - np.abs(np.interp(xs, np.linspace(-5.4, 5.4, 85), r.uniform(-1, 1, 85)))) + .06 * np.interp(xs, np.linspace(-5.4, 5.4, 400), r.uniform(-1, 1, 400))
        zz = z0 - .25 + amp * n * (1 + .35 * np.exp(-xs ** 2 / 1.2))
        P = np.stack([np.stack([xs, 0 * xs + y, zz], -1), np.stack([xs, 0 * xs + y, zz * 0 + .24], -1), np.stack([xs, 0 * xs + .045, zz * 0 + .02], -1)], 0)
        surf(P, paper, art)
        tube(np.c_[xs, 0 * xs + y - .004, zz], .007, g, art, smooth=False)
        for i in range(8, 412, 2):                                # yonbag'ir chiziqlari
            if r.random() < .8:
                L = r.uniform(.05, .13) + .5 * max(0, zz[i] - z0 - .12) * r.random()
                s = 1 if zz[min(419, i + 7)] < zz[max(0, i - 7)] else -1
                tube([(xs[i], y - .003, zz[i]), (xs[i] + s * L * .5, y - .003, zz[i] - L * .55), (xs[i] + s * L * .8, y - .003, max(.1, zz[i] - L))], .003, g, art, smooth=False)
    # surguch muhr va hilol
    seal = empty((0, -.06, -H - 1.12))
    seal.parent = flap
    wax = mat('#7a3f22', .3, Coat_Weight=.6, bump=(5, .25))
    t = np.linspace(0, TAU, 120, endpoint=False)
    e = 1 + .05 * np.sin(3 * t + 1) + .035 * np.sin(5 * t) + .02 * np.sin(9 * t + 2)
    prof = [(0, -.05), (.27, -.05), (.30, -.06), (.325, -.10), (.36, -.115), (.40, -.10), (.43, -.05), (.435, 0)]
    surf(np.array([np.c_[r_ * (1 + (e - 1) * (r_ / .43) ** 3) * np.cos(t), 0 * t + y_, r_ * (1 + (e - 1) * (r_ / .43) ** 3) * np.sin(t)] for r_, y_ in prof]), wax, seal, wrap=True)
    b = np.linspace(-2.2, 2.2, 40)
    cr = [(-.17 * math.cos(q) + .0, .17 * math.sin(q)) for q in b] + [(-.145 * math.cos(q) * .95 + .065, .145 * math.sin(q) * .95) for q in np.linspace(1.95, -1.95, 40)]
    plate([cr], .02, g, .006, seal).location = (.02, -.062, 0)
    key = lamp('AREA', (-4, -7, 7), 780, '#ffe6cf', 2, (0, 0, 0))
    cam = camera((0, -13, 0), (0, 0, 0), 8)
    cam.data.clip_end = 1500
    def upd(p):
        q = seg(p, .04, .56)
        flap.rotation_euler = (-math.radians(165 * q), 0, 0)
        for c in flap.children_recursive: c.hide_render = q > .97
        a, k = seg(p, .34, .9), seg(p, .42, .98)
        cho.location.z, qog.location.z = -9.5 * a, lerp(0, -10.5, k) + .35 * seg(p, .1, .4)
        key.data.energy = 780 * (1 - .9 * seg(p, .6, 1))
        aim(cam, (0, -13, 0), (0, 0, 0), lerp(8.3, 7.8, seg(p, 0, 1)))
    return upd
def konvertoy():
    """Faqat konvert, orqasi shaffof: manzara qimirlamaydi, kadrlar tayyor manzara ustiga qo'yiladi (ancha tez)"""
    still(13 / 6)
    return tolinoy(False)
def oyold():
    """Faqat oldingi qatlam (tog', dala, kelin-kuyov), osmon shaffof: oy shu qatlam ortidan ko'tariladi"""
    world('#7a6068', .55)
    dala(False)
    lamp('AREA', (-4, -7, 7), 78, '#ffe6cf', 2, (0, 0, 0))
    camera((0, -13, 0), (0, 0, 0), 7.8).data.clip_end = 1500
    still(13 / 6)
    return lambda p: None
def boshoq():
    """Boshoqlarga ilingan ikki uzuk, shom nurida"""
    world('#6b4430', .6)
    y, x = np.mgrid[0:1:256j, 0:1:192j]
    c = np.stack([.30 + .62 * np.exp(-((x - .68) ** 2 + (y - .30) ** 2) / .07), .17 + .40 * np.exp(-((x - .68) ** 2 + (y - .30) ** 2) / .06), .10 + .17 * np.exp(-((x - .68) ** 2 + (y - .30) ** 2) / .05)], -1)
    mesh([(-9, 9, -10), (9, 9, -10), (9, 9, 10), (-9, 9, 10)], [(0, 1, 2, 3)], emissive(c, 1.), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    m, m2 = mat('#dc9c3a', .45, noise=('#f6cf72', 14, .3), Subsurface_Weight=.25, Subsurface_Radius=(.3, .15, .05)), mat('#a8782e', .55)
    pr = [wheat(m, m2, 1., b, i) for i, b in enumerate((.10, .28, -.22, .4))]
    r = np.random.default_rng(4)
    for i in range(150):
        yy = r.uniform(1.2, 7)
        copy(pr[r.integers(4)], (r.uniform(-4.4, 4.4), yy, -4.6 + r.uniform(-.8, .5)), (r.uniform(-.1, .1), r.uniform(-.1, .2), r.uniform(-.8, .8)), r.uniform(3.6, 5.))
    for X, z, k, s, w in ((-.62, -4.0, 0, 4.7, .06), (.75, -4.3, 2, 4.6, .02), (-1.7, -4.3, 1, 4.3, -.05), (1.75, -4.4, 0, 4.2, .1), (.05, -5.0, 1, 4.3, 0)): copy(pr[k], (X, 0, z), (0, w, .1), s)
    g = gold(.12, '#f0b45e')
    for X, z, R, ry, rz in ((-.10, -.30, .72, .25, .5), (.62, -.62, .62, -.35, -.55)):
        t = np.linspace(0, TAU, 120, endpoint=False)
        b = np.linspace(0, TAU, 24, endpoint=False)
        P = np.array([np.c_[(R + .045 * np.cos(b)) * math.cos(q), .13 * np.sin(b), (R + .045 * np.cos(b)) * math.sin(q)] for q in t])
        o = mesh(P, [(i * 24 + j, i * 24 + (j + 1) % 24, ((i + 1) % 120) * 24 + (j + 1) % 24, ((i + 1) % 120) * 24 + j) for i in range(120) for j in range(24)], g)
        o.location, o.rotation_euler = (X, -.25, z), (.15, ry, rz)
    lamp('AREA', (4, 5, 4), 900, '#ffb56e', 2, (0, 0, 0))
    lamp('AREA', (-4, -6, 5), 800, '#ffe3c4', 2.5, (0, 0, 0))
    camera((0, -10, .2), (0, 0, -.1), 4.6, .7)
    still(1.4, False)
    return lambda p: None

if __name__ == '__main__':
    name, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
    a, b = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, n - 1)
    w = int(sys.argv[6]) if len(sys.argv) > 6 else 540
    spp = int(sys.argv[7]) if len(sys.argv) > 7 else 40
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    upd = globals()[name]()
    c = sc.cycles
    c.samples, c.use_denoising, c.max_bounces, c.transmission_bounces, c.glossy_bounces, c.diffuse_bounces = spp, True, 8, 7, 4, 2
    c.sample_clamp_indirect, c.caustics_reflective, c.caustics_refractive = 4, False, False
    c.adaptive_threshold = .03
    sc.render.use_persistent_data = True
    sc.render.resolution_x, sc.render.resolution_y = w, int(w * sc.get('ratio', 13 / 6) / 2) * 2
    sc.view_settings.look = 'AgX - Medium High Contrast'
    os.makedirs(out, exist_ok=True)
    for i in range(a, b + 1):
        upd(i / max(1, n - 1))
        sc.render.filepath = os.path.join(out, f'{i:03d}.png')
        bpy.ops.render.render(write_still=True)
