# cardclip.py: finds cutout cards that pass through solid set pieces, before anything is rendered.
# A painted card standing inside a box, a step or a pillar shows the box cutting through the painting, and as the card sways
# (lean, breath) the cut edge moves every frame: the picture flickers between "half a stool" and "a whole stool" (Ramayana
# Part 1, 2026-12-10: the kings' cards stood inside their seat boxes; every frame check passed, the maker saw it at once).
# Only the painted part counts: points of the card where its image is see-through are skipped, and so is a strip at the card's
# feet (standing on the floor is not passing through it).
#
# Use inside a scene script, after the scene is built and with the function that poses it at a time:
#     import sys; sys.path.append('<odysseus>/scripts/blender'); import cardclip
#     bad = cardclip.check(cards, times, setup)        # cards: the card objects; setup(t) poses the scene at second t
#     cardclip.report(bad)                             # prints CARD CLIP lines and CARDCLIP PASS / FAIL, returns True on pass
# A solid is any other visible, closed mesh with real volume. Run it over the whole film (every 0.25 s is enough to catch a sway).
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

_alpha = {}

def _image_alpha(o):
    """the first image texture on the card's material, as (width, height, pixels) for alpha lookups; None if it has none"""
    for slot in o.material_slots:
        m = slot.material
        if not (m and m.use_nodes): continue
        for n in m.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image and n.image.size[0]:
                im = n.image
                if im.name not in _alpha: _alpha[im.name] = (im.size[0], im.size[1], im.pixels[:])
                return _alpha[im.name]
    return None

def _painted_points(o, dg, feet=.04):
    """world points on the card where the painting is opaque, leaving out the bottom strip (the feet on the floor)"""
    ev = o.evaluated_get(dg); me = ev.to_mesh(); mw = o.matrix_world
    img = _image_alpha(o); uv = me.uv_layers.active.data if me.uv_layers.active else None
    zs = [(mw @ v.co).z for v in me.vertices]; zmin, zmax = min(zs), max(zs); cut = zmin + feet * max(1e-6, zmax - zmin)
    pts = []
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index; p = mw @ me.vertices[vi].co
            if p.z <= cut: continue
            if img and uv:
                w, h, px = img; u, v = uv[li].uv; x = min(w - 1, max(0, int(u * w))); y = min(h - 1, max(0, int(v * h)))
                if px[(y * w + x) * 4 + 3] < .5: continue
            pts.append(p)
        c = mw @ poly.center   # the middle of each face too, so a coarse card still gets tested inside
        if c.z > cut:
            if img and uv:
                w, h, px = img; us = [uv[li].uv for li in poly.loop_indices]; u = sum(q[0] for q in us) / len(us); v = sum(q[1] for q in us) / len(us)
                if px[(min(h - 1, max(0, int(v * h))) * w + min(w - 1, max(0, int(u * w)))) * 4 + 3] < .5: continue
            pts.append(c)
    ev.to_mesh_clear(); return pts

def _bbox(o):
    cs = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return Vector((min(c.x for c in cs), min(c.y for c in cs), min(c.z for c in cs))), Vector((max(c.x for c in cs), max(c.y for c in cs), max(c.z for c in cs)))

def _solid(o, cards):
    if o.type != 'MESH' or o in cards or o.hide_render or not o.visible_get(): return False
    lo, hi = _bbox(o); d = hi - lo
    return min(d.x, d.y, d.z) > .01          # flat planes (floors drawn as planes, other cards, decals) are not solids

def check(cards, times, setup, inside=.02):
    """cards: card objects; times: seconds to test; setup(t): poses the scene. Returns {(card, solid): [times]} where painted
    points of the card sit more than `inside` metres inside the solid."""
    cards = set(cards); bad = {}
    for t in times:
        setup(t); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        live = [c for c in cards if not c.hide_render]
        if not live: continue
        solids = [o for o in bpy.context.scene.objects if _solid(o, cards)]
        trees = {}
        for c in live:
            clo, chi = _bbox(c); pts = None
            for s in solids:
                slo, shi = _bbox(s)
                if chi.x < slo.x or clo.x > shi.x or chi.y < slo.y or clo.y > shi.y or chi.z < slo.z or clo.z > shi.z: continue
                if pts is None: pts = _painted_points(c, dg)
                if not pts: break
                if s not in trees: trees[s] = (BVHTree.FromObject(s, dg), s.matrix_world.inverted(), s.matrix_world.to_3x3().inverted().transposed())
                tree, inv, nrm = trees[s]
                n_in = 0
                for p in pts:
                    # inside the solid's bounds by more than `inside` on every axis, and behind its nearest face (open or
                    # flipped meshes fool the face test alone)
                    if not all(slo[k] + inside < p[k] < shi[k] - inside for k in range(3)): continue
                    lp = inv @ p; loc, nor, _, dist = tree.find_nearest(lp)
                    if loc is not None and (lp - loc).dot(nor) < 0 and (s.matrix_world @ loc - p).length > inside: n_in += 1
                if n_in: bad.setdefault((c.name, s.name), []).append((t, n_in, len(pts)))
    return bad

def report(bad, looked=None):
    """looked: {card name prefix: why}, for a clip looked at frame by frame in close-up and found steady (a seated figure's hem
    on a floor slab that never moves against it). It prints as LOOKED with the reason and does not fail; a reason is required."""
    looked = {k: v for k, v in (looked or {}).items() if str(v).strip()}; fail = False
    for (c, s), hits in sorted(bad.items(), key=lambda kv: kv[1][0][0]):
        ts = [h[0] for h in hits]; worst = max(hits, key=lambda h: h[1])
        why = next((v for k, v in looked.items() if c.startswith(k)), None)
        tag = 'LOOKED    ' if why else 'CARD CLIP '; fail = fail or not why
        print(f'{tag} {c} passes through {s}: {ts[0]:.2f}-{ts[-1]:.2f} s ({len(ts)} samples, up to {worst[1]} of {worst[2]} painted points inside)' + (f'  looked at: {why}' if why else ''))
    print('CARDCLIP', 'FAIL' if fail else 'PASS')
    return not fail
