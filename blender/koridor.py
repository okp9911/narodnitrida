# Koridor stanice Národní třída: model, materiály, světla, zapečení světla, export.
# Spuštění v Blenderu: Scripting -> otevřít -> Run, nebo  blender -b -P koridor.py
# Rozměry v metrech jsou odečtené z fotografie. Osa Y v Blenderu vede koridorem.
import bpy, bmesh, math, sys, os
from mathutils import Vector
OUT = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else bpy.path.abspath('//')
FAST = '--fast' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
P = lambda x, y, z: Vector((x, -z, y))          # x vpravo, y nahoru, z k divákovi -> souřadnice Blenderu

Z0, Z1, OA, OB = 16, -48, -30.2, -34.6           # začátek, konec, průchod k vlakům
GX, YB, SH, SW, DIV, FW = 3.16, .58, 1.875, 1.055, .07, 2.24
FR = [(-1, -3.37), (-1, -10.15), (1, -13.5), (-1, -17.2), (1, -20.0), (1, -26.6)]

# ---------------------------------------------------------------- materiály
def col(name):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if name not in sc.collection.children: sc.collection.children.link(c)
    return c
class N:                                          # malý pomocník na uzly
    def __init__(s, mat): mat.use_nodes = True; s.t = mat.node_tree; s.b = s.t.nodes['Principled BSDF']
    def add(s, kind, **k):
        n = s.t.nodes.new(kind)
        for a, v in k.items(): setattr(n, a, v)
        return n
    def math(s, op, a, b=None):
        n = s.add('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: s.t.links.new(v, n.inputs[i])
        return n.outputs[0]
    def link(s, a, b): s.t.links.new(a, b)
def material(name, rgb, rough=.5, metal=0, emit=None, power=0):
    m = bpy.data.materials.new(name); n = N(m); n.b.inputs['Base Color'].default_value = (*rgb, 1); n.b.inputs['Roughness'].default_value = rough; n.b.inputs['Metallic'].default_value = metal
    if emit: n.b.inputs['Emission Color'].default_value = (*emit, 1); n.b.inputs['Emission Strength'].default_value = power
    m.diffuse_color = (*rgb, 1); return m
def lines(m, period, offset, width, rgb):         # spáry po délce koridoru
    n = N(m); g = n.add('ShaderNodeNewGeometry'); x = n.add('ShaderNodeSeparateXYZ'); n.link(g.outputs['Position'], x.inputs[0])
    d = n.math('ABSOLUTE', n.math('SUBTRACT', n.math('FRACT', n.math('ADD', n.math('DIVIDE', n.math('ADD', x.outputs[1], offset), period), 100.5)), .5))
    k = n.math('LESS_THAN', d, width / period); mix = n.add('ShaderNodeMix', data_type='RGBA'); n.link(k, mix.inputs['Factor']); mix.inputs[6].default_value = n.b.inputs['Base Color'].default_value; mix.inputs[7].default_value = (*rgb, 1); n.link(mix.outputs[2], n.b.inputs['Base Color'])
Mt = {
 'podlaha': material('podlaha', (.15, .133, .108), .32), 'stena': material('stena', (.60, .275, .006), .16), 'rimsa': material('rimsa', (.43, .385, .32), .5), 'klenba': material('klenba', (.42, .37, .31), .42),
 'cerna': material('cerna', (.005, .0055, .007), .34), 'nerez': material('nerez', (.62, .61, .58), .24, 1), 'zarivka': material('zarivka', (1, 1, 1), .5, 0, (.96, 1, .95), 6), 'podhled': material('podhled', (.75, .77, .72), .6),
 'obrazovka': material('obrazovka', (.003, .003, .004), .06), 'cedule': material('cedule', (.9, .5, .06), .4, 0, (1, .55, .08), .5), 'plast': material('plast', (.55, .52, .47), .5), 'pruchod': material('pruchod', (.56, .26, .006), .3), 'strop': material('strop', (.45, .4, .33), .7),
 'vlak_bila': material('vlak_bila', (.60, .61, .61), .28), 'vlak_cervena': material('vlak_cervena', (.42, .02, .02), .28), 'vlak_okno': material('vlak_okno', (.5, .45, .35), .1, 0, (1, .88, .66), .7), 'spara': material('spara', (.02, .02, .022), .6),
}
lines(Mt['stena'], 1.55, -8.6, .028, (.76, .52, .010)); lines(Mt['klenba'], 1.65, -6.8, .012, (.05, .04, .03)); lines(Mt['rimsa'], 3.3, -4.36, .008, (.08, .065, .05))
n = N(Mt['podlaha']); g = n.add('ShaderNodeNewGeometry'); br = n.add('ShaderNodeTexBrick', offset=.37, squash=1); n.link(g.outputs['Position'], br.inputs['Vector'])
for k, v in {'Scale': 1, 'Mortar Size': .004, 'Brick Width': .44, 'Row Height': .66}.items(): br.inputs[k].default_value = v
br.inputs['Color1'].default_value = (.128, .112, .09, 1); br.inputs['Color2'].default_value = (.175, .156, .128, 1); br.inputs['Mortar'].default_value = (.05, .045, .038, 1)
no = n.add('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 95; no.inputs['Detail'].default_value = 3; n.link(g.outputs['Position'], no.inputs['Vector']); r = n.add('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[0].color = (.42, .42, .42, 1); r.color_ramp.elements[1].position = .72; r.color_ramp.elements[1].color = (2.6, 2.5, 2.35, 1); n.link(no.outputs[0], r.inputs[0])
mx = n.add('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs['Factor'].default_value = 1; n.link(br.outputs[0], mx.inputs[6]); n.link(r.outputs[0], mx.inputs[7]); n.link(mx.outputs[2], n.b.inputs['Base Color'])

# ---------------------------------------------------------------- geometrie
def mesh(name, verts, faces, mat, where, smooth=False, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.materials.append(Mt[mat]); o = bpy.data.objects.new(name, me); col(where).objects.link(o)
    if uv: l = me.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', uv[lp.vertex_index]) for i, lp in enumerate(me.loops)]
    if smooth: me.shade_smooth()
    me.update(); return o
GRID = {}                                          # rozměry mřížek kvůli vyhlazení světla
def facing(o, pt):                                # normály směrem k danému bodu osy koridoru
    me = o.data; bm = bmesh.new(); bm.from_mesh(me)
    for f in bm.faces:
        c = f.calc_center_median(); t = Vector((pt[0], c.y, pt[1])) - c
        if f.normal.dot(t) < 0: f.normal_flip()
    bm.to_mesh(me); bm.free(); me.update()
def loft(name, pts, mat, za, zb, step, where='Architektura', look=(0, 1.7), smooth=True):   # profil tažený koridorem
    nz = max(1, round(abs(zb - za) / step)); vs, fs, k = [], [], len(pts)
    for j in range(nz + 1):
        z = za + (zb - za) * j / nz; vs += [P(x, y, z) for x, y in pts]
    for j in range(nz):
        for i in range(k - 1): a = j * k + i; fs.append((a, a + 1, a + k + 1, a + k))
    o = mesh(name, vs, fs, mat, where, smooth); facing(o, look); GRID[o.name] = (nz + 1, k); return o
def dense(pts, d):                                # zhustí profil, aby se zapečené světlo hladce měnilo
    r = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        n = max(1, round(math.dist(a, b) / d)); r += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return r
def curve(pts, n=5):                              # Catmull-Rom, hladká křivka stěny a římsy
    r, q = [], [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(q) - 2):
        for k in range(n):
            t = k / n; r.append(tuple(.5 * (2 * q[i][a] + (q[i + 1][a] - q[i - 1][a]) * t + (2 * q[i - 1][a] - 5 * q[i][a] + 4 * q[i + 1][a] - q[i + 2][a]) * t * t + (3 * q[i][a] - q[i - 1][a] - 3 * q[i + 1][a] + q[i + 2][a]) * t ** 3) for a in (0, 1)))
    return r + [pts[-1]]
def box(name, x0, x1, y0, y1, z0, z1, mat, where, bevel=0, seg=3):
    a, b = P(min(x0, x1), min(y0, y1), max(z0, z1)), P(max(x0, x1), max(y0, y1), min(z0, z1)); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector([a[i] + (b[i] - a[i]) * (v.co[i] + .5) for i in range(3)])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(Mt[mat]); o = bpy.data.objects.new(name, me); col(where).objects.link(o)
    if bevel: m = o.modifiers.new('Bevel', 'BEVEL'); m.width = bevel; m.segments = seg; m.harden_normals = True; me.shade_smooth()
    return o
def pipe(name, pts, r, mat, where, closed=False, res=3):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*P(*q), 1)
    c.materials.append(Mt[mat]); o = bpy.data.objects.new(name, c); col(where).objects.link(o); return o

ST = .35
gx = [-4 + .2 * i for i in range(41)]
loft('Podlaha', [(x, 0) for x in gx], 'podlaha', Z0, Z1, .25, smooth=False)
R, YC = 5.15, 4.78 - 5.15
loft('Klenba', [(-3.28 + 6.56 * i / 32, YC + math.sqrt(R * R - (-3.28 + 6.56 * i / 32) ** 2)) for i in range(33)], 'klenba', Z0, Z1, .7)
wall = curve([(3.46, .34), (3.57, .7), (3.63, 1.1), (3.64, 1.5), (3.60, 1.9), (3.52, 2.25), (3.40, 2.66)], 3); corn = curve([(3.22, 2.77), (3.20, 2.97), (3.15, 3.19), (3.07, 3.41), (2.94, 3.63)], 3)
for s, S in ((-1, 'L'), (1, 'P')):
    m = lambda a: [(x * s, y) for x, y in a]
    for i, (a, b) in enumerate(((Z0, OA), (OB, Z1))):
        loft(f'Sokl_{S}{i}', m([(3.56, 0), (3.52, .34)]), 'cerna', a, b, ST); loft(f'Stena_{S}{i}', m(wall), 'stena', a, b, .25)
    loft(f'Podhled_{S}', m([(3.40, 2.66), (3.46, 2.80), (3.22, 2.83), (3.22, 2.77)]), 'podhled', Z0, Z1, ST, look=(0, 1.2), smooth=False)
    loft(f'Rimsa_{S}', m(corn), 'rimsa', Z0, Z1, ST); loft(f'Rimsa_hrana_{S}', m([(2.94, 3.63), (3.3, 3.58)]), 'podhled', Z0, Z1, .7, look=(0, 9), smooth=False)
    z, i = Z0 - .1, 0
    while z > Z1 + 1.6: pipe(f'Zarivka_{S}{i:02d}', [(s * 3.32, 2.75, z), (s * 3.32, 2.75, z - 1.5)], .024, 'zarivka', 'Svítidla', res=1); z -= 1.65; i += 1
    for y in (.37, .24):
        p = [(s * 3.44, y, Z0)]
        for side, z in FR:
            if side == s: p += [(s * a, y, z + b) for a, b in ((3.44, .22), (3.16, .20), (3.08, .17), (3.045, .10), (3.045, -FW - .10), (3.08, -FW - .17), (3.16, -FW - .20), (3.44, -FW - .22))]
        pipe(f'Zabradli_{S}_{int(y*100)}', p + [(s * 3.44, y, OA + .1)], .021, 'nerez', 'Zábradlí'); pipe(f'Zabradli_{S}_{int(y*100)}b', [(s * 3.44, y, OB - .1), (s * 3.44, y, Z1)], .021, 'nerez', 'Zábradlí')
    # průchod k nástupišti a vlak
    fl = lambda nm, x0, x1, y, za, zb, mt, up: facing(mesh(nm, [P(s * (x0 + (x1 - x0) * i / 12), y, za + (zb - za) * j / 40) for j in range(41) for i in range(13)], [(j * 13 + i, j * 13 + i + 1, j * 13 + i + 14, j * 13 + i + 13) for j in range(40) for i in range(12)], mt, 'Nástupiště'), (0, 1.5 if up else 1.5))
    for nm in ('Nastupiste', 'Strop_pruchod', 'Strop_nastupiste'): GRID[f'{nm}_{S}'] = (41, 13)
    fl(f'Nastupiste_{S}', 3.45, 7.55, .002, -20, -46, 'podlaha', 1); fl(f'Strop_pruchod_{S}', 3.3, 6.2, 2.66, OA, OB, 'strop', 0); fl(f'Strop_nastupiste_{S}', 6.2, 8.2, 3.05, -20, -46, 'strop', 0)
    for z, d in ((OA, .16), (OB, -.16)): box(f'Pilir_{S}{"ab"[d < 0]}', s * 3.5, s * 6.2, 0, 2.70, z, z + d, 'pruchod', 'Nástupiště', .02); box(f'Lem_{S}{"ab"[d < 0]}', s * 3.36, s * 3.52, 0, 2.68, z - .02 * (1 if d > 0 else -1), z + d * .7, 'nerez', 'Nástupiště', .01)
    body = curve([(7.74, .12), (7.72, .6), (7.70, 1.4), (7.73, 2.3), (7.86, 2.8), (8.2, 3.1)], 3)
    loft(f'Vlak_telo_{S}', m(body), 'vlak_bila', -20, -46, .6, 'Vlak'); loft(f'Vlak_pruh_{S}', m([(7.725, .14), (7.71, .62)]), 'vlak_cervena', -20, -46, 1, 'Vlak'); loft(f'Vlak_linka_{S}', m([(7.705, 2.30), (7.735, 2.52)]), 'vlak_cervena', -20, -46, 1, 'Vlak')
    for i in range(5):
        c = -22.6 - i * 4.8 - (.9 if s > 0 else 0)
        for k in (-1, 1):
            box(f'Dvere_{S}{i}{k}', s * 7.69, s * 7.74, .14, 2.18, c + k * .012, c + k * .66, 'vlak_bila', 'Vlak', .012); box(f'Dvere_okno_{S}{i}{k}', s * 7.68, s * 7.72, 1.08, 1.98, c + k * .12, c + k * .55, 'vlak_okno', 'Vlak', .05, 4); box(f'Okno_{S}{i}{k}', s * 7.68, s * 7.72, 1.14, 2.0, c + k * .93, c + k * 2.12, 'vlak_okno', 'Vlak', .07, 4)
for k, (s, z) in enumerate(FR):
    a, b = z + .06, z - FW - .06
    box(f'Ram_{k+1}', s * (GX + .03), s * 3.42, .52, 2.53, a, b, 'cerna', 'Rámy', .035, 4); box(f'Ram_{k+1}_podstavec', s * (GX + .06), s * 3.5, 0, .53, a - .05, b + .05, 'cerna', 'Rámy', .012)
    for y0, y1, za, zb in ((2.47, 2.535, a, b), (.515, .565, a, b), (.52, 2.53, a, z), (.52, 2.53, z - FW, b)): box(f'Ram_{k+1}_lista', s * (GX - .012), s * (GX + .06), y0, y1, za, zb, 'cerna', 'Rámy', .012)
    box(f'Ram_{k+1}_pricka', s * (GX - .002), s * (GX + .05), YB - .03, YB + SH + .03, z - FW / 2 + DIV / 2, z - FW / 2 - DIV / 2, 'cerna', 'Rámy', .006)
    for j in (0, 1):
        c = z - FW / 2 + (-1 if j else 1) * (SW + DIV) / 2; l, r = (c + SW / 2, c - SW / 2) if s < 0 else (c - SW / 2, c + SW / 2); x = s * GX
        o = mesh(f'Obrazovka_{k*2+j+1:02d}', [P(x, YB, l), P(x, YB, r), P(x, YB + SH, r), P(x, YB + SH, l)], [(0, 1, 2, 3)], 'obrazovka', 'Obrazovky', uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); facing(o, (0, 1.5))
box('Cedule_telo', -1.45, 1.45, 2.52, 3.12, -31, -31.12, 'cerna', 'Cedule', .012); o = mesh('Cedule', [P(-1.42, 2.55, -30.985), P(1.42, 2.55, -30.985), P(1.42, 3.09, -30.985), P(-1.42, 3.09, -30.985)], [(0, 1, 2, 3)], 'cedule', 'Cedule', uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
box('Cedule_traverza', -3.02, 3.02, 3.30, 3.36, -31.02, -31.08, 'nerez', 'Cedule', .008)
for x in (-1.1, 1.1): box('Cedule_zaves', x - .012, x + .012, 3.1, 3.32, -31.04, -31.064, 'nerez', 'Cedule')
# drobnosti z fotky: kamera, mřížky reproduktorů na římse
box('Kamera', 2.02, 2.16, 3.92, 4.02, -11.2, -11.62, 'plast', 'Drobnosti', .02); pipe('Kamera_drzak', [(2.1, 4.0, -11.45), (2.34, 4.12, -11.45), (2.42, 4.22, -11.45)], .016, 'plast', 'Drobnosti')
for s in (-1, 1):
    for z in (-6.9, -14.6, -22.4, -28.6):
        for i in range(6): x0, y0 = 3.165, 3.08 + i * .022; box('Mrizka', s * (x0 - .012), s * (x0 + .02), y0, y0 + .010, z, z - .24, 'spara', 'Drobnosti')

# ---------------------------------------------------------------- světla
def area(name, x, y, za, zb, w, aim, rgb, watt):
    L = bpy.data.lights.new(name, 'AREA'); L.shape = 'RECTANGLE'; L.size = w; L.size_y = abs(za - zb); L.energy = watt * abs(za - zb); L.color = rgb; o = bpy.data.objects.new(name, L); col('Světla').objects.link(o); o.location = P(x, y, (za + zb) / 2)
    d = P(*aim, 0).normalized(); yv = Vector((0, 1, 0)); zv = -d; xv = yv.cross(zv).normalized(); from_ = __import__('mathutils').Matrix((xv, yv, zv)).transposed(); o.rotation_euler = from_.to_euler()
z = Z0
while z > Z1:
    e = max(z - 8, Z1)
    for s in (-1, 1): area('Zarivky', s * 3.30, 2.72, z, e, .06, (-s * .42, -.9), (.97, 1, .94), 10.5); area('Podsviceni', s * 3.17, 3.66, z, e, .10, (-s * .25, .97), (1, .70, .46), 8.5)
    z = e
for s in (-1, 1): area('Nastupiste', s * 6.8, 3.02, -20, -46, .25, (0, -1), (1, .97, .88), 15); area('Pruchod', s * 4.8, 2.63, OA - .3, OB + .3, .3, (0, -1), (1, .95, .85), 10)
w = bpy.data.worlds.new('Svet'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0

# ---------------------------------------------------------------- kamera přesně z místa fotky
cam = bpy.data.cameras.new('Fotka'); cam.lens_unit = 'FOV'; cam.angle = 2 * math.atan(1288 / 1933); co = bpy.data.objects.new('Fotka', cam); sc.collection.objects.link(co); co.location = P(-.9, 1.72, 0); co.rotation_euler = (math.radians(90) - .039, 0, .134); sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .55; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.resolution_x, sc.render.resolution_y = 2000, 1500

# ---------------------------------------------------------------- zapečení světla do barev vrcholů
bpy.ops.object.select_all(action='DESELECT')
curves = [o for o in sc.objects if o.type == 'CURVE']
for o in curves: o.select_set(True)
bpy.context.view_layer.objects.active = curves[0]; bpy.ops.object.convert(target='MESH')
for o in [o for o in sc.objects if o.type == 'MESH' and o.modifiers]:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH')
skip = ('zarivka', 'obrazovka', 'cedule', 'vlak_okno')
bake = [o for o in sc.objects if o.type == 'MESH' and o.data.materials[0].name not in skip]
for o in sc.objects: o.select_set(o in bake)
for o in bake: a = o.data.color_attributes.new('Svetlo', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a
bpy.context.view_layer.objects.active = bake[0]; sc.cycles.samples = 24 if FAST else 300; sc.cycles.max_bounces = 6; sc.render.bake.target = 'VERTEX_COLORS'; sc.render.bake.use_pass_color = False
print('BAKE', len(bake), sum(len(o.data.vertices) for o in bake), flush=True)
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
import numpy as np
mx = []
for o in bake: a = o.data.color_attributes['Svetlo']; v = np.zeros(len(a.data) * 4, 'f'); a.data.foreach_get('color', v); v = v.reshape(-1, 4); mx.append((o.name, v[:, :3].mean(), v[:, :3].max()))
for q in sorted(mx, key=lambda q: -q[2])[:6]: print(q)
for nm in ('Podlaha', 'Klenba', 'Stena_L0', 'Rimsa_L'): print([q for q in mx if q[0] == nm])
def blur(a, axis, sigma):                          # gaussovské vyhlazení šumu podél jedné osy mřížky
    r = int(sigma * 3 + 1); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * sigma ** 2)); k /= k.sum(); pad = [(0, 0)] * 3; pad[axis] = (r, r); return np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), axis, np.pad(a, pad, mode='edge'))
for o in bake:                                    # světlo je podél koridoru skoro stejné, proto se smí hladit hlavně po délce
    if o.name not in GRID: continue
    sg = {'Kle': (7, .8), 'Rim': (8, .5), 'Ste': (2.2, .9), 'Pod': (2.0, 1.2), 'Vla': (4, .4), 'Str': (4, 2), 'Nas': (3, 1)}.get(o.name[:3])
    if not sg: continue
    if o.name.startswith('Podhled'): sg = (3, 0)                    # podhled má ostré hrany, napříč se nehladí
    A = o.data.color_attributes['Svetlo']; v = np.zeros(len(A.data) * 4, 'f'); A.data.foreach_get('color', v); g = v.reshape(*GRID[o.name], 4); c = blur(g[..., :3], 0, sg[0]); c = blur(c, 1, sg[1]) if sg[1] else c
    if o.name == 'Klenba': c = (c + c[:, ::-1]) / 2
    g[..., :3] = c; A.data.foreach_set('color', g.ravel())
SCALE = 4.0                                       # do glTF jdou jen hodnoty 0-1, web je zase vynásobí
raw = {}
for o in bake: a = o.data.color_attributes['Svetlo']; v = np.zeros(len(a.data) * 4, 'f'); a.data.foreach_get('color', v); raw[o.name] = v.copy(); v = v.reshape(-1, 4); v[:, :3] = np.clip(v[:, :3] / SCALE, 0, 1); v[:, 3] = 1; a.data.foreach_set('color', v.ravel())
bpy.ops.object.select_all(action='DESELECT')
# do webu spojíme díly se stejným materiálem do jednoho objektu
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'koridor.glb'), export_format='GLB', export_yup=True, export_apply=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_cameras=False, export_lights=False, export_materials='EXPORT', export_animations=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'koridor.blend'), compress=True)
print('HOTOVO')
