// 살·옷 — 관절에 갑옷과 옷을 입힌다.
// 고증: 고려 = 『선화봉사고려도경』(1123) 권11 「갑옷은 위아래가 이어졌고 봉액 같다 · 어깨 덮개가 없다 · 허리 아래로 띠 10여 줄에 오색 꽃수 · 투구는 쓰지 않고 등에 멘다」
//       여진 = 『삼조북맹회편』 권3 「변발을 뒤로 드리우고 귀에 금고리 · 흰 베옷에 왼섶 · 겨울엔 가죽옷 · 싸움엔 무거운 금빛 찰갑, 앞줄을 경군(硬軍)이라 한다」
import { M } from "./raster.js";
import { v3, clamp } from "./rig.js";
const { add, sub, len, nrm, cross, mix } = v3;

const CP = Math.cos(0.2), SP = Math.sin(0.2); // 살짝 내려다본다
export const view = p => [p[0], -p[1] * CP + p[2] * SP, p[2] * CP + p[1] * SP];
const vw = view;

// 찰갑: 가로 줄 + 어긋난 세로 이음 + 끈
const lam = (row, col, lace) => (u, v) => { const r = Math.floor(u / row), f = u - r * row; if (f < 1) return lace ? lace * 100 + 10 - 0.06 : -0.17; const w = v * 7 + (r & 1 ? 0.5 : 0); return (w - Math.floor(w / col) * col) < 0.42 ? -0.09 : f > row - 1.2 ? 0.07 : 0; };

/** 매달린 천: 실 여러 가닥(각 n 마디) — 세계 좌표(칸)로 흔든다 */
export class Strands {
  constructor(list) { this.s = list.map(o => ({ ...o, q: null })); }
  /** anchor(k) → 세계 좌표, wind [x,y,z], push(p) 몸에서 밀어내기 */
  step(dt, anchor, wind, floor, push) {
    this.s.forEach((s, k) => {
      const a = anchor(s, k); if (!s.q) { s.q = []; for (let i = 0; i <= s.n; i++) s.q.push({ p: [a[0], a[1] - i * s.l, a[2]], o: [a[0], a[1] - i * s.l, a[2]] }); }
      const q = s.q; q[0].p = a;
      for (let i = 1; i <= s.n; i++) {
        const e = q[i], g = s.g ?? 1, dr = s.drag ?? 0.93, x = e.p; const vx = (x[0] - e.o[0]) * dr, vy = (x[1] - e.o[1]) * dr, vz = (x[2] - e.o[2]) * dr; e.o = x;
        const w = 0.6 + 0.4 * Math.sin(s.ph + this.t * 7 + i * 0.9), k2 = dt * dt;
        e.p = [x[0] + clamp(vx, -14, 14) + wind[0] * w * k2, x[1] + clamp(vy, -14, 14) + (wind[1] * w - 520 * g) * k2, x[2] + clamp(vz, -9, 9) + wind[2] * Math.sin(s.ph * 3 + this.t * 5 + i) * k2];
      }
      for (let it = 0; it < 3; it++) for (let i = 1; i <= s.n; i++) { const A = q[i - 1].p, B = q[i].p, d = sub(B, A), D = len(d) || 1, m = (D - s.l) / D; if (i === 1) q[i].p = add(B, d, -m); else { q[i - 1].p = add(A, d, m * 0.4); q[i].p = add(B, d, -m * 0.6); } }
      for (let i = 1; i <= s.n; i++) { if (push) q[i].p = push(q[i].p, s); if (q[i].p[1] < floor) q[i].p[1] = floor; }
    });
  }
  t = 0;
}

const TAU = Math.PI * 2, NC = 14;
/** 갑옷 치마: 허리 고리에서 내려온 판 14장 — 다리에 밀리고 늦게 따라온다 */
export class Skirt {
  constructor(S, o) { this.S = S; this.o = o; this.q = null; }
  waist(J, X) { const S = this.S, o = this.o, c = add(add(J.pel, J.up, 0.045 * S), [X, 0, 0]); const a = []; for (let k = 0; k < NC; k++) { const t = (k / NC) * TAU; a.push(add(add(c, J.hipF, Math.cos(t) * o.rx * S), J.hipR, Math.sin(t) * o.rz * S)); } return a; }
  step(dt, J, X, wind) {
    const S = this.S, o = this.o, W = this.waist(J, X), l = (o.len * S) / 2;
    const out = k => { const t = (k / NC) * TAU, c = Math.cos(t), s = Math.sin(t); return [J.hipF[0] * c + J.hipR[0] * s, 0, J.hipF[2] * c + J.hipR[2] * s]; };
    if (!this.q || Math.abs(this.q[0][0].p[0] - X) > S * 3) this.q = W.map((w, k) => [1, 2].map(i => { const p = add(add(w, out(k), i * l * o.flare), [0, -i * l * 0.95, 0]); return { p, o: p }; }));
    const legs = [[J.hpr, J.knr, 0.074], [J.hpl, J.knl, 0.074], [J.knr, J.anr, 0.06], [J.knl, J.anl, 0.06]].map(([a, b, r]) => [add(a, [X, 0, 0]), add(b, [X, 0, 0]), r * S]);
    this.q.forEach((q, k) => {
      const u = out(k);
      for (let i = 0; i < 2; i++) { const e = q[i], x = e.p, d = 0.86; const v = [(x[0] - e.o[0]) * d, (x[1] - e.o[1]) * d, (x[2] - e.o[2]) * d]; e.o = x; e.p = [x[0] + clamp(v[0], -9, 9) + (u[0] * 260 * o.flare + wind[0] * 0.4) * dt * dt, x[1] + clamp(v[1], -9, 9) - 620 * dt * dt, x[2] + clamp(v[2], -9, 9) + u[2] * 260 * o.flare * dt * dt]; }
      for (let it = 0; it < 3; it++) {
        for (const [a, b, r] of legs) for (let i = 0; i < 2; i++) { const p = q[i].p, ab = sub(b, a), t = clamp(v3.dot(sub(p, a), ab) / v3.dot(ab, ab)), c = add(a, ab, t), d = [p[0] - c[0], 0, p[2] - c[2]], D = Math.hypot(d[0], d[2]); if (t < 1 && D < r) { const n = D > 0.5 ? [d[0] / D, 0, d[2] / D] : u; q[i].p = add(p, n, r - D); } }
        let A = W[k], B = q[0].p, d = sub(B, A), D = len(d) || 1; q[0].p = add(A, d, l / D); A = q[0].p; B = q[1].p; d = sub(B, A); D = len(d) || 1; q[1].p = add(A, d, l / D);
        if (q[1].p[1] < 1) q[1].p[1] = 1;
      }
    });
    for (let i = 0; i < 2; i++) for (let k = 0; k < NC; k++) { const a = this.q[k][i], b = this.q[(k + 1) % NC][i], d = sub(b.p, a.p), D = len(d) || 1, max = (0.085 + 0.02 * i) * S * o.gap; if (D > max) { const m = (D - max) / D / 2; a.p = add(a.p, d, m); b.p = add(b.p, d, -m); } }
  }
  draw(f, J, X, mat, trim, row) {
    if (!this.q) return; const S = this.S, W = this.waist(J, 0), l = this.o.len * S, pat = lam(row, 1.6, trim), hem = l - 2.4;
    const pt = (u, v) => (v > hem ? trim * 100 + 10 + 0.1 : Math.abs(u - Math.round(u)) < 0.07 ? -0.24 : pat(v, u * 0.9));
    for (let k = 0; k < NC; k++) {
      const n = (k + 1) % NC, g = i => { const a = i ? this.q[k][i - 1].p : null; return a ? [a[0] - X, a[1], a[2]] : W[k]; }, h = i => { const a = i ? this.q[n][i - 1].p : null; return a ? [a[0] - X, a[1], a[2]] : W[n]; };
      for (let i = 0; i < 2; i++) {
        const A = vw(g(i)), B = vw(h(i)), C = vw(g(i + 1)), D = vw(h(i + 1)); let nn = cross(sub(B, A), sub(C, A)); const L = len(nn); if (L < 0.01) continue; nn = [nn[0] / L, nn[1] / L, nn[2] / L];
        const t = ((k + 0.5) / NC) * TAU, o = vw(add(v3.nrm(add([0, 0, 0], J.hipF, Math.cos(t))), J.hipR, Math.sin(t))); if (nn[0] * o[0] + nn[1] * o[1] + nn[2] * o[2] < 0) nn = [-nn[0], -nn[1], -nn[2]];
        const a = [...A, k, (i * l) / 2], b = [...B, k + 1, (i * l) / 2], c = [...C, k, ((i + 1) * l) / 2], d = [...D, k + 1, ((i + 1) * l) / 2];
        f.tri(a, b, c, nn, mat, 20, pt); f.tri(b, d, c, nn, mat, 20, pt);
      }
    }
  }
}

function boots(f, J, S, trouser, boot, wrap) {
  for (const [h, k, a, t, p] of [["hpr", "knr", "anr", "tor", 2], ["hpl", "knl", "anl", "tol", 4]]) {
    f.cap(vw(J[h]), vw(J[k]), 0.062 * S, 0.05 * S, trouser, p, u => (Math.sin(u * 0.9) > 0.75 ? -0.08 : 0));
    const m = mix(J[k], J[a], 0.32); f.cap(vw(J[k]), vw(m), 0.05 * S, 0.043 * S, trouser, p);
    f.cap(vw(m), vw(J[a]), 0.041 * S, 0.03 * S, wrap, p + 1, u => (u % 4 < 1 ? -0.14 : 0));
    f.cap(vw(add(J[a], [0, -0.012 * S, 0])), vw(J[t]), 0.03 * S, 0.02 * S, boot, p + 1);
  }
}
const hand = (f, h, S, mat, part) => f.cap(vw(h), vw(add(h, [0.4, 0.4, 0])), 0.027 * S, 0.026 * S, mat, part, null, 1);

export const BLADE = 0.66;
export function swordPts(J, S) { return { g: add(J.har, J.blade, 0.045 * S), t: add(J.har, J.blade, (0.045 + BLADE) * S), e: add(J.har, J.blade, -0.13 * S) }; }
function sword(f, J, S) { // 외날 곧은 칼(고려 전기까지 칼은 곧다)
  const { g, t, e } = swordPts(J, S), G = vw(g), T = vw(t), E = vw(e);
  f.strip(E, G, 2, M.leather, 30, 0.42, 0.62, 2); f.strip(E, vw(add(J.har, J.blade, -0.115 * S)), 3, M.gold, 30, 0.75, 0.9, 2.2);
  const n = nrm(sub(T, G)), s = [n[1], -n[0], 0]; // 날 등
  f.strip([G[0] - s[0] * 2.6, G[1] - s[1] * 2.6, G[2]], [G[0] + s[0] * 2.6, G[1] + s[1] * 2.6, G[2]], 2, M.gold, 31, 0.7, 0.95, 3);
  const w = Math.max(2, Math.round(S * 0.026)), tip = mix(G, T, 0.93), L = 0.3 + 0.34 * Math.abs(s[1]);
  f.strip(G, tip, w, M.steel, 32, L + 0.3, L, 2.4); // 등은 어둡고 날은 밝다 f.strip(tip, T, 1, M.steel, 32, 0.9, 0.9, 2.4);
}

function face(f, J, S, o) { // 머리: 앞(l0) · 위(l1) · 오른쪽(l2)
  const A = vw(J.headF), B = vw(J.headUp), C = vw(cross(J.headF, J.headUp)), c = vw(J.head), r = 0.069 * S, bd = o.beard ? M[o.beard] * 100 + 10 : 0;
  f.ell(c, A, B, C, r * 1.02, r * 1.2, r * 0.92, M.skin, 10, (x, y, z) => {
    const az = Math.abs(z), cap = y > 0.5 + x * 0.08, back = x < (y > -0.25 ? 0.02 : -0.3);
    if (o.shave ? back && y < 0.35 && x < -0.2 : cap || back) return M.hair * 100 + 10 + (Math.sin(z * 14 + x * 5) > 0.5 ? 0.06 : -0.02);
    if (bd && x > 0 && y < -0.56) return bd; // 턱수염
    if (bd && y < -0.32 && y > -0.48 && x > 0.45 && az < 0.5 && az > 0.06) return bd; // 콧수염
    return 0.13 - (y < 0.3 && y > 0.08 && x > 0.4 ? 0.1 : 0); // 눈두덩 그늘
  });
  // 이목구비는 점으로 또렷하게(면 무늬로는 이 크기에서 뭉개진다)
  const at = (az, y, k = 1.04) => { const q = Math.sqrt(1 - y * y) * r * k; return add(add(add(c, A, Math.cos(az) * q), C, Math.sin(az) * q * 0.92), B, y * r * 1.2); };
  for (const s of [-1, 1]) { const e = at(s * 0.5, 0.1), b0 = at(s * 0.2, 0.24), b1 = at(s * 0.85, 0.36); if (e[2] - c[2] < r * 0.12) continue; f.dot(e, M.hair, 10, 0.02, 1); f.dot([e[0] + (A[0] > 0 ? -1 : 1), e[1], e[2]], M.white, 10, 0.6, 1); f.strip(b0, b1, 1, M.hair, 10, 0.08, 0.08, 1); }
  f.cap(add(add(c, A, r * 0.98), B, r * 0.12), add(add(c, A, r * 1.14), B, -r * 0.2), r * 0.12, r * 0.19, M.skin, 10, () => 0.14); // 코
  f.cap(add(add(c, C, r * 0.86), A, -r * 0.12), add(add(c, C, r * 0.86), B, -r * 0.24), r * 0.17, r * 0.13, M.skin, 11, () => 0.08); // 귀
  if (bd) f.cap(add(add(c, A, r * 0.72), B, -r * 0.98), add(add(c, A, r * 0.82), B, -r * (o.long ?? 1.42)), r * 0.34, r * 0.12, M[o.beard], 10);
  if (o.ring) f.dot(add(add(c, C, r * 0.98), B, -r * 0.62), M.gold, 12, 0.95, 3);
  return { A, B, C, c, r };
}

// ---------------------------------------------------------------- 척준경
const FIVE = ["blue", "yellow", "red", "white", "green"];
export class Hero {
  /** o: 고려 군사로도 쓴다 — cloth 전포 색, armor 갑옷, rib 띠 수, beard, weapon, shield */
  constructor(S, o = {}) {
    this.S = S; this.o = { cloth: M.red, armor: M.iron, rib: 11, beard: "hair", trim: M.lace, ...o }; this.skirt = new Skirt(S, { rx: 0.093, rz: 0.108, len: 0.25, flare: 0.42, gap: 1 });
    this.rib = new Strands(Array.from({ length: this.o.rib }, (_, k) => ({ n: 6, l: 0.054 * S, ph: k * 1.7, a: (k / this.o.rib) * TAU + 0.2, m: M[FIVE[k % 5]], drag: 0.95, g: 0.8 })));
    this.band = new Strands([0, 1].map(k => ({ n: 6, l: 0.042 * S, ph: k * 2 + 1, m: M.red, drag: 0.955, g: 0.35 })));
    this.plume = new Strands([0, 1, 2].map(k => ({ n: 4, l: 0.03 * S, ph: k * 1.3, m: M.red, drag: 0.93, g: 0.7 })));
  }
  helm(J) { const S = this.S; return add(add(J.neck, J.fwd, -0.1 * S), J.up, -0.05 * S); }
  step(dt, J, X, wind) {
    const S = this.S, w = [X, 0, 0]; this.rib.t += dt; this.band.t += dt; this.plume.t += dt;
    this.skirt.step(dt, J, X, wind);
    const c = add(J.pel, J.up, 0.04 * S), q = this.skirt.q;
    this.rib.step(dt, s => add(add(add(add(c, J.hipF, Math.cos(s.a) * 0.108 * S), J.hipR, Math.sin(s.a) * 0.124 * S), w), [0, 0, 0]), wind, 1, (p, s) => { // 치마 밖으로
      const k = Math.round((s.a / TAU) * NC) % NC, e = q[k][1].p, dx = p[0] - X - c[0], dz = p[2] - c[2], hx = e[0] - X - c[0], hz = e[2] - c[2], h = clamp((c[1] - p[1]) / (0.25 * S)), r = 0.1 * S + (Math.hypot(hx, hz) - 0.1 * S) * h + 1.5, d = Math.hypot(dx, dz) || 1; if (p[1] > e[1] - 2 && d < r) return [X + c[0] + (dx / d) * r, p[1], c[2] + (dz / d) * r]; return p; });
    const k = add(add(J.head, J.headF, -0.066 * S), J.headUp, 0.02 * S); this.band.step(dt, s => add(add(k, [0, s.ph > 2 ? -2 : 0, s.ph > 2 ? 2 : -1]), w), [wind[0] * 1.15, wind[1], wind[2]], 1);
    const h = add(add(this.helm(J), J.fwd, -0.075 * S), J.up, 0.01 * S); this.plume.step(dt, () => add(h, w), wind, 1);
  }
  strands(f, st, X, w, pt) {
    for (const s of st.s) if (s.q) for (let i = 0; i < s.n; i++) {
      const a = s.q[i].p, b = s.q[i + 1].p, d = nrm(sub(b, a)), L = 0.36 + 0.3 * Math.abs(d[1]) * 0.6 + (d[0] < -0.3 ? 0.16 : 0); const m = pt && i === s.n - 1 ? M.gold : s.m;
      f.strip(vw([a[0] - X, a[1], a[2]]), vw([b[0] - X, b[1], b[2]]), w, m, 40 + (i & 1), L + (pt && i & 1 ? 0.14 : 0), L + 0.12, 0.6);
    }
  }
  draw(f, J, X, o = {}) {
    const S = this.S, c = this.o, up = vw(J.up), rt = vw(J.right), fw = vw(J.fwd);
    boots(f, J, S, M.white, M.boot, M.leather);
    this.skirt.draw(f, J, X, c.armor, c.trim, Math.max(4, Math.round(S * 0.042)));
    this.strands(f, this.rib, X, Math.max(2, Math.round(S / 40)), true);
    // 몸통: 배 · 가슴 찰갑
    const row = Math.max(4, Math.round(S * 0.042)), pat = (h, w) => { const g = lam(row, 1.6, c.trim); return (x, y, z) => g((1 - y) * h, z * w); };
    f.ell(vw(add(J.pel, J.up, 0.085 * S)), fw, up, rt, 0.088 * S, 0.12 * S, 0.104 * S, c.armor, 21, pat(0.12 * S, 1.4));
    f.ell(vw(add(J.pel, J.up, 0.215 * S)), fw, up, rt, 0.096 * S, 0.125 * S, 0.122 * S, c.armor, 21, pat(0.125 * S, 1.6));
    const b0 = vw(add(J.pel, J.up, 0.052 * S)); f.ell(b0, vw(J.hipF), up, vw(J.hipR), 0.105 * S, 0.028 * S, 0.121 * S, M.lace, 22, (x, y, z) => (x > 0.8 && Math.abs(z) < 0.35 ? M.gold * 100 + 10 + 0.12 : Math.abs(y) > 0.75 ? -0.15 : 0), 1);
    f.cap(vw(add(J.neck, J.up, -0.035 * S)), vw(add(J.neck, J.up, 0.005 * S)), 0.056 * S, 0.042 * S, M.lace, 23); // 깃
    f.cap(vw(J.neck), vw(J.head), 0.034 * S, 0.034 * S, M.skin, 9);
    // 왼 허리 칼집
    const hp = add(add(J.pel, J.hipR, -0.115 * S), J.up, 0.05 * S), sd = nrm(add(add([0, -0.42, 0], J.hipF, -0.9), J.hipR, -0.12)); f.strip(vw(add(hp, sd, -0.1 * S)), vw(add(hp, sd, 0.5 * S)), Math.max(3, Math.round(S / 32)), M.leather, 24, 0.4, 0.66); f.strip(vw(add(hp, sd, 0.47 * S)), vw(add(hp, sd, 0.52 * S)), 4, M.gold, 24, 0.7, 0.9, 0.5);
    // 등에 멘 투구
    const h = this.helm(J), hc = vw(h), hu = vw(nrm(add(J.fwd, J.up, -0.5))), hf = vw(nrm(add(J.up, J.fwd, 0.5)));
    f.ell(hc, [-hu[0], -hu[1], -hu[2]], hf, rt, 0.075 * S, 0.068 * S, 0.068 * S, M.iron, 25, (x, y, z) => (x < 0.05 ? M.gold * 100 + 10 - 0.05 : Math.abs(z) < 0.12 || Math.abs(y) < 0.1 ? M.gold * 100 + 10 : 0));
    this.strands(f, this.plume, X, 2);
    // 팔: 붉은 전포 소매 → 토시
    for (const [s, e, ha, p] of [["shr", "elr", "har", 6], ["shl", "ell", "hal", 8]]) {
      f.cap(vw(J[s]), vw(J[e]), 0.054 * S, 0.05 * S, c.cloth, p, (u, v) => (Math.sin(u * 0.55 + v * 1.4) > 0.6 ? -0.11 : 0));
      const m = mix(J[e], J[ha], 0.42); f.cap(vw(J[e]), vw(m), 0.05 * S, 0.056 * S, c.cloth, p, (u, v) => (Math.sin(u * 0.7 + v) > 0.7 ? -0.1 : 0));
      f.cap(vw(m), vw(add(J[ha], sub(J[e], J[ha]), 0.12)), 0.036 * S, 0.028 * S, M.leather, p + 1, u => (u % 4 < 1 ? M.gold * 100 + 10 - 0.14 : 0)); hand(f, J[ha], S, M.skin, p + 1);
    }
    // 머리: 맨얼굴 · 상투 · 붉은 머리띠
    const F = face(f, J, S, { beard: c.beard, long: c.long }), r = F.r;
    f.ell(F.c, F.A, F.B, F.C, r * 1.1, r * 1.27, r * 0.98, M.red, 13, (x, y) => (y > 0.34 + x * 0.1 && y < 0.55 + x * 0.1 ? 0.06 : -99));
    const kt = add(add(F.c, F.B, r * 1.34), F.A, -r * 0.3); f.cap(add(kt, F.B, -r * 0.3), add(kt, F.B, r * 0.22), r * 0.3, r * 0.4, M.hair, 14, u => (u < 2 ? M.red * 100 + 10 : 0));
    this.strands(f, this.band, X, 2);
    if (c.shield) { const n = nrm(add(J.fwd, [0.2, 0, 0.5])), p = add(J.hal, n, 0.05 * S), A = vw(n), B = vw(nrm(cross(cross(n, [0, 1, 0]), n))), D = vw(cross(n, nrm(cross(cross(n, [0, 1, 0]), n)))); f.ell(vw(p), A, B, D, 0.03 * S, 0.2 * S, 0.15 * S, M.lace, 33, (x, y, z) => { const q = Math.hypot(y, z); return q > 0.86 ? M.gold * 100 + 10 - 0.1 : q < 0.24 ? M.gold * 100 + 10 : q > 0.5 && q < 0.6 ? 0.14 : 0; }, 3); }
    if (c.weapon === "none") return; if (c.weapon) drawWeapon(f, c.weapon, J.har, J.blade, S); else if (!o.noSword) sword(f, J, S);
  }
}

// ---------------------------------------------------------------- 여진 군사
export const KINDS = { hard: { armor: 1 }, light: {}, chief: { armor: 1, chief: 1 } };
export class Foe {
  constructor(S, kind, weapon, rnd) {
    this.S = S; this.k = KINDS[kind]; this.weapon = weapon; const c = this.k;
    this.cloth = c.armor ? M.gilt : rnd() < 0.55 ? M.hemp : M.furW; this.vest = rnd() < 0.5 ? M.fur : M.leather; this.beard = rnd() < 0.7; this.hat = !c.armor && rnd() < 0.62; this.silk = rnd() < 0.5 ? M.red : M.blue;
    this.skirt = new Skirt(S, c.armor ? { rx: 0.095, rz: 0.11, len: 0.24, flare: 0.4, gap: 1 } : { rx: 0.085, rz: 0.1, len: 0.2, flare: 0.5, gap: 1.05 });
    this.braid = new Strands([{ n: 5, l: 0.04 * S, ph: rnd() * 6, m: M.hair, drag: 0.94, g: 0.9 }, ...(c.armor ? [{ n: 4, l: 0.034 * S, ph: rnd() * 6, m: c.chief ? M.white : M.hair, drag: 0.93, g: 0.6 }] : [])]);
  }
  step(dt, J, X, wind) {
    const S = this.S; this.braid.t += dt; this.skirt.step(dt, J, X, wind); const b = add(add(J.head, J.headF, -0.06 * S), J.headUp, -0.04 * S), t = add(J.head, J.headUp, 0.14 * S);
    this.braid.step(dt, (s, k) => add(k ? t : b, [X, 0, 0]), wind, 1);
  }
  draw(f, J, X, o = {}) {
    const S = this.S, c = this.k, up = vw(J.up), rt = vw(J.right), fw = vw(J.fwd), row = Math.max(4, Math.round(S * 0.046));
    boots(f, J, S, c.armor ? M.fur : M.hemp, M.boot, M.fur);
    if (c.armor) this.skirt.draw(f, J, X, M.gilt, M.leather, row); else this.skirt.draw(f, J, X, this.cloth, this.vest, 99);
    const g = lam(row, 1.6, 0), pat = h => (c.armor ? (x, y, z) => g((1 - y) * h, z * 1.5) : (x, y, z) => (x > 0 && Math.abs(z * 1.2 - (0.45 - y) * 0.8) < 0.13 ? this.vest * 100 + 10 : 0)); // 왼섶
    f.ell(vw(add(J.pel, J.up, 0.085 * S)), fw, up, rt, 0.09 * S, 0.12 * S, 0.104 * S, this.cloth, 21, c.armor ? pat(0.12 * S) : null);
    f.ell(vw(add(J.pel, J.up, 0.215 * S)), fw, up, rt, 0.097 * S, 0.125 * S, 0.122 * S, this.cloth, 21, pat(0.125 * S));
    if (!c.armor) f.ell(vw(add(J.pel, J.up, 0.21 * S)), fw, up, rt, 0.108 * S, 0.13 * S, 0.134 * S, this.vest, 26, (x, y, z) => (x > 0.15 && Math.abs(z) < 0.62 ? -99 : y < -0.7 ? -99 : Math.sin(x * 9 + y * 13 + z * 7) > 0.5 ? 0.08 : -0.03)); // 털 조끼
    f.ell(vw(add(J.pel, J.up, 0.05 * S)), vw(J.hipF), up, vw(J.hipR), 0.103 * S, 0.024 * S, 0.119 * S, M.leather, 22, x => (x > 0.85 ? M.gold * 100 + 10 : 0), 1);
    f.cap(vw(J.neck), vw(J.head), 0.034 * S, 0.034 * S, M.skin, 9); f.cap(vw(add(J.neck, J.up, -0.03 * S)), vw(add(J.neck, J.up, 0.004 * S)), 0.058 * S, 0.046 * S, this.vest, 23, u => (Math.sin(u * 3) > 0 ? 0.06 : 0));
    for (const [s, e, ha, p] of [["shr", "elr", "har", 6], ["shl", "ell", "hal", 8]]) {
      f.cap(vw(J[s]), vw(J[e]), 0.052 * S, 0.046 * S, this.cloth, p, c.armor ? u => (u % row < 1 ? -0.16 : 0) : (u, v) => (Math.sin(u * 0.6 + v) > 0.7 ? -0.1 : 0)); if (c.armor) f.cap(vw(add(J[s], J.up, 0.012 * S)), vw(mix(J[s], J[e], 0.55)), 0.062 * S, 0.066 * S, M.gilt, p, u => (u % row < 1 ? -0.18 : 0.02));
      f.cap(vw(J[e]), vw(J[ha]), 0.044 * S, 0.032 * S, c.armor ? M.leather : this.cloth, p + 1, u => (u % 5 < 1 ? -0.12 : 0)); hand(f, J[ha], S, M.skin, p + 1);
    }
    const F = face(f, J, S, { shave: 1, ring: 1, beard: this.beard ? "hair" : "" }), r = F.r;
    if (c.armor) { // 높은 투구 + 목 드림
      f.ell(add(F.c, F.B, r * 0.28), F.A, F.B, F.C, r * 1.2, r * 1.25, r * 1.1, c.chief ? M.iron : M.gilt, 15, (x, y, z) => (y < -0.02 ? (x < 0.15 && y > -0.95 ? this.vest * 100 + 10 : -99) : y < 0.16 ? M.gold * 100 + 10 - 0.05 : Math.abs(z) < 0.12 ? M.gold * 100 + 10 - 0.08 : 0));
      f.cap(add(F.c, F.B, r * 1.4), add(F.c, F.B, r * 2.1), r * 0.24, r * 0.07, M.gold, 16);
    } else if (this.hat) f.ell(add(F.c, F.B, r * 0.42), F.A, F.B, F.C, r * 1.28, r * 0.95, r * 1.2, M.fur, 15, (x, y, z) => (y < -0.3 ? -99 : Math.sin(x * 11 + z * 9 + y * 6) > 0.3 ? 0.09 : 0)); // 털모자
    for (const s of this.braid.s) if (s.q) for (let i = 0; i < s.n; i++) { const a = s.q[i].p, b = s.q[i + 1].p; f.strip(vw([a[0] - X, a[1], a[2]]), vw([b[0] - X, b[1], b[2]]), i === s.n - 1 ? 1 : 2, i === s.n - 1 ? this.silk : s.m, 40, 0.4, i & 1 ? 0.62 : 0.4, 1); }
    if (!o.noWeapon && this.weapon === "bow") { // 각궁: 왼손에 활, 오른손이 시위
      const h = vw(J.hal), s = J.fwd[0] < 0 ? -1 : 1, at = u => [h[0] + s * (0.035 - 0.1 * u * u + (Math.abs(u) > 0.85 ? 0.03 : 0)) * S, h[1] + u * 0.27 * S, h[2] + 2]; for (let i = -6; i < 6; i++) f.strip(at(i / 6), at((i + 1) / 6), 2, M.wood, 30, 0.45, 0.72);
      const n = vw(J.har), p = [n[0], n[1], n[2] + 3]; f.strip(at(-1), p, 1, M.white, 31, 0.5); f.strip(p, at(1), 1, M.white, 31, 0.5); f.strip(p, [h[0] + s * 0.1 * S, h[1], h[2] + 3], 1, M.wood, 32, 0.6);
    } else if (!o.noWeapon) drawWeapon(f, this.weapon, J.har, J.blade, S);
  }
}
/** 무기: 뿌리 h 에서 d 쪽 */
export function drawWeapon(f, w, h, d, S) {
  const at = k => vw(add(h, d, k * S)), D = nrm(sub(at(1), at(0))), s = [D[1], -D[0], 0], off = (p, k) => [p[0] + s[0] * k, p[1] + s[1] * k, p[2]];
  if (w === "spear") { f.strip(at(-0.42), at(0.7), 2, M.wood, 30, 0.42, 0.7, 2); f.strip(at(0.7), at(0.78), 4, M.steel, 31, 0.5, 0.8, 2.5); f.strip(at(0.78), at(0.85), 3, M.steel, 31, 0.6, 0.9, 2.5); f.strip(at(0.85), at(0.9), 1, M.steel, 31, 0.9, 0.9, 2.5); f.strip(at(0.66), at(0.69), 4, M.red, 32, 0.5, 0.7, 3); }
  else if (w === "axe") { f.strip(at(-0.16), at(0.44), 2, M.wood, 30, 0.42, 0.7, 2); const p = (k, o) => { const q = off(at(k), o); return [q[0], q[1], q[2] + 2.5, 0, 0]; }, n = [0, -0.4, 0.9]; f.tri(p(0.33, 1), p(0.42, 1), p(0.29, 9), n, M.steel, 31); f.tri(p(0.42, 1), p(0.29, 9), p(0.47, 9), n, M.steel, 31); f.strip(p(0.28, 9), p(0.48, 9), 1, M.steel, 31, 0.92, 0.92, 1); }
  else if (w === "mace") { f.strip(at(-0.3), at(0.5), 3, M.wood, 30, 0.4, 0.68, 2); f.cap(at(0.46), at(0.66), 0.042 * S, 0.036 * S, M.iron, 31, (u, v) => (Math.sin(u * 1.5) * Math.sin(v * 6) > 0.3 ? 0.35 : 0), 3); }
  else { f.strip(at(-0.07), at(0.04), 2, M.leather, 30, 0.4, 0.6, 2); f.strip(off(at(0.04), -2.4), off(at(0.04), 2.4), 1, M.gold, 31, 0.8, 0.8, 3); f.strip(at(0.05), at(0.46), 2, M.steel, 32, 0.5, 0.8, 2.4); f.strip(at(0.46), at(0.52), 1, M.steel, 32, 0.85, 0.85, 2.4); }
}
