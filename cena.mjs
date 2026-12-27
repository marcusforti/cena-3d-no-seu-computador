// A cena, escrita uma vez só. O Three.js usa direto; o C++ lê o mesmo dado exportado por exportar.mjs.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const DUR = 8, FPS = 24;
export const CAM = { pos: [0.55, 0.9, 17], look: [0, 0.3, 0], fov: 34.6 };
export const LUA = { dir: [0.4, 0.5, 0.8], cor: [0.42, 0.58, 1.0], forca: 0.9 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const pulo = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

export function criarCena() {
  semente = 7;
  const raiz = new THREE.Group();
  const mat = (cor, rough = 0.7, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: cor, roughness: rough, metalness: extra.metal || 0 });
    if (extra.emite) { m.emissive = new THREE.Color(extra.emite); m.emissiveIntensity = extra.forca ?? 1; }
    return m;
  };
  const M = {
    parede1: mat('#33507e'), faixa: mat('#2b4570'), parede2: mat('#e9d9bd'), rodape: mat('#f7f5f1', .5), casca: mat('#f3ece0', .6),
    madeira: mat('#a8683a', .45), madeiraEsc: mat('#6d3f22', .5), telha: mat('#a81830', .55), telha2: mat('#8c1228', .55),
    grama: mat('#2f6b3c', .9), arbusto: mat('#2a7a45', .85), pedra: mat('#8d93a3', .8), lencol: mat('#f7f5f1', .85), coberta: mat('#c8102e', .8),
    coberta2: mat('#ffdfe8', .8), pele: mat('#e9ab84', .6), cabelo: mat('#3b2418', .8), preto: mat('#1d1c23', .4), la: mat('#25242b', .5),
    olho: mat('#fff1da', .2, { emite: '#ffeccb', forca: .75 }), led: mat('#ff2038', .4, { emite: '#ff1030', forca: 9 }), ouro: mat('#d9a05b', .3, { metal: 1 }),
    alum: mat('#c9ccd2', .3, { metal: .9 }), tela: mat('#0b1420', .2, { emite: '#12304a', forca: .8 }), vermelho: mat('#e41435', .35),
    balao: mat('#ffffff', .35, { emite: '#ffffff', forca: .35 }), ponto: mat('#e41435', .4, { emite: '#e41435', forca: .5 }),
    lampada: mat('#fff0d0', .5, { emite: '#ffc985', forca: 210 }), abajur: mat('#ffd9a0', .6, { emite: '#ff9d4a', forca: 13 }),
    vidro: mat('#1b3566', .15, { emite: '#3a63b8', forca: .55 }), lua: mat('#fff6dd', .9, { emite: '#fff0cc', forca: 1.5 }), estrela: mat('#ffffff', 1, { emite: '#ffffff', forca: 1.6 }),
    fone: mat('#17181d', .3), foneTela: mat('#223', .2, { emite: '#9fd0ff', forca: .1 }), planta: mat('#3f9a57', .6), barro: mat('#c96f42', .7),
    tapete: mat('#e7b84c', .95), zz: mat('#f7f5f1', .5, { emite: '#dfe9ff', forca: .7 }), azul: mat('#3b7dd8', .6), amar: mat('#f2b632', .6),
  };
  const add = (g, m, p = [0, 0, 0], pai = raiz, r = [0, 0, 0], s = [1, 1, 1]) => {
    const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.castShadow = o.receiveShadow = true; pai.add(o); return o;
  };
  const caixa = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const esf = (r, n = 40) => new THREE.SphereGeometry(r, n, n / 2 | 0);
  const cil = (a, b, h, n = 40) => new THREE.CylinderGeometry(a, b, h, n);
  const grupo = (p, pai = raiz) => { const g = new THREE.Group(); g.position.set(...p); pai.add(g); return g; };
  const bal = {};

  // chão, arbustos, céu
  add(new THREE.CircleGeometry(60, 64), M.grama, [0, -2.96, -20], raiz, [-Math.PI / 2, 0, 0]);
  for (const [x, z, s] of [[-3.1, .1, .6], [-2.75, .7, .42], [3.0, .2, .55], [3.3, .9, .4], [-3.6, -1.6, .9], [3.7, -1.8, 1]])
    for (let i = 0; i < 7; i++) add(esf(.5 * s, 24), M.arbusto, [x + (rnd() - .5) * s, -2.9 + rnd() * s * .7, z + (rnd() - .5) * s]);
  for (let i = 0; i < 5; i++) add(cil(.42 - i * .012, .45, .07), M.pedra, [(i % 2 ? .35 : -.2) + .3, -2.95, 1.2 + i * .85], raiz, [0, i, 0], [1.2, 1, .8]);
  add(esf(.62, 48), M.lua, [2.55, 7.3, -14], raiz, [0, 0, 0], [1.5, 1.5, 1.5]);
  for (let i = 0; i < 90; i++) add(esf(.018 + rnd() * .03, 8), M.estrela, [(rnd() - .5) * 15, 1 + rnd() * 9, -16]);

  // casa em corte
  const Z = -.95, D = 1.9;
  add(caixa(4.9, 2.6, .12), M.parede1, [0, 1.35, -1.95]); add(caixa(4.9, 2.7, .12), M.parede2, [0, -1.45, -1.95]);
  for (let i = 0; i < 12; i++) add(caixa(.17, 2.5, .02, .005), M.faixa, [-2.2 + i * .4, 1.35, -1.885]);
  for (const s of [-1, 1]) add(caixa(.16, 5.65, D + .1), M.casca, [2.4 * s, -.1, Z]);
  add(caixa(4.96, .18, D + .16), M.casca, [0, -2.86, Z]);
  add(caixa(3.72, .18, D + .1), M.casca, [-.5, 0, Z]); add(caixa(.3, .18, D + .1), M.casca, [2.2, 0, Z]);
  add(caixa(.72, .18, .62), M.casca, [1.7, 0, -1.6]); add(caixa(.72, .18, .36), M.casca, [1.7, 0, -.13]);
  add(caixa(3.7, .03, D - .1, .01), M.madeira, [-.5, .1, Z - .02]); add(caixa(4.6, .03, D - .1, .01), M.madeira, [0, -2.76, Z - .02]);
  add(new THREE.TorusGeometry(.36, .055, 20, 60), M.vermelho, [1.7, .11, -.8], raiz, [Math.PI / 2, 0, 0], [1, 1.02, 1]);
  add(new THREE.TorusGeometry(.36, .055, 20, 60), M.vermelho, [1.7, -.11, -.8], raiz, [Math.PI / 2, 0, 0], [1, 1.02, 1]);
  add(caixa(4.6, .1, .04), M.rodape, [0, -2.68, -1.87]); add(caixa(3.7, .1, .04), M.rodape, [-.5, .17, -1.87]);
  const ang = .36; // telhado
  for (const s of [-1, 1]) {
    const g = grupo([0, 3.62, Z + .02]); g.rotation.z = -s * ang;
    add(caixa(2.95, .12, D + .3), M.madeiraEsc, [s * 1.42, -.06, 0], g);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) add(caixa(.36, .07, .33, .03), (i * 3 + k) % 4 ? M.telha : M.telha2, [s * (.17 + i * .325), .035 + rnd() * .012, -.98 + k * .325], g, [0, 0, -s * .1]);
  }
  add(caixa(.42, .9, .42), M.pedra, [1.35, 3.6, -1.25]); add(caixa(.52, .12, .52), M.casca, [1.35, 4.05, -1.25]);
  const tri = new THREE.Shape(); tri.moveTo(-2.4, 0); tri.lineTo(2.4, 0); tri.lineTo(0, .9);
  add(new THREE.ExtrudeGeometry(tri, { depth: .1, bevelEnabled: false }), M.casca, [0, 2.62, -1.98]);
  add(caixa(4.9, .12, D + .1), M.casca, [0, 2.62, Z]);

  // quarto
  const cama = grupo([-.95, .1, -.95]);
  add(caixa(2.45, .22, 1.15, .06), M.madeiraEsc, [0, .24, 0], cama); add(caixa(.12, 1.0, 1.25, .06), M.madeiraEsc, [-1.24, .5, 0], cama); add(caixa(.1, .55, 1.2, .05), M.madeiraEsc, [1.22, .3, 0], cama);
  add(caixa(2.3, .26, 1.08, .11), M.lencol, [0, .45, 0], cama); add(caixa(.6, .24, .82, .12), M.lencol, [-.86, .66, .02], cama, [0, 0, .16]);
  const corpo = grupo([.28, .56, .03], cama);
  const cob = new THREE.SphereGeometry(1, 72, 48); { const a = cob.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const q = (v, e) => Math.sign(v) * Math.abs(v) ** e; x = q(x, .62) * .93; z = q(z, .6) * .57; y = Math.max(-.2, q(y, .75) * (.33 + .07 * Math.cos(x * 3.2 + 2.4))) + .018 * Math.sin(x * 9 + z * 6) * (y > 0); a.setXYZ(i, x, y, z); } cob.computeVertexNormals(); }
  add(cob, M.coberta, [0, 0, 0], corpo); add(caixa(.24, .1, 1.1, .05), M.coberta2, [-.66, .24, 0], corpo, [0, 0, .5]);
  const cab = grupo([-.78, .93, .12], cama); cab.rotation.set(.12, .15, .3);
  add(esf(.29), M.pele, [0, 0, 0], cab, [0, 0, 0], [1, 1.02, .95]); add(esf(.3), M.cabelo, [-.045, .07, -.06], cab); 
  for (let i = 0; i < 6; i++) add(esf(.1, 20), M.cabelo, [-.2 + i * .075, .27 - Math.abs(i - 2.5) * .035, .08], cab);
  add(esf(.215), M.cabelo, [.02, -.15, .075], cab, [0, 0, 0], [1.05, .82, 1]); add(esf(.055, 20), M.pele, [.02, -.02, .29], cab); add(esf(.07, 20), M.pele, [-.29, -.02, .02], cab);
  for (const x of [-.09, .13]) add(new THREE.TorusGeometry(.05, .012, 10, 24, Math.PI), M.cabelo, [x, .045, .262], cab, [0, x * 1.2, Math.PI]);
  bal.boca = add(esf(.045, 20), M.madeiraEsc, [.03, -.115, .277], cab, [0, 0, 0], [1, .8, .5]);
  bal.corpo = corpo; bal.cab = cab;
  const zshape = () => mergeGeometries([caixa(.22, .05, .05, .02).translate(0, .1, 0), caixa(.22, .05, .05, .02).translate(0, -.1, 0), caixa(.27, .05, .05, .02).rotateZ(.8)]);
  const zg = zshape(); bal.zz = [0, 1, 2].map(() => add(zg, M.zz));
  // janela, quadro, criado-mudo, abajur, celular
  add(caixa(.95, 1.0, .06), M.rodape, [.35, 1.6, -1.86]); add(caixa(.82, .87, .05, .01), M.vidro, [.35, 1.6, -1.84]); add(caixa(.05, .9, .08, .01), M.rodape, [.35, 1.6, -1.83]); add(caixa(.85, .05, .08, .01), M.rodape, [.35, 1.6, -1.83]); add(caixa(1.1, .07, .2), M.rodape, [.35, 1.07, -1.8]);
  add(caixa(.6, .46, .05), M.ouro, [-1.35, 1.95, -1.86]); add(caixa(.5, .36, .05, .01), M.coberta2, [-1.35, 1.95, -1.845]); add(esf(.1, 24), M.vermelho, [-1.4, 1.93, -1.82], raiz, [0, 0, 0], [1, 1, .15]);
  const cr = grupo([.78, .1, -1.1]); add(caixa(.56, .55, .56, .05), M.madeira, [0, .32, 0], cr); add(caixa(.46, .2, .03, .02), M.madeiraEsc, [0, .38, .28], cr); add(esf(.028, 16), M.ouro, [0, .38, .31], cr);
  add(cil(.09, .12, .05), M.ouro, [-.13, .62, -.12], cr); add(cil(.018, .018, .24, 16), M.ouro, [-.13, .74, -.12], cr); add(cil(.1, .17, .22), M.abajur, [-.13, .95, -.12], cr);
  bal.fone = grupo([.12, .64, .1], cr); bal.fone.rotation.set(-.95, 0, 0); add(caixa(.17, .33, .025, .012), M.fone, [0, .1, 0], bal.fone); add(caixa(.145, .3, .01, .004), M.foneTela, [0, .1, .012], bal.fone);
  add(cil(.5, .5, .02, 48), M.tapete, [.55, .125, -.45], raiz, [0, 0, 0], [1.1, 1, .7]);
  for (const x of [.35, .56]) add(esf(.1, 24), M.vermelho, [x, .17, -.35], raiz, [0, .2, 0], [.75, .5, 1.5]);

  // escritório
  const mesa = grupo([-1.38, -2.76, -1.0]); add(caixa(1.62, .08, .95, .03), M.madeira, [0, .82, 0], mesa); for (const x of [-.7, .7]) for (const z of [-.38, .38]) add(cil(.03, .022, .8, 16), M.madeiraEsc, [x, .4, z], mesa);
  add(caixa(.42, .14, .42, .06), M.alum, [.5, .93, .12], mesa); add(caixa(.02, .02, .01, .004), M.balao, [.62, .93, .333], mesa);
  const mon = grupo([-.18, 1.52, -.12], mesa); mon.rotation.y = .28; add(caixa(1.16, .76, .06, .03), M.fone, [0, 0, 0], mon); add(caixa(1.08, .68, .02, .008), M.tela, [0, 0, .028], mon); add(caixa(.1, .3, .04), M.alum, [0, -.48, -.04], mon); add(caixa(.4, .025, .24, .01), M.alum, [0, -.64, 0], mon);
  bal.linhas = [0, 1, 2].map(i => { const g = grupo([0, .2 - i * .2, .05], mon); add(caixa(.68, .13, .03, .06), M.balao, [-.1, 0, 0], g); add(caixa(.4, .026, .012, .006), M.pedra, [-.16, 0, .017], g); const c = grupo([.38, 0, .01], g); add(esf(.075, 24), M.ponto, [0, 0, 0], c, [0, 0, 0], [1, 1, .3]); add(caixa(.022, .05, .02, .006), M.balao, [-.022, -.008, .025], c, [0, 0, .75]); add(caixa(.022, .085, .02, .006), M.balao, [.014, .006, .025], c, [0, 0, -.65]); return g; });
  add(cil(.07, .06, .15), M.vermelho, [-.68, .93, .28], mesa); add(new THREE.TorusGeometry(.042, .013, 10, 24), M.vermelho, [-.6, .93, .28], mesa);
  add(caixa(.62, .02, .2, .01), M.alum, [-.12, .87, .3], mesa);
  add(caixa(1.25, .06, .32, .02), M.madeiraEsc, [1.35, -.98, -1.72]); let bx = .86; for (const [m, h] of [[M.vermelho, .34], [M.azul, .3], [M.lencol, .36], [M.amar, .28], [M.parede1, .33]]) { add(caixa(.085, h, .22, .012), m, [bx, -.95 + h / 2, -1.72]); bx += .092; }
  add(cil(.1, .075, .16), M.barro, [1.75, -.87, -1.72]); for (let i = 0; i < 9; i++) add(esf(.1, 20), M.planta, [1.75 + Math.cos(i * 2.4) * .09, -.68 + (i % 3) * .06, -1.72 + Math.sin(i * 2.4) * .08], raiz, [i, i * 2.4, .6], [.35, 1.2, .5]);
  const rel = grupo([-.12, -.62, -1.86]); add(cil(.24, .24, .05, 48), M.vermelho, [0, 0, 0], rel, [Math.PI / 2, 0, 0]); add(cil(.2, .2, .06, 48), M.lencol, [0, 0, 0], rel, [Math.PI / 2, 0, 0]); add(caixa(.02, .15, .01, .004), M.preto, [0, .065, .037], rel); add(caixa(.1, .02, .01, .004), M.preto, [.045, 0, .037], rel);
  add(cil(.012, .012, .36, 10), M.fone, [.35, -.27, -.75]); add(new THREE.CylinderGeometry(.06, .27, .2, 48, 1, true), Object.assign(M.vermelho.clone(), { side: THREE.DoubleSide }), [.35, -.5, -.75]); add(esf(.085, 24), M.lampada, [.35, -.58, -.75]);
  add(cil(.8, .8, .02, 64), M.coberta2, [.62, -2.73, -.72], raiz, [0, 0, 0], [1.15, 1, .75]);
  add(cil(.17, .12, .32), M.barro, [2.02, -2.58, -1.4]); for (let i = 0; i < 11; i++) add(esf(.2, 20), M.planta, [2.02 + Math.cos(i * 2.4) * .14, -2.2 + (i % 4) * .1, -1.4 + Math.sin(i * 2.4) * .12], raiz, [Math.sin(i) * .6, i * 2.4, .5 * Math.cos(i * 2.4)], [.3, 1.25, .5]);

  // Sheep, na forma da 02 Premium LED
  const sh = bal.sheep = grupo([.62, -1.75, -.6]), k = grupo([0, 0, 0], sh); k.scale.setScalar(.86); bal.sheepk = k;
  add(esf(1, 72), M.preto, [0, 0, 0], k, [0, 0, 0], [.92, .56, .58]);
  bal.olhos = [-.31, .31].map(x => add(new THREE.CapsuleGeometry(.082, .2, 12, 28), M.olho, [x, .02, .53], k, [-.05, x * .35, 0], [1, 1, .45]));
  for (const s of [-1, 1]) {
    const h = grupo([s * .94, -.06, .1], k); add(esf(1, 48), M.preto, [0, 0, 0], h, [0, 0, 0], [.32, .37, .33]);
    const ponto = (x, y, o) => V(x, y, .33 * Math.sqrt(Math.max(.12, 1 - (x / .32) ** 2 - (y / .37) ** 2)) + o);
    const esp = (r0, r1, a0, a1, o) => { const p = []; for (let i = 0; i <= 70; i++) { const u = i / 70, a = a0 + (a1 - a0) * u, r = r0 + (r1 - r0) * u ** .85; p.push(ponto(-s * r * Math.cos(a) , r * Math.sin(a) - .01, o)); } return p; };
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(esp(.02, .2, 4.6, -3.0, .012).concat([ponto(s * .165, .1, .012), ponto(s * .08, .2, .012), ponto(-s * .04, .28, .012)])), 160, .0165, 10), M.led, [0, 0, 0], h);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.12, -.215], [-.02, -.25], [.1, -.22], [.19, -.12], [.215, 0], [.19, .12], [.1, .23], [-.02, .31]].map(([x, y]) => ponto(s * x, y, .004))), 80, .008, 8), M.ouro, [0, 0, 0], h);
  }
  const lob = [[0, .62, .06, .42, .4, .5], [-.55, .47, .02, .42, .34, .48], [.55, .47, .02, .42, .34, .48], [-.28, .55, -.15, .45, .36, .45], [.28, .55, -.15, .45, .36, .45]], cachos = [];
  const base = new THREE.TorusGeometry(.034, .021, 8, 14);
  lob.forEach(([x, y, z, a, b, c], li) => { const n = 430; for (let i = 0; i < n; i++) { const yy = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - yy * yy), f = i * 2.39996, d = V(r * Math.cos(f), yy, r * Math.sin(f)); const p = V(x + d.x * a, y + d.y * b, z + d.z * c); if (lob.some((l, j) => j != li && ((p.x - l[0]) / l[3]) ** 2 + ((p.y - l[1]) / l[4]) ** 2 + ((p.z - l[2]) / l[5]) ** 2 < .86)) continue; if ((p.x / .92) ** 2 + (p.y / .56) ** 2 + (p.z / .58) ** 2 < .9) continue; const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(d.x / a, d.y / b, d.z / c).normalize()); q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - .5) * 1.7, (rnd() - .5) * 1.7, rnd() * 6))); const e = .85 + rnd() * .45; m.compose(p, q, V(e, e, e)); cachos.push(base.clone().applyMatrix4(m)); } add(esf(1, 32), M.la, [x, y, z], k, [0, 0, 0], [a * .97, b * .97, c * .97]); });
  add(mergeGeometries(cachos), M.la, [0, 0, 0], k);

  // balões de mensagem
  const rabo = new THREE.ConeGeometry(.07, .16, 20);
  bal.msg = [0, 1, 2].map(() => { const g = grupo([0, 0, 0]); add(caixa(.44, .3, .14, .07), M.balao, [0, 0, 0], g); add(rabo, M.balao, [-.12, -.17, 0], g, [0, 0, Math.PI - .5]); for (const x of [-.11, 0, .11]) add(esf(.034, 16), M.ponto, [x, 0, .07], g); return g; });
  raiz.userData = { bal, M }; return raiz;
}

// Tempos: cada mensagem sai do celular, cai pelo buraco, leva a cabeçada e entra no monitor.
const SAIDA = [.9, 2.7, 4.1], CAI = .62, BATE = 1.12, CHEGA = 1.72;
export function animar(raiz, t) {
  const { bal, M } = raiz.userData, W = 2 * Math.PI / DUR;
  const resp = Math.sin(W * 2 * t);
  bal.corpo.scale.set(1, 1 + .07 * resp, 1); bal.cab.position.y = .93 + .012 * resp; bal.boca.scale.set(1, .7 + .45 * (resp * .5 + .5), .5);
  bal.zz.forEach((z, i) => { const u = ((t / DUR * 3 + i / 3) % 1); z.position.set(-1.35 + u * .45 + .07 * Math.sin(u * 9), 1.42 + u * .95, -.55); z.rotation.set(0, 0, .25 * Math.sin(u * 7)); z.scale.setScalar(Math.max(.001, (.55 + u * .75) * suave(0, .12, u) * (1 - suave(.8, 1, u)))); });
  let brilho = .1, treme = 0, bate = 0, giro = 0, olha = 0;
  const A = V(1.0, .95, -.85), B = V(1.7, .1, -.8), C = V(1.02, -.78, -.5), E = V(-1.4, -1.2, -.95);
  SAIDA.forEach((s, i) => {
    const d = t - s, g = bal.msg[i]; let v = 0; 
    const n = suave(-.45, -.3, d) * (1 - suave(.3, .7, d)); brilho += 2.6 * n; treme += n * Math.sin(t * 95) * .07;
    if (d > -.08 && d < CHEGA) {
      const arco = (p, q, u, h) => g.position.copy(p).lerp(q, u).add(V(0, h * 4 * u * (1 - u), 0));
      v = pulo(d + .08 > .3 ? 1 : (d + .08) / .3);
      if (d < CAI) { const u = clamp(d / CAI); arco(A, B, u, .55); g.rotation.set(0, 0, -.7 * u); }
      else if (d < BATE) { const u = (d - CAI) / (BATE - CAI); g.position.set(B.x + (C.x - B.x) * u * u, B.y + (C.y - B.y) * (u * .5 + u * u * .5), B.z + (C.z - B.z) * u); g.rotation.set(0, 0, -.7 - .5 * u); }
      else { const u = (d - BATE) / (CHEGA - BATE); arco(C, E, u, .3); g.position.z += .4 * 4 * u * (1 - u); g.rotation.set(0, .28 * u, -1.2 + 7.48 * u); v *= 1 - .55 * suave(.6, 1, u); }
    }
    g.visible = v > .01; g.scale.setScalar(Math.max(v, .001));
    const w = d - BATE; bate += -Math.exp(-(((w + .13) / .09) ** 2)) * .12 + (w > -.04 ? Math.exp(-w * 5) * Math.sin(w * 17 + .6) * .2 : 0);
    giro += suave(-.6, -.2, w) * (1 - suave(0, .22, w)) * .32 - suave(.05, .25, w) * (1 - suave(.6, .95, w)) * .42;
    olha += suave(-.6, -.25, w) * (1 - suave(.02, .15, w));
    const L = d - CHEGA; bal.linhas[i].scale.setScalar(Math.max(.001, pulo(L / .35) * (1 - suave(7.5, 7.8, t))));
  });
  M.foneTela.emissiveIntensity = brilho; bal.fone.rotation.z = treme;
  const s = bal.sheep; s.position.y = -1.75 + .05 * Math.sin(W * 3 * t) + bate * .7; s.rotation.set(-.2 * olha + .04, giro - .06, -giro * .35 + .025 * Math.sin(W * 2 * t));
  bal.sheepk.scale.set(.86 * (1 - bate * .35), .86 * (1 + bate * .7), .86);
  let pisca = 1; for (const p of [.45, 3.45, 5.95]) pisca = Math.min(pisca, clamp(Math.abs(t - p) / .09, .08, 1));
  const feliz = suave(6.5, 6.62, t) * (1 - suave(7.05, 7.17, t));
  bal.olhos[0].scale.y = pisca; bal.olhos[1].scale.y = Math.min(pisca, 1 - .92 * feliz);
  M.led.emissiveIntensity = 9 + 3 * Math.sin(W * 4 * t);
}
