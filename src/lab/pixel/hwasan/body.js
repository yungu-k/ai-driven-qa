// 살·옷 — 화산 검수(흰 도포·넓은 소매·긴 머리·매화 수술 검)와 마교도(검은 두건·귀면·붉은 눈).
import { Strands, Skirt, view, drawWeapon } from "../cheok/body.js";
import { v3, clamp } from "../cheok/rig.js";
import { N } from "./palette.js";

const { add, sub, len, nrm, cross, mix } = v3, vw = view, TAU = Math.PI * 2, NC = 14, mt = (m, d = 0) => m * 100 + 10 + d;
export const BLADE = 0.7;
export const swordPts = (J, S) => ({ g: add(J.har, J.blade, 0.05 * S), t: add(J.har, J.blade, (0.05 + BLADE) * S), e: add(J.har, J.blade, -0.12 * S) });
const off = (p, X) => [p[0] - X, p[1], p[2]];

/** 도포 자락: 척준경의 갑옷 치마와 같은 물리, 그리는 법만 천으로 */
class Robe extends Skirt {
  cloth(f, J, X, mat, trim, o = {}) {
    if (!this.q) return; const S = this.S, W = this.waist(J, 0), l = this.o.len * S, hem = l - (o.hem ?? 0.028) * S, em = hem - 0.032 * S;
    const pt = (u, v) => { const e = Math.min(u, NC - u); if (v > hem || e < 0.16) return mt(trim, 0.1); if (o.flower) { const a = u % 2 - 1, b = (v - em) / (0.012 * S); if (Math.hypot(a * 5, b) < 1) return mt(trim, 0.12); } return Math.sin(u * 3.14 + v * 0.03) * 0.13 + (Math.abs(u - Math.round(u)) < 0.1 ? -0.1 : 0) + (v / l) * 0.05; };
    for (let k = 0; k < NC; k++) for (let i = 0; i < 2; i++) {
      if (o.slit && i && (k === 0 || k === NC - 1)) continue; const n = (k + 1) % NC, g = (c, r) => (r ? off(this.q[c][r - 1].p, X) : W[c]);
      const A = vw(g(k, i)), B = vw(g(n, i)), C = vw(g(k, i + 1)), D = vw(g(n, i + 1)); let m = cross(sub(B, A), sub(C, A)); const L = len(m); if (L < 0.01) continue; m = [m[0] / L, m[1] / L, m[2] / L];
      const t = ((k + 0.5) / NC) * TAU, q = vw(add(add([0, 0, 0], J.hipF, Math.cos(t)), J.hipR, Math.sin(t))); if (m[0] * q[0] + m[1] * q[1] + m[2] * q[2] < 0) m = [-m[0], -m[1], -m[2]];
      const a = [...A, k, (i * l) / 2], b = [...B, k + 1, (i * l) / 2], c = [...C, k, ((i + 1) * l) / 2], d = [...D, k + 1, ((i + 1) * l) / 2]; f.tri(a, b, c, m, mat, 20, pt, -0.3); f.tri(b, d, c, m, mat, 20, pt, -0.3);
    }
  }
}
/** 가닥을 끝으로 갈수록 가늘게 */
function locks(f, st, X, r0, r1, part, o = {}) {
  for (const s of st.s) if (s.q) for (let i = 0; i < s.n; i++) { const a = vw(off(s.q[i].p, X)), b = vw(off(s.q[i + 1].p, X)), t = i / s.n, g = o.hi ? (i === o.hi ? 0.2 : i === o.hi + 1 ? 0.1 : 0) : 0; f.cap(a, b, r0 + (r1 - r0) * t, r0 + (r1 - r0) * (t + 1 / s.n), s.m, part, () => g, o.dz ?? 0); }
}
function ribbons(f, st, X, w, part, dz = 0.6) { for (const s of st.s) if (s.q) for (let i = 0; i < s.n; i++) { const a = s.q[i].p, b = s.q[i + 1].p, d = nrm(sub(b, a)), L = 0.45 + 0.26 * Math.abs(d[1]) + (i & 1 ? 0.12 : 0); f.strip(vw(off(a, X)), vw(off(b, X)), i === s.n - 1 && w > 2 ? w - 1 : w, s.m, part, L, L + 0.14, dz); } }
/** 늘어진 소매: 팔뚝을 따라 세 가닥을 달고 그 사이를 천으로 */
class Sleeves {
  constructor(S, mat, trim, k = 1) { this.S = S; this.mat = mat; this.trim = trim; this.st = new Strands([0, 1].flatMap(a => [[0.0, 0.055], [0.55, 0.1], [1, 0.135]].map(([u, l], i) => ({ arm: a, u, n: 2, l: l * S * k, ph: a * 2 + i * 0.5, drag: 0.92, g: 0.9 })))); }
  step(dt, J, X, wind) { this.st.t += dt; this.st.step(dt, s => add(mix(s.arm ? J.ell : J.elr, s.arm ? J.hal : J.har, s.u * 0.94), [X, 0, 0]), [wind[0] * 0.55, wind[1], wind[2]], 1); }
  draw(f, J, X) {
    const S = this.S; for (const a of [0, 1]) { const e = a ? J.ell : J.elr, h = a ? J.hal : J.har, p = a ? 8 : 6, w = mix(e, h, 0.94); f.cap(vw(e), vw(w), 0.045 * S, 0.05 * S, this.mat, p, (u, v) => (Math.sin(u * 0.6 + v * 1.7) > 0.55 ? -0.12 : 0));
      const s = this.st.s.slice(a * 3, a * 3 + 3); if (!s[0].q) continue;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const P = (k, r) => [...vw(off(s[k].q[r].p, X)), k, r], A = P(i, j), B = P(i + 1, j), C = P(i, j + 1), D = P(i + 1, j + 1); let n = cross(sub(B, A), sub(C, A)); const L = len(n); if (L < 0.01) continue; n = [n[0] / L, n[1] / L, n[2] / L]; const pt = (u, v) => (v > 1.76 || u > 1.86 ? mt(this.trim, 0.08) : Math.sin(u * 7 + v * 2) * 0.1); f.tri(A, B, C, n, this.mat, p, pt, -0.06); f.tri(B, D, C, n, this.mat, p, pt, -0.06); }
      const n = nrm(sub(h, e)); f.cap(vw(add(w, n, -0.012 * S)), vw(add(w, n, 0.004 * S)), 0.05 * S, 0.047 * S, this.trim, p); f.cap(vw(add(h, n, -0.012 * S)), vw(add(h, n, 0.03 * S)), 0.027 * S, 0.022 * S, N.skin, p + 1, () => 0.1, 2.5); }
  }
}
function legs(f, J, S, cloth, boot) {
  for (const [h, k, a, t, p] of [["hpr", "knr", "anr", "tor", 2], ["hpl", "knl", "anl", "tol", 4]]) { const m = mix(J[k], J[a], 0.3); f.cap(vw(J[h]), vw(J[k]), 0.058 * S, 0.047 * S, cloth, p, u => (Math.sin(u * 0.8) > 0.75 ? -0.09 : 0)); f.cap(vw(J[k]), vw(m), 0.047 * S, 0.042 * S, cloth, p); f.cap(vw(m), vw(J[a]), 0.038 * S, 0.03 * S, boot, p + 1, u => (u < 1.4 ? 0.25 : 0)); f.cap(vw(add(J[a], [0, -0.012 * S, 0])), vw(J[t]), 0.03 * S, 0.018 * S, boot, p + 1); }
}

// ---------------------------------------------------------------- 화산 검수
export class Swordsman {
  /** o: hair 재질, style tail|loose|short, trim 옷깃색, iris 눈빛 */
  constructor(S, o = {}) {
    this.S = S; const c = (this.o = { hair: N.hair, style: "tail", trim: N.plum, iris: N.plum, ribbon: N.plum, ...o }), H = c.hair, long = c.style !== "short";
    this.skirt = new Robe(S, { rx: 0.08, rz: 0.098, len: 0.37, flare: 0.36, gap: 1.05 }); this.sl = new Sleeves(S, N.silk, c.trim, c.style === "short" ? 0.6 : 1);
    const n = c.style === "loose" ? 8 : 6; this.mane = new Strands(Array.from({ length: n }, (_, k) => ({ k, n: long ? 7 : 5, l: (long ? 0.06 : 0.046) * S, ph: k * 0.7, m: H, drag: 0.95, g: 0.62 })));
    this.side = new Strands([0, 1].map(k => ({ k, n: 3, l: (c.style === "short" ? 0.025 : 0.045) * S, ph: k * 2, m: H, drag: 0.92, g: 0.9 })));
    this.rib = new Strands([0, 1].map(k => ({ n: 7, l: 0.045 * S, ph: k * 1.9 + 1, m: c.ribbon, drag: 0.955, g: 0.3 }))); this.sash = new Strands([0, 1].map(k => ({ k, n: 5, l: 0.052 * S, ph: k * 1.3, m: c.trim, drag: 0.94, g: 0.7 }))); this.tas = new Strands([{ n: 4, l: 0.032 * S, ph: 0, m: N.plum, drag: 0.94, g: 0.7 }]);
  }
  knot(J) { const S = this.S; return this.o.style === "loose" ? add(add(J.head, J.headF, -0.05 * S), J.headUp, 0.02 * S) : add(add(J.head, J.headF, -0.062 * S), J.headUp, 0.064 * S); }
  step(dt, J, X, wind) {
    const S = this.S, w = [X, 0, 0], sd = cross(J.headF, J.headUp), at = p => add(p, w); for (const s of [this.mane, this.side, this.rib, this.sash, this.tas]) s.t += dt; this.skirt.step(dt, J, X, wind); this.sl.step(dt, J, X, wind);
    const kn = this.knot(J), back = add(J.chest, J.fwd, -0.1 * S), sp = this.o.style === "loose" ? 0.017 : 0.009;
    this.mane.step(dt, s => at(add(kn, sd, (s.k - (this.mane.s.length - 1) / 2) * sp * S)), wind, 1, p => { const d = [p[0] - X - back[0], p[1] - back[1], p[2] - back[2]], q = d[0] * J.fwd[0] + d[2] * J.fwd[2]; return q > 0 && Math.abs(d[1]) < 0.2 * S && Math.abs(d[2]) < 0.2 * S ? add(p, J.fwd, -q) : p; }); // 머리채가 등을 뚫지 않게
    this.side.step(dt, s => at(add(add(add(J.head, J.headF, 0.034 * S), J.headUp, 0.02 * S), sd, (s.k ? -1 : 1) * 0.06 * S)), [wind[0] * 0.5, wind[1], wind[2]], 1); this.rib.step(dt, () => at(add(kn, J.headF, -0.01 * S)), [wind[0] * 1.2, wind[1], wind[2]], 1);
    this.sash.step(dt, s => at(add(add(add(J.pel, J.up, 0.05 * S), J.hipF, 0.07 * S), J.hipR, (0.075 + s.k * 0.02) * S)), wind, 1); this.tas.step(dt, () => at(swordPts(J, S).e), wind, 1);
  }
  draw(f, J, X, o = {}) {
    const S = this.S, c = this.o, up = vw(J.up), rt = vw(J.right), fw = vw(J.fwd); legs(f, J, S, N.silk, N.boot); this.skirt.cloth(f, J, X, N.silk, c.trim, { slit: 1, flower: 1 });
    const col = (x, y, z) => { if (x < 0) return Math.sin(z * 6) * 0.06; const e = Math.abs(z * 1.15 + (0.5 - y) * 0.7 - 0.28), g = Math.abs(z * 1.15 - (0.5 - y) * 0.7 + 0.28); return e < 0.13 ? mt(c.trim, 0.1) : g < 0.13 && z < 0 ? mt(c.trim, 0) : e < 0.22 ? -0.12 : Math.sin(z * 5 + y * 3) * 0.05; }; // 엇여민 깃
    f.ell(vw(add(J.pel, J.up, 0.085 * S)), fw, up, rt, 0.08 * S, 0.12 * S, 0.092 * S, N.silk, 21, (x, y, z) => Math.sin(z * 7 + y * 2) * 0.08); f.ell(vw(add(J.pel, J.up, 0.215 * S)), fw, up, rt, 0.088 * S, 0.125 * S, 0.118 * S, N.silk, 21, col);
    f.ell(vw(add(J.pel, J.up, 0.058 * S)), vw(J.hipF), up, vw(J.hipR), 0.09 * S, 0.034 * S, 0.105 * S, c.trim, 22, (x, y, z) => (x > 0.75 && Math.abs(z - 0.2) < 0.16 ? mt(N.jade, 0.2) : Math.abs(y) > 0.7 ? -0.14 : 0), 1); ribbons(f, this.sash, X, Math.max(2, Math.round(S / 42)), 24, 1);
    f.cap(vw(add(J.neck, J.up, -0.03 * S)), vw(add(J.neck, J.up, 0.0)), 0.05 * S, 0.036 * S, c.trim, 23); f.cap(vw(J.neck), vw(J.head), 0.03 * S, 0.03 * S, N.skin, 9);
    for (const [s, e, p] of [["shr", "elr", 6], ["shl", "ell", 8]]) f.cap(vw(J[s]), vw(J[e]), 0.05 * S, 0.046 * S, N.silk, p, (u, v) => (Math.sin(u * 0.5 + v * 1.5) > 0.6 ? -0.11 : 0)); this.sl.draw(f, J, X);
    this.head(f, J, S, c, X); if (!o.noSword) this.sword(f, J, S, X);
    if (o.sheath !== 0) { const hp = add(add(J.pel, J.hipR, -0.1 * S), J.up, 0.05 * S), d = nrm(add(add([0, -0.35, 0], J.hipF, -0.94), J.hipR, -0.1)); f.strip(vw(add(hp, d, -0.14 * S)), vw(add(hp, d, 0.56 * S)), 3, N.vio, 25, 0.4, 0.66); f.strip(vw(add(hp, d, 0.52 * S)), vw(add(hp, d, 0.57 * S)), 3, N.gold, 25, 0.7, 0.9, 0.5); if (o.noSword) f.strip(vw(add(hp, d, -0.28 * S)), vw(add(hp, d, -0.14 * S)), 2, N.leather, 25, 0.5, 0.7, 0.5); }
  }
  head(f, J, S, c, X) {
    const A = vw(J.headF), B = vw(J.headUp), C = vw(cross(J.headF, J.headUp)), q = vw(J.head), r = 0.068 * S, H = c.hair, hs = c.hair === N.hairS ? 0.06 : 0, P = (a, b, d, k = r) => add(add(add(q, A, a * k), B, b * k), C, d * k);
    // 뒤통수·정수리 → 얼굴 → 턱
    f.ell(P(-0.12, 0.2, 0), A, B, C, r * 1.12, r * 1.16, r * 1.03, H, 10, (x, y, z) => (x > 0.3 && y < 0.42 ? -99 : (Math.sin(z * 12 + x * 6) > 0.4 ? 0.09 : -0.02) + (y > 0.45 && y < 0.72 ? 0.16 : 0) + hs)); // 정수리의 빛 고리
    f.ell(P(0.06, -0.06, 0), A, B, C, r * 0.94, r * 1.08, r * 0.86, N.skin, 11, (x, y, z) => (x < -0.25 ? -99 : 0.26 - (y > 0.42 ? 0.16 : 0) - (x < 0.12 ? 0.1 : 0))); f.cap(P(0.3, -0.62, 0), P(0.52, -0.98, 0), r * 0.52, r * 0.24, N.skin, 11, () => 0.2);
    f.cap(P(0.92, 0.0, 0), P(1.05, -0.3, 0), r * 0.09, r * 0.15, N.skin, 11, () => 0.24); // 콧날
    const dx = A[0] > 0 ? 1 : -1, D = (p, i, j, m, l) => f.dot([p[0] + i * dx, p[1] + j, p[2]], m, 11, l, 1.4), big = S > 96;
    for (const s of [-1, 1]) { const az = s * 0.5, e = P(Math.cos(az) * 0.96, 0.02, Math.sin(az) * 0.9); if (e[2] - q[2] < r * 0.1) continue; // 눈: 속눈썹 줄 · 눈동자 · 흰자, 위로 뻗은 눈썹
      D(e, -1, 0, N.hair, 0.02); D(e, 0, 0, N.hair, 0.02); D(e, 1, 0, N.hair, 0.02); D(e, 0, 1, c.iris, 0.45); D(e, 1, 1, N.hair, 0.05); D(e, -1, 1, N.white, 0.8); if (big) { D(e, -2, -1, N.hair, 0.02); D(e, 0, 2, c.iris, 0.75); }
      const b = big ? 4 : 3; D(e, 1, -b + 1, H, 0.12); D(e, 0, -b + 1, H, 0.12); D(e, -1, -b, H, 0.12); D(e, -2, -b, H, 0.12); }
    { const m = P(0.9, -0.62, 0.06); D(m, 0, 0, N.plum, 0.4); D(m, -1, 0, N.plum, 0.4); }
    // 앞머리: 가르마에서 양옆으로 흘러 얼굴을 감싼다
    const L = (a, b, d, w, w2 = 0.05) => { f.cap(P(...a), P(...b), r * w, r * (w + w2) * 0.75, H, 12, () => 0.1 + hs, 1); f.cap(P(...b), P(...d), r * (w + w2) * 0.75, r * 0.06, H, 12, () => 0.02 + hs, 1); };
    const G = c.style === "short" ? [[0.5, 1.0, 0.1], [0.98, 0.72, 0.18], [1.05, 0.3, 0.12], [0.45, 1.02, 0.4], [0.82, 0.66, 0.66], [0.8, 0.22, 0.82], [0.5, 1.0, -0.3], [0.94, 0.7, -0.4], [0.92, 0.26, -0.55]] : c.style === "loose" ? [[0.4, 1.06, -0.2], [0.94, 0.78, 0.22], [0.86, 0.12, 0.74], [0.4, 1.04, -0.1], [0.62, 0.72, 0.76], [0.42, -0.3, 0.96], [0.4, 1.02, -0.3], [0.78, 0.72, -0.62], [0.62, 0.05, -0.86]] : [[0.46, 1.06, 0.05], [0.8, 0.74, 0.62], [0.62, 0.05, 0.94], [0.46, 1.04, 0], [0.8, 0.74, -0.56], [0.64, 0.1, -0.86], [0.5, 1.0, 0.1], [1.0, 0.66, 0.24], [1.04, 0.3, 0.32]];
    for (let i = 0; i < G.length; i += 3) L(G[i], G[i + 1], G[i + 2], 0.2);
    locks(f, this.side, X, r * 0.17, r * 0.05, 13, { dz: 1 });
    // 묶은 머리·관·띠
    const kn = vw(this.knot(J)); locks(f, this.mane, X, r * (c.style === "loose" ? 0.38 : 0.36), r * 0.09, 14, { hi: c.style === "short" ? 1 : 2, dz: -0.5 });
    if (c.style === "loose") { f.cap(P(-0.3, 1.2, 0), P(-0.36, 1.62, 0), r * 0.34, r * 0.28, H, 15, () => 0.1); f.cap(P(-0.28, 1.2, 0), P(-0.3, 1.34, 0), r * 0.4, r * 0.36, N.gold, 16); f.strip(P(-0.3, 1.32, -0.8), P(-0.3, 1.32, 0.8), 1, N.gold, 16, 0.8, 0.8, 3); }
    else f.cap(kn, add(kn, sub(kn, q), 0.12), r * 0.32, r * 0.26, c.style === "short" ? c.ribbon : N.gold, 16, () => 0.12);
    if (c.style === "short") f.ell(P(0, 0.12, 0), A, B, C, r * 1.13, r * 1.2, r * 1.02, c.ribbon, 17, (x, y) => (x > -0.2 && y > 0.36 && y < 0.56 ? 0.1 : -99)); ribbons(f, this.rib, X, 2, 18);
  }
  sword(f, J, S, X) { // 양날 곧은 검 + 매화 수술
    const { g, t, e } = swordPts(J, S), G = vw(g), T = vw(t), E = vw(e), n = nrm(sub(T, G)), s = [n[1], -n[0], 0], L = 0.3 + 0.34 * Math.abs(s[1]); f.strip(E, G, 2, N.plum, 30, 0.42, 0.62, 2); f.strip(E, vw(add(J.har, J.blade, -0.105 * S)), 3, N.gold, 30, 0.75, 0.9, 2.2);
    f.strip([G[0] - s[0] * 2.8, G[1] - s[1] * 2.8, G[2]], [G[0] + s[0] * 2.8, G[1] + s[1] * 2.8, G[2]], 2, N.gold, 31, 0.7, 0.95, 3); const tip = mix(G, T, 0.94); f.strip(G, tip, 2, N.steel, 32, L + 0.35, L + 0.08, 2.4); f.strip(tip, T, 1, N.steel, 32, 0.95, 0.95, 2.4); ribbons(f, this.tas, X, 2, 33, 2);
  }
}
export const HEROES = [{ hair: N.hair, style: "tail", trim: N.plum, iris: N.plum, ribbon: N.plum }, { hair: N.hairS, style: "loose", trim: N.vio, iris: N.vio, ribbon: N.vio }, { hair: N.hairB, style: "short", trim: N.plum, iris: N.gold, ribbon: N.plum }];

// ---------------------------------------------------------------- 마교도
export class Cultist {
  /** kind: hood 두건(얼굴은 어둠, 붉은 눈만) · mask 귀면 · elder 장로 */
  constructor(S, kind, weapon, rnd) {
    this.S = S; this.kind = kind; this.weapon = weapon; this.eyes = []; const e = kind === "elder"; this.horn = kind === "mask" && rnd() < 0.6;
    this.skirt = new Robe(S, { rx: 0.086, rz: 0.104, len: e ? 0.42 : 0.38, flare: e ? 0.55 : 0.38, gap: 1.1 }); this.sl = new Sleeves(S, N.robe, N.rust, e ? 1.4 : 0.8);
    this.cape = new Strands(Array.from({ length: 5 }, (_, k) => ({ k, n: 5, l: (e ? 0.095 : 0.07) * S, ph: rnd() * 6, drag: 0.94, g: 0.6 }))); this.mane = new Strands(e ? Array.from({ length: 9 }, (_, k) => ({ k, n: 7, l: 0.062 * S, ph: k * 0.8, m: N.bone, drag: 0.95, g: 0.25 })) : []);
  }
  step(dt, J, X, wind) {
    const S = this.S; this.cape.t += dt; this.mane.t += dt; this.skirt.step(dt, J, X, wind); this.sl.step(dt, J, X, wind);
    this.cape.step(dt, s => add(add(add(add(J.neck, J.up, -0.035 * S), J.fwd, -0.07 * S), J.right, (s.k - 2) * 0.05 * S), [X, 0, 0]), wind, 1); const sd = cross(J.headF, J.headUp); this.mane.step(dt, s => add(add(add(add(J.head, J.headF, -0.05 * S), J.headUp, 0.04 * S), sd, (s.k - 4) * 0.014 * S), [X, 0, 0]), wind, 1);
  }
  draw(f, J, X, o = {}) {
    const S = this.S, el = this.kind === "elder", up = vw(J.up), rt = vw(J.right), fw = vw(J.fwd), R = N.robe, T = N.rust; legs(f, J, S, R, N.boot); this.skirt.cloth(f, J, X, R, T, { hem: 0.02, slit: el, flower: el });
    const c = this.cape.s; if (c[0].q) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const P = (k, r) => [...vw(off(c[k].q[r].p, X)), k, r], A = P(i, j), B = P(i + 1, j), C = P(i, j + 1), D = P(i + 1, j + 1); let n = cross(sub(B, A), sub(C, A)); const L = len(n); if (L < 0.01) continue; n = [n[0] / L, n[1] / L, n[2] / L]; const pt = (u, v) => (v > 4.75 ? mt(T, -0.05) : Math.sin(u * 5 + v) * 0.08); f.tri(A, B, C, n, R, 27, pt, -0.05); f.tri(B, D, C, n, R, 27, pt, -0.05); }
    f.ell(vw(add(J.pel, J.up, 0.085 * S)), fw, up, rt, 0.086 * S, 0.12 * S, 0.098 * S, R, 21, (x, y, z) => Math.sin(z * 7) * 0.05); f.ell(vw(add(J.pel, J.up, 0.215 * S)), fw, up, rt, 0.094 * S, 0.125 * S, 0.122 * S, R, 21, (x, y, z) => (x > 0 && Math.abs(z * 1.1 + (0.5 - y) * 0.7 - 0.28) < 0.1 ? mt(T, 0.05) : 0));
    f.ell(vw(add(J.pel, J.up, 0.055 * S)), vw(J.hipF), up, vw(J.hipR), 0.096 * S, 0.028 * S, 0.11 * S, T, 22, x => (x > 0.85 ? mt(N.gold) : 0), 1);
    for (const [s, e, p] of [["shr", "elr", 6], ["shl", "ell", 8]]) { f.cap(vw(J[s]), vw(J[e]), 0.052 * S, 0.046 * S, R, p); if (el) { const a = add(J[s], J.up, 0.02 * S), d = nrm(add(J.up, sub(J[s], J.chest), 2 / S)); f.cap(vw(a), vw(add(a, d, 0.04 * S)), 0.07 * S, 0.055 * S, N.iron, p + 20, u => (u < 2 ? mt(T, 0.1) : 0)); f.cap(vw(add(a, d, 0.05 * S)), vw(add(a, d, 0.16 * S)), 0.022 * S, 0.004 * S, N.bone, p + 20); } } this.sl.draw(f, J, X);
    this.face(f, J, S, el, X); if (!o.noWeapon && this.weapon !== "none") drawWeapon(f, this.weapon, J.har, J.blade, S);
  }
  face(f, J, S, el, X) {
    const A = vw(J.headF), B = vw(J.headUp), C = vw(cross(J.headF, J.headUp)), q = vw(J.head), r = 0.07 * S, P = (a, b, d) => add(add(add(q, A, a * r), B, b * r), C, d * r), mk = this.kind !== "hood"; this.eyes = [];
    if (mk) { f.ell(P(0.1, 0, 0), A, B, C, r * 0.98, r * 1.16, r * 0.86, el ? N.pale : N.bone, 10, (x, y, z) => { if (x < 0) return -99; const a = Math.abs(z); return y < -0.45 && y > -0.62 && a < 0.55 ? mt(N.void) : (el ? 0 : (Math.abs(a - 0.62) < 0.1 && y < 0.1) || (a < 0.12 && y > 0.3)) ? mt(N.rust, 0.25) : Math.abs(y - 0.12 - a * 0.35) < 0.17 && a > 0.16 && a < 0.72 ? mt(N.void) : 0.1; }); f.cap(P(0.98, 0.05, 0), P(1.12, -0.28, 0), r * 0.1, r * 0.16, el ? N.pale : N.bone, 10, () => 0.1); }
    else f.ell(q, A, B, C, r * 0.86, r * 1.1, r * 0.82, N.void, 10);
    if (el) { f.ell(P(-0.1, 0.24, 0), A, B, C, r * 1.12, r * 1.16, r * 1.0, N.bone, 12, (x, y, z) => (x > 0.3 && y < 0.36 ? -99 : Math.sin(z * 12) > 0.3 ? 0.06 : -0.08)); locks(f, this.mane, X, r * 0.3, r * 0.07, 14, { hi: 3, dz: -0.5 }); f.cap(P(0.55, -0.9, 0), P(0.62, -2.3, 0), r * 0.36, r * 0.08, N.bone, 13, u => (u % 3 < 1 ? -0.1 : 0)); f.ell(P(0, 0.2, 0), A, B, C, r * 1.2, r * 1.24, r * 1.08, N.rust, 15, (x, y) => (y > 0.36 && y < 0.6 ? 0.15 : -99)); for (const s of [-1, 1]) { f.cap(P(0.3, 1.0, s * 0.5), P(0.45, 1.7, s * 0.95), r * 0.2, r * 0.14, N.iron, 16); f.cap(P(0.45, 1.7, s * 0.95), P(0.95, 2.3, s * 0.9), r * 0.14, r * 0.03, N.iron, 16); } }
    else { f.ell(P(-0.1, 0.1, 0), A, B, C, r * 1.24, r * 1.34, r * 1.14, N.robe, 15, (x, y, z) => { const e = (x - 0.42) - Math.abs(z) * -0.1; return x > 0.42 && y < 0.62 && y > -0.85 && Math.abs(z) < 0.86 ? -99 : e > -0.14 && y < 0.72 ? mt(N.rust, 0.05) : 0.02; }); f.cap(P(-0.5, 1.0, 0), P(-1.05, 1.25, 0), r * 0.5, r * 0.1, N.robe, 15); f.cap(vw(add(J.neck, J.up, -0.04 * S)), vw(add(J.neck, J.up, 0.01 * S)), 0.07 * S, 0.055 * S, N.robe, 23); }
    if (this.horn) for (const s of [-1, 1]) { f.cap(P(0.55, 0.85, s * 0.42), P(0.95, 1.5, s * 0.62), r * 0.17, r * 0.04, N.rust, 16, () => 0.2, 2); }
    for (const s of [-1, 1]) { const e = P(mk ? 1.04 : 0.98, 0.14, s * 0.4); if (e[2] - q[2] < r * 0.05) continue; const d = A[0] > 0 ? 1 : -1; f.dot(e, N.ember, 40, 0.5, 6); f.dot([e[0] - d, e[1] - (mk ? 1 : 0), e[2]], N.ember, 40, 0.1, 6); if (S > 90) f.dot([e[0] + d, e[1], e[2]], N.ember, 40, 0.1, 6); this.eyes.push(e); }
  }
}
