import * as THREE from 'three'; import fs from 'fs'; import { criarCena, animar, DUR, FPS, CAM, LUA } from './cena.mjs';
const c = criarCena(), objs = [], geos = new Map(), mats = new Map(); c.traverse(o => o.isMesh && objs.push(o));
const out = []; const i32 = (...a) => out.push(Buffer.from(new Int32Array(a).buffer)), f32 = a => out.push(Buffer.from(new Float32Array(a).buffer));
objs.forEach(o => { if (!geos.has(o.geometry)) geos.set(o.geometry, geos.size); if (!mats.has(o.material)) mats.set(o.material, mats.size); });
const N = DUR * FPS; i32(geos.size, mats.size, objs.length, N); f32([...CAM.pos, ...CAM.look, CAM.fov, ...LUA.dir, ...LUA.cor, LUA.forca]);
let tri = 0; for (const g of geos.keys()) { const p = g.attributes.position, n = g.attributes.normal, ix = g.index ? g.index.array : [...Array(p.count).keys()]; i32(p.count, ix.length / 3); f32(p.array); f32(n.array); out.push(Buffer.from(new Int32Array(ix).buffer)); }
for (const m of mats.keys()) f32([m.color.r, m.color.g, m.color.b, m.roughness, m.metalness, m.emissive.r, m.emissive.g, m.emissive.b]);
objs.forEach(o => { i32(geos.get(o.geometry), mats.get(o.material)); tri += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; });
for (let f = 0; f < N; f++) { animar(c, f / FPS); c.updateMatrixWorld(true); f32([...mats.keys()].map(m => m.emissiveIntensity)); for (const o of objs) { let v = true; for (let q = o; q; q = q.parent) v &&= q.visible; f32([v ? 1 : 0, ...o.matrixWorld.elements]); } }
fs.writeFileSync('cena.bin', Buffer.concat(out)); console.log({ objetos: objs.length, triangulos: tri, quadros: N });
