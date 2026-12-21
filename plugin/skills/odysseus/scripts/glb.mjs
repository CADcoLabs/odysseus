#!/usr/bin/env node
// A 3D prop from a local model (image-to-3D, text-to-3D) checked before it goes in a set: read straight from the GLB, no library.
// guides/tools/blender.md, "Local image-to-3D props".
//   node scripts/glb.mjs info prop.glb [--height 0.9]     meshes, triangles, size, open edges (holes) and the scale to real size
//   node scripts/glb.mjs blender prop.glb --height 0.9    a Blender Python script that imports it at real size, standing on the floor
// --height is the prop's real height in metres, from its prop card. glTF is Y-up, 1 unit = 1 metre.
import './oops.js'; // plain-English errors
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const opts = list => { const o = { _: [] }; for (let i = 0; i < list.length; i++) { const k = list[i]; if (!k.startsWith('--')) { o._.push(k); continue } const v = list[++i]; if (v === undefined) throw Error(`${k} needs a value after it`); o[k.slice(2)] = v } return o };
const SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export function readGlb(file) {
  const b = fs.readFileSync(file);
  if (b.length < 20 || b.toString('latin1', 0, 4) !== 'glTF') throw Error(`${path.basename(file)} is not a GLB (binary glTF) file`);
  if (b.readUInt32LE(4) !== 2) throw Error(`${path.basename(file)} is glTF version ${b.readUInt32LE(4)}; only version 2 is read`);
  let at = 12, json = null, bin = null;
  while (at + 8 <= b.length) { const len = b.readUInt32LE(at), type = b.toString('latin1', at + 4, at + 8); const body = b.subarray(at + 8, at + 8 + len); if (type === 'JSON') json = JSON.parse(body.toString('utf8').replace(/[\0\s]+$/, '')); else if (type === 'BIN\0') bin = body; at += 8 + len }
  if (!json) throw Error(`${path.basename(file)} has no JSON chunk`);
  const read = (acc) => { // an accessor's numbers (indices only need this)
    const a = json.accessors[acc], v = json.bufferViews[a.bufferView], n = a.count * COMP[a.type], sz = SIZE[a.componentType], off = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || sz * COMP[a.type];
    const out = new Array(n); for (let i = 0; i < a.count; i++) for (let c = 0; c < COMP[a.type]; c++) { const p = off + i * stride + c * sz; out[i * COMP[a.type] + c] = a.componentType === 5126 ? bin.readFloatLE(p) : sz === 1 ? bin.readUInt8(p) : sz === 2 ? bin.readUInt16LE(p) : bin.readUInt32LE(p) }
    return out;
  };
  if ((json.extensionsRequired || []).length) throw Error(`${path.basename(file)} needs ${json.extensionsRequired.join(', ')} (compressed): open it in Blender and export it again as a plain GLB`);
  if (!bin && (json.buffers || []).length) throw Error(`${path.basename(file)} keeps its data in a separate file (${json.buffers[0].uri || 'a .bin'}): export it as one .glb`);
  // world matrices from the node tree (glTF: column-major, T * R * S), so a scaled or moved node gives its real size
  const mul = (A, B) => { const C = new Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) C[c * 4 + r] += A[k * 4 + r] * B[c * 4 + k]; return C };
  const local = n => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
    return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1] };
  const nodes = json.nodes || [], uses = [], seen = new Set(), visit = (i, M) => { if (seen.has(i)) return; seen.add(i); const n = nodes[i], W = mul(M, local(n)); if (n.mesh !== undefined) uses.push([n.mesh, W]); for (const c of n.children || []) visit(c, W) };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], roots = (json.scenes?.[json.scene ?? 0]?.nodes) || nodes.map((_, i) => i).filter(i => !nodes.some(n => (n.children || []).includes(i)));
  roots.forEach(i => visit(i, I)); if (!uses.length) (json.meshes || []).forEach((_, i) => uses.push([i, I]));
  const meshes = json.meshes || [], mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; let tris = 0, open = 0;
  for (const [mi, W] of uses) for (const p of meshes[mi]?.primitives || []) {
    if ((p.mode ?? 4) !== 4) continue; const pa = json.accessors[p.attributes.POSITION];
    if (pa.bufferView === undefined) throw Error(`${path.basename(file)} stores its shapes compressed: export it again as a plain GLB`);
    const pos = read(p.attributes.POSITION), at = k => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
    for (let k = 0; k < pa.count; k++) { const [x, y, z] = at(k); for (let d = 0; d < 3; d++) { const v = W[d] * x + W[4 + d] * y + W[8 + d] * z + W[12 + d]; mn[d] = Math.min(mn[d], v); mx[d] = Math.max(mx[d], v) } }
    // edges keyed by where the corners are, not their numbers: a mesh split at its texture seams is still closed
    const key = k => at(k).map(v => Math.round(v * 1e5)).join(','), idx = p.indices !== undefined ? read(p.indices) : Array.from({ length: pa.count }, (_, i) => i), edges = new Map();
    for (let i = 0; i + 2 < idx.length; i += 3) { tris++; const c = [key(idx[i]), key(idx[i + 1]), key(idx[i + 2])]; for (const [x, y] of [[c[0], c[1]], [c[1], c[2]], [c[2], c[0]]]) { const e = x < y ? x + '|' + y : y + '|' + x; edges.set(e, (edges.get(e) || 0) + 1) } }
    for (const n of edges.values()) if (n !== 2) open++;
  }
  return { meshes: meshes.length, tris, min: mn, max: mx, size: mx.map((v, k) => v - mn[k]), open, materials: (json.materials || []).length, textures: (json.images || []).length };
}

function info(o) {
  const f = o._[1]; if (!f || !fs.existsSync(f)) throw Error('node scripts/glb.mjs info prop.glb [--height 0.9]');
  const g = readGlb(f), [w, h, d] = g.size;
  const lines = [`${path.basename(f)}: ${g.meshes} mesh${g.meshes === 1 ? '' : 'es'}, ${g.tris} triangle${g.tris === 1 ? '' : 's'}, ${g.materials} material(s), ${g.textures} texture(s)`,
    `size: ${w.toFixed(2)} x ${h.toFixed(2)} x ${d.toFixed(2)} (width x height x depth, in model units)`,
    g.open ? `${g.open} open edges: holes or loose faces. Close them (Blender: Select Non-Manifold, then fill) before it casts shadows or prints` : 'closed: no open edges'];
  if (o.height) { const s = Number(o.height) / (h || 1); lines.push(`scale ${s.toPrecision(3)} makes it ${o.height} m tall (its prop card)`) }
  if (g.tris > 100000) lines.push(`${g.tris} triangles is heavy for a prop: decimate it (guides/game.md, "Budgets")`);
  console.log(lines.join('\n'));
}
function blender(o) {
  const f = o._[1]; if (!f || !fs.existsSync(f) || !o.height) throw Error('node scripts/glb.mjs blender prop.glb --height <real height in metres>');
  const g = readGlb(f), s = Number(o.height) / (g.size[1] || 1), file = path.resolve(f).replace(/\\/g, '/');
  console.log(`import bpy\nbefore = set(bpy.data.objects)\nbpy.ops.import_scene.gltf(filepath=${JSON.stringify(file)})\nnew = [ob for ob in bpy.data.objects if ob not in before]\nfor ob in new:\n    if ob.parent is None:\n        ob.scale = (ob.scale[0] * ${s}, ob.scale[1] * ${s}, ob.scale[2] * ${s})\nbpy.context.view_layer.update()\nlow = min((ob.matrix_world @ v.co).z for ob in new if ob.type == 'MESH' for v in ob.data.vertices)\nfor ob in new:\n    if ob.parent is None:\n        ob.location.z -= low\nprint('imported ${path.basename(f)} at ${o.height} m tall, standing on the floor')`);
}

if (process.argv[1] && ((a, b) => { try { return fs.realpathSync(path.resolve(a)) === fs.realpathSync(b) } catch { return path.resolve(a) === b } })(process.argv[1], fileURLToPath(import.meta.url))) {
  try {
    const o = opts(process.argv.slice(2)), c = o._[0];
    if (c === 'info') info(o); else if (c === 'blender') blender(o);
    else throw Error('Use info or blender (node scripts/glb.mjs info prop.glb)');
  } catch (e) { if (e?.code) throw e; throw Error(String(e?.message || e).trim().split(/\r?\n/).map(s => s.replace(/\.$/, '')).join('; ')) }
}
