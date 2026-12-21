# Reads a baked rigid-body shot frame by frame and prints what a viewer would catch. Run by bakecheck.mjs, never writes the .blend.
import bpy, sys, json, math
import numpy as np
o = json.loads(sys.argv[sys.argv.index('--') + 1])


def check(o):
    s = bpy.context.scene; w = s.rigidbody_world
    F = []; add = lambda code, say, **k: F.append(dict(code=code, say=say, **k))
    r = dict(file=bpy.data.filepath, frames=[s.frame_start, s.frame_end], floor=o['floor'], faults=F)
    bodies = [b for b in (w.collection.all_objects if w and w.collection else []) if b.type == 'MESH' and b.rigid_body and b.rigid_body.type == 'ACTIVE' and not b.rigid_body.kinematic]
    r['pieces'] = len(bodies)
    if not bodies: add('NO-BODIES', 'no falling pieces found: this shot has no active rigid bodies to check')
    elif not w.point_cache.is_baked: add('NOT-BAKED', 'the simulation is not baked, so a render can differ from the preview: bake it and save')
    else:
        V = []
        for b in bodies:
            a = np.empty(len(b.data.vertices) * 3); b.data.vertices.foreach_get('co', a); V.append(a.reshape(-1, 3))
        fps = s.render.fps / s.render.fps_base; first = prev = None; sunk = {}; fast = {}; early = {}; bad = set(); step = 0.0
        for f in range(s.frame_start, s.frame_end + 1):
            s.frame_set(f); M = np.array([np.array(b.matrix_world) for b in bodies]); P = M[:, :3, 3]
            ok = np.isfinite(M).all(axis=(1, 2)); bad |= {bodies[i].name for i in np.where(~ok)[0]}
            if first is None: first = P.copy()
            for i in np.where(ok)[0]:
                z = float((V[i] @ M[i, 2, :3]).min() + M[i, 2, 3]); n = bodies[i].name
                if z < o['floor'] - o['sink'] and z < sunk.get(n, (0, 1e9))[1]: sunk[n] = (f, z)
            if prev is not None:
                d = np.linalg.norm(P - prev, axis=1); step = float(np.nanmax(d))
                for i in np.where(d * fps > o['speed'])[0]:
                    if d[i] * fps > fast.get(bodies[i].name, (0, 0))[1]: fast[bodies[i].name] = (f, float(d[i] * fps))
            if o.get('hit') and f < o['hit']:
                for i in np.where(np.linalg.norm(P - first, axis=1) > o['move'])[0]: early.setdefault(bodies[i].name, f)
            prev = P.copy()
        moved = int((np.linalg.norm(prev - first, axis=1) > o['move']).sum()); r.update(moved=moved, last_step_m=round(step, 4))
        if bad: add('BROKEN', f'{len(bad)} piece(s) have no real position (the solver blew up): {sorted(bad)[:3]}')
        if not moved: add('NOTHING-MOVES', 'the bake is there but no piece moves')
        if sunk:
            n, (f, z) = min(sunk.items(), key=lambda x: x[1][1]); add('SUNK', f'{len(sunk)} piece(s) go through the floor; worst {n}, {o["floor"] - z:.2f} m under it at frame {f}', count=len(sunk), worst=n, frame=f, depth=round(o['floor'] - z, 3))
        if fast:
            n, (f, v) = max(fast.items(), key=lambda x: x[1][1]); add('TOO-FAST', f'{len(fast)} piece(s) shoot off faster than {o["speed"]} m/s; worst {n}, {v:.0f} m/s at frame {f}', count=len(fast), worst=n, frame=f)
        if early:
            n, f = min(early.items(), key=lambda x: x[1]); add('EARLY', f'{len(early)} piece(s) move before the hit at frame {o["hit"]}; first {n} at frame {f}', count=len(early), first=n, frame=f)
        if step * fps > .5:
            r['note'] = f'still moving at the last frame ({step * fps:.1f} m/s)'
            if o.get('rest'): add('NOT-SETTLED', r['note'] + ': run it longer or cut before it matters')
    return r


def selftest():  # five boxes fall on a slab; the same scene is asked questions that must each fail in their own way
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.frame_end = 48
    def box(n, z, d, kind, x=0):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0, z)); b = bpy.context.object; b.name = n; b.scale = d
        bpy.ops.object.transform_apply(location=False, scale=True); bpy.ops.rigidbody.object_add(type=kind); b.rigid_body.collision_shape = 'BOX'
    base = dict(floor=0, hit=0, sink=.05, speed=60, move=.05, rest=False)
    def codes(**k): return ','.join(f['code'] for f in check({**base, **k})['faults']) or 'clean'
    box('Floor', -.5, (20, 20, 1), 'PASSIVE'); got = [['NO-BODIES', codes()]]
    for i in range(5): box(f'Box{i}', 2 + i * .3, (.5, .5, .5), 'ACTIVE', i * 1.2 - 2.4)
    s.rigidbody_world.point_cache.frame_end = 48; got.append(['NOT-BAKED', codes()])
    bpy.ops.ptcache.bake_all(bake=True)
    got += [['clean', codes(rest=True)], ['SUNK', codes(floor=.4)], ['EARLY', codes(hit=20)], ['TOO-FAST', codes(speed=1)], ['NOTHING-MOVES', codes(move=99)]]
    s.frame_end = 12; got.append(['NOT-SETTLED', codes(rest=True)])
    return got


print('BAKECHECK', json.dumps(selftest() if o.get('test') else check(o)))
