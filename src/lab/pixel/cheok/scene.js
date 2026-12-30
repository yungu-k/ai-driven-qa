// 장면 — 시간표(script.js)를 돌리며 몸·천·쓰러짐·눈·불꽃·칼 궤적을 찍는다. 같은 씨앗이면 같은 그림(Math.random 안 씀).
import { Fig, Screen, rgb, mix, M } from "./raster.js";
import { solve, v3, clamp, lerp, pose } from "./rig.js";
import { Hero, Foe, drawWeapon, swordPts, view } from "./body.js";
import { makeWorld, rng } from "./world.js";
import { buildScript, heroAt, foeAt } from "./script.js";
import { GLYPHS, GN } from "./glyphs.js";

const { add, sub, len, nrm, cross, dot } = v3, DT = 1 / 60, LANE = 0.5;
const WHITE = rgb("#fff8e6"), AIR = rgb("#8d4a66"), TR = ["#ffffff", "#fff3cf", "#ffd68a", "#ff9d4e", "#d9482f", "#7d1f2f"].map(rgb), BL = ["#c9261f", "#8f1519", "#5a0d18"].map(rgb), SN = ["#fff0dc", "#d9c3d2", "#9d8fbe"].map(rgb), SP = ["#ffffff", "#ffe9a0", "#ffb347", "#e0592c"].map(rgb);

// 쓰러짐: 관절 15개를 막대로 이어 던진다
const PT = ["head", "neck", "pel", "shr", "shl", "elr", "ell", "har", "hal", "hpr", "hpl", "knr", "knl", "anr", "anl"];
const ST = [["neck", "pel"], ["shr", "shl"], ["neck", "shr"], ["neck", "shl"], ["pel", "shr"], ["pel", "shl"], ["hpr", "hpl"], ["pel", "hpr"], ["pel", "hpl"], ["shr", "hpr"], ["shl", "hpl"], ["shr", "hpl"], ["shl", "hpr"], ["shr", "elr"], ["elr", "har"], ["shl", "ell"], ["ell", "hal"], ["hpr", "knr"], ["knr", "anr"], ["hpl", "knl"], ["knl", "anl"], ["head", "neck"]];
const MIN = [["head", "pel", 0.37], ["head", "shr", 0.13], ["head", "shl", 0.13], ["shr", "anr", 0.42], ["shl", "anl", 0.42], ["knr", "knl", 0.07], ["anr", "anl", 0.09], ["neck", "knr", 0.3], ["neck", "knl", 0.3], ["har", "pel", 0.1], ["hal", "pel", 0.1], ["hpr", "anr", 0.2], ["hpl", "anl", 0.2]];
class Rag {
  constructor(J, J0, X, S, imp, dt) {
    this.S = S; this.q = {}; this.rest = 0; const v = add([0, 0, 0], imp, S);
    for (const k of PT) { const p = [J[k][0] + X, Math.max(J[k][1], 2), J[k][2]], h = J[k][1] / S, w = 0.35 + h * 0.95, b = J0 ? [(J[k][0] - J0[k][0]) / dt, (J[k][1] - J0[k][1]) / dt, 0] : [0, 0, 0]; this.q[k] = { p, o: [p[0] - (v[0] * w + clamp(b[0], -160, 160) * 0.2) * DT, p[1] - (v[1] * (0.5 + h * 0.6) + clamp(b[1], -90, 90) * 0.2) * DT, p[2] - v[2] * w * DT] }; }
    this.st = ST.map(([a, b]) => [a, b, len(sub(J[a], J[b]))]); this.mn = MIN.map(([a, b, l]) => [a, b, l * S]);
  }
  step() {
    if (this.rest > 40) return; const q = this.q, S = this.S; let mv = 0;
    for (const k of PT) { const e = q[k], g = e.p[1] < 0.05 * S, fr = g ? 0.72 : 0.992, x = e.p, n = [x[0] + (x[0] - e.o[0]) * fr, x[1] + (x[1] - e.o[1]) * (g ? 0.7 : 0.995) - 9.2 * S * DT * DT, x[2] + (x[2] - e.o[2]) * fr]; e.o = x; e.p = n; mv += Math.abs(n[0] - x[0]) + Math.abs(n[1] - x[1]); }
    for (let i = 0; i < 9; i++) {
      for (const [a, b, l] of this.st) { const A = q[a], B = q[b], d = sub(B.p, A.p), D = len(d) || 1, m = (D - l) / D / 2; A.p = add(A.p, d, m); B.p = add(B.p, d, -m); }
      for (const [a, b, l] of this.mn) { const A = q[a], B = q[b], d = sub(B.p, A.p), D = len(d) || 1; if (D < l) { const m = (D - l) / D / 2; A.p = add(A.p, d, m); B.p = add(B.p, d, -m); } }
      for (const k of PT) { const f = (k === "pel" ? 0.075 : k === "neck" || k === "shr" || k === "shl" ? 0.06 : k === "head" ? 0.055 : 0.03) * S; if (q[k].p[1] < f) q[k].p[1] = f; }
    }
    this.rest = mv < 1.4 ? this.rest + 1 : 0;
  }
  joints(X) { // 점 → 살 붙일 틀
    const J = {}, S = this.S; for (const k of PT) J[k] = [this.q[k].p[0] - X, this.q[k].p[1], this.q[k].p[2]];
    J.up = nrm(sub(J.neck, J.pel)); let r = sub(J.shr, J.shl); r = nrm(sub(r, add([0, 0, 0], J.up, dot(r, J.up)))); J.right = r; J.fwd = cross(J.up, r); let h = sub(J.hpr, J.hpl); h = nrm(sub(h, add([0, 0, 0], J.up, dot(h, J.up)))); J.hipR = h; J.hipF = cross(J.up, h);
    J.headUp = nrm(sub(J.head, J.neck)); let f = sub(J.fwd, add([0, 0, 0], J.headUp, dot(J.fwd, J.headUp))); J.headF = nrm(f); J.chest = add(J.pel, J.up, 0.235 * S);
    for (const [t, a, k] of [["tor", "anr", "knr"], ["tol", "anl", "knl"]]) { const s = nrm(sub(J[a], J[k])); J[t] = add(J[a], nrm(sub(J.hipF, add([0, 0, 0], s, dot(J.hipF, s) * 0.8))), 0.075 * S); J[t][1] = Math.max(J[t][1], 1.5); }
    J.blade = [1, 0, 0]; return J;
  }
}

/** 그림만 남긴 작은 판(가만히 있는 무리·이미 누운 적) */
const bake = f => { const w = f.x1 - f.x0 + 1, h = f.y1 - f.y0 + 1, c = new Uint32Array(w * h), m = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const o = (y + f.y0) * f.w + f.x0; c.set(f.c.subarray(o, o + w), y * w); m.set(f.m.subarray(o, o + w), y * w); } return { w, h, c, m, ox: f.ox - f.x0, oy: f.oy - f.y0, x0: 0, y0: 0, x1: w - 1, y1: h - 1 }; };

export const paint = "#b98d9f"; // 눈보라 빛 = 첫 칠
const GUST = rgb(paint);
/** o.onEvent(e) = 소리 신호(sound.ts 의 CheokEvent). 그림은 이것 없이도 똑같다 */
export function createScene(W, H, o = {}) {
  const S = Math.round(clamp(Math.min(H * 0.31, W * 0.42), 58, 170)), GY = Math.round(H * (H > W ? 0.8 : 0.82)), k = S / 108, R = rng(o.seed ?? 1108);
  const sc = new Screen(W, H), world = makeWorld(W, H, S, GY), script = buildScript(), wind = [-430 * k, 24, 60];
  const FW = Math.round(3.1 * S), FH = Math.round(2.35 * S), mk = () => new Fig(FW, FH, FW >> 1, Math.round(1.98 * S));
  const lead = W > H ? 0.34 : 0.2; // 화면에서 주인공 자리
  // 언덕에 늘어선 여진 군사(멀리): 자세 몇 가지를 미리 구워 둔다
  const crowdS = Math.round(S * 0.62), poses = [], tmp = mk();
  const bakeOne = (B, P, dir, s, t = 70, n = 1) => { const J = solve(P, s, dir); for (let i = 0; i < t; i++) B.step(DT, J, 0, wind); return Array.from({ length: n }, () => { for (let i = 0; i < 7; i++) B.step(DT, J, 0, wind); tmp.clear(); B.draw(tmp, J, 0); tmp.resolve({ rim: 1 }); return bake(tmp); }); };
  for (let i = 0; i < 7; i++) { const w = ["spear", "saber", "spear", "axe", "spear", "bow", "saber"][i], kd = i % 3 === 0 ? "hard" : "light", P = { ...foeAt({ weapon: w, th: 99, D: 1, hx: i, side: 1, atk: "over" }, i).P, ...(w === "spear" ? { two: 0, off: [0.1, -0.2, -0.12], hand: [0.14, -0.06 + 0.02 * i, 0.12], blade: [0.05 + 0.05 * i, 0.98, 0.05] } : {}) }; poses.push([-1, 1].map(d => [P, { ...P, p: [0, 0.47, 0], hand: add(P.hand, [0.02, 0.12, 0]) }].map(Q => bakeOne(new Foe(crowdS, kd, w, R), Q, d, crowdS, 50, 1)[0]))); }
  const endX = script.endX * S, crowd = []; for (let x = -2.5 * S; x < endX + 3.4 * S;) { x += (0.3 + R() * 0.75) * S; if (x > endX - 0.3 * S) break; crowd.push({ x, z: -(0.46 + R() * 0.12), p: (R() * 7) | 0, ph: R() * 6, flag: crowd.length % 5 === 2 ? 1 + (crowd.length % 2) : 0 }); }
  // 에워싸였던 고려군: 윤관(자색 전포·흰 수염)과 군사들
  const AP = pose({ p: [0, 0.48, 0], lean: 0.03, yaw: 0.5, two: 0, hand: [0.1, -0.06, 0.13], blade: [0.12, 0.99, 0], off: [0.17, -0.1, -0.08] }), UP = { ...AP, hand: [0.1, 0.2, 0.12], lean: -0.05, nod: -0.12 }, allies = [];
  const al = [[0.98, -0.34, "blue", "spear", 0], [0.5, -0.05, "purple", "none", 0], [1.3, -0.2, "blue", "spear", 1], [1.68, -0.36, "green", "spear", 0], [2.02, -0.16, "blue", "spear", 1], [2.4, -0.32, "blue", "spear", 0], [2.78, -0.2, "green", "spear", 1]];
  for (const [x, z, c, w, sh] of al) { const s = Math.round(S * 0.92), B = new Hero(s, { cloth: M[c], armor: M.iron, trim: c === "purple" ? M.gold : M.leather, rib: c === "purple" ? 10 : 0, beard: c === "purple" ? "white" : "hair", long: 1.9, weapon: w, shield: sh }); const p = c === "purple" ? { ...AP, blade: [0.3, -0.9, 0.2], hand: [-0.03, -0.26, 0.15] } : AP; allies.push({ x: endX + x * S, z, a: bakeOne(B, p, -1, s, 70, 4), b: bakeOne(B, c === "purple" ? { ...p, lean: 0.16, nod: 0.12, off: [0.25, -0.08, -0.05], hand: [0.22, -0.1, 0.09], blade: [-0.2, -0.95, 0.2] } : UP, -1, s, 30, 4) }); }

  let t, drama, freeze, slow, cam, shake, tick, evI, hero, hx, hJ, figs, fi, ghosts, foes, parts, decals, sticks, arrows, flashes, gust, title, chill, lightUp, still, beat, bt, walk;
  const emit = (k, X, e) => o.onEvent?.({ k, x: clamp((X - cam) / W), s: slow, ...e });
  const flakes = Array.from({ length: Math.round((W * H) / 620) }, () => ({ x: R() * W, y: R() * H, z: R(), p: R() * 6 }));
  function reset() {
    t = 0; drama = 0; freeze = 0; slow = 1; shake = 0; tick = 0; evI = 0; hero = new Hero(S); figs = figs ?? [mk(), mk(), mk()]; fi = 0; ghosts = []; parts = []; decals = []; sticks = []; arrows = []; flashes = []; gust = 1; title = 0; chill = 0; lightUp = 0; still = 0; R.s = 0; beat = 0; bt = 0; walk = 0;
    const h = heroAt(script, 0); hx = h.x * S; hJ = solve(h.P, S); for (let i = 0; i < 60; i++) hero.step(DT, hJ, hx, wind); cam = hx - W * lead;
    foes = script.foes.map(f => ({ ...f, S: S * (f.kind === "chief" ? 1.1 : 0.94 + R() * 0.05), live: 1, fig: null, body: null }));
    skinHero(); emit("start", hx);
  }
  const skinHero = () => { fi = (fi + 1) % 3; const f = figs[fi]; f.clear(); hero.draw(f, hJ, hx); f.resolve(); f.X = hx; };
  const P = (type, x, y, z, vx, vy, vz, life, s = 1, c = 0) => { if (parts.length < 900) parts.push({ type, x, y, z, vx, vy, vz, l: life, m: life, s, c }); };
  const puff = (x, z, n, pw, dir = 0) => { for (let i = 0; i < n; i++) { const a = R() * Math.PI; P("snow", x + (R() - 0.5) * 9 * k, 1 + R() * 3, z, (Math.cos(a) * pw + dir * pw * 0.7) * k * (0.4 + R()), Math.sin(a) * pw * k * (0.35 + R() * 0.8), (R() - 0.3) * 20, 0.35 + R() * 0.55, 1 + R() * 3.2 * k); } };
  const spark = (x, y, z, n) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, v = (70 + R() * 240) * k; P("spark", x, y, z, Math.cos(a) * v, Math.sin(a) * v + 40 * k, 0, 0.14 + R() * 0.26, 1); } };

  function hit(f) {
    const g = foeAt(f, f.th), J = solve(g.P, f.S, -f.side), X = g.x * S, p = foeAt(f, f.th - 0.04), J0 = solve(p.P, f.S, -f.side);
    f.live = 0; f.X = X; f.rag = new Rag(J, J0, X, f.S, f.imp, 0.04); f.flash = 3; freeze = f.stop; shake = Math.max(shake, f.stop > 0.1 ? 4.5 : 3); emit("hit", X, { kind: f.kind, last: !!f.last }); if (f.last) slow = 0.2;
    const c = add(J.chest, [X, 0, 0]), dir = Math.sign(f.imp[0]) || 1; f.gash = f.cut;
    for (let i = 0; i < (f.last ? 46 : 26); i++) { const a = f.cut + (R() - 0.5) * 0.9, v = (60 + R() * R() * 330) * k; P("blood", c[0], c[1] + (R() - 0.4) * 14 * k, f.z * S, Math.cos(a) * v * dir, Math.sin(a) * v + 70 * k, (R() - 0.35) * 70 * k, 0.5 + R() * 0.7, R() < 0.35 ? 2 : 1); }
    if (f.kind !== "light") spark(c[0], c[1], f.z * S, 12); puff(X, f.z * S, 10, 60, dir); flashes.push({ x: c[0], y: c[1], z: f.z * S, a: f.cut, l: 0.13 });
    sticks.push({ w: f.weapon, S: f.S, x: J.har[0] + X, y: J.har[1], z: f.z * S, vx: (f.imp[0] * 0.6 + (R() - 0.5)) * S, vy: (1.7 + R() * 1.4) * S, a: Math.atan2(J.blade[1], J.blade[0]), va: (R() < 0.5 ? -1 : 1) * (7 + R() * 9) });
  }
  const FIRE = {
    draw() {}, step() {}, duel() { beat = 2; bt = -26; },
    shout() { beat = 1; bt = -66; title = 0.001; shake = 4; for (let i = 0; i < 70; i++) { const a = (i / 70) * 6.283, v = (150 + R() * 110) * k; P("snow", hx + Math.cos(a) * 14 * k, 2 + R() * 4, Math.sin(a) * 10 * k, Math.cos(a) * v, (14 + R() * 46) * k, Math.sin(a) * v * 0.5, 0.5 + R() * 0.5, 1.5 + R() * 3 * k); } for (let i = 0; i < 16; i++) P("breath", hx + 0.16 * S, 0.84 * S, 0, (90 + R() * 80) * k, (R() - 0.3) * 24 * k, 0, 0.5 + R() * 0.6, 2 + R() * 3); },
    clash(e) { const y = e.h * S, q = swordPts(solve(heroAt(script, e.t).P, S), S), x = hx + lerp(q.g[0], q.t[0], clamp((y - q.g[1]) / (q.t[1] - q.g[1] || 1), 0.15, 0.95)); spark(x, y, 0, 22); freeze = 0.05; shake = 2.5; flashes.push({ x, y, z: 0, a: 0, l: 0.09, star: 1 }); puff(hx - 0.1 * S, 0, 6, 40, -1); },
    arrow(e) { const x = hx + e.dx * S, y = e.h * S; spark(x, y, 0, 12); freeze = 0.03; shake = 1.5; flashes.push({ x, y, z: 0, a: 0, l: 0.07, star: 1 }); arrows = arrows.filter(a => !a.in || a.t1 > drama + 0.02); sticks.push({ w: "arrow", S, x, y, z: 0, vx: (0.4 - R()) * 2 * S, vy: (1.8 + R()) * S, a: R() * 6, va: 18 + R() * 14 }); },
    jump() { puff(hx, 0, 16, 80); }, slam(e) { shake = 6; puff(hx + e.dx * S, 0, 46, 170); freeze = Math.max(freeze, 0.06); },
    slow() { slow = 0.55; beat = 0; }, still() { slow = 1; }, flick() { for (let i = 0; i < 12; i++) P("blood", hx + 0.45 * S, 0.3 * S, 4, (60 + R() * 130) * k, (-20 + R() * 40) * k, 20 * R(), 0.6, 1); },
    cheer() { lightUp = 1; }, gust() { gust = -1; },
  };

  function step() { // 1/60 초
    tick++; t += DT; bt++; if (beat && bt >= 0 && bt % (beat === 1 ? 12 : 54) === 0) emit("beat", cam + W / 2, { n: (bt / 12) % 8, heavy: beat === 2 }); // 북은 멈칫에도 안 끊긴다
    const adv = freeze > 0 ? 0 : DT * slow; freeze = Math.max(0, freeze - DT); const pd = freeze > 0 ? DT * 0.12 : DT * Math.max(slow, 0.3), D0 = drama; drama += adv;
    if (adv) {
      while (evI < script.ev.length && script.ev[evI].t <= drama) { const e = script.ev[evI++]; hx = heroAt(script, e.t).x * S; FIRE[e.k](e); emit(e.k, hx + (e.dx ?? 0) * S); }
      const h = heroAt(script, drama), nx = h.x * S, run = Math.abs(nx - hx) / DT > 2.2 * S; if (run && (walk += Math.abs(nx - hx)) > 0.575 * S) { walk = 0; emit("step", nx); } hx = nx;
      for (const c of script.cuts) if (c.t0 > D0 && c.t0 <= drama) emit("swing", hx + 0.4 * S, { thin: !!c.thin, long: c.t1 - c.t0 > 0.4 }); hJ = solve(h.P, S); hero.step(adv, hJ, hx, wind);
      if (run && tick % 7 === 0) puff(hx - 0.1 * S, 0, 4, 46, -1);
      for (const e of script.ev) if (e.k === "arrow" && e.t - 0.34 > D0 && e.t - 0.34 <= drama) { arrows.push({ in: 1, t0: e.t - 0.34, t1: e.t, x: (e.x + e.dx) * S, y: e.h * S }); emit("whiz", cam + W); }
      arrows = arrows.filter(a => a.t1 > drama);
      for (const f of foes) { if (f.live && drama >= f.th) hit(f); if (f.rag) { f.rag.step(); if (!f.thud && f.rag.q.neck.p[1] < 0.13 * S) { f.thud = 1; emit("fall", f.rag.q.neck.p[0], { kind: f.kind }); } } }
      if (drama >= script.end) { reset(); return; }
      if ((tick & 1) === 0 || freeze > 0 || script.cuts.some(c => drama >= c.t0 && drama <= c.t1 + 0.03)) { skinHero(); if (run && (tick & 7) < 2) ghosts.push({ s: bake(figs[fi]), x: hx, l: 0.16 }); }
    }
    ghosts = ghosts.filter(g => (g.l -= pd) > 0); flashes = flashes.filter(f => (f.l -= DT) > 0);
    for (const f of foes) { // 보이는 적만 살을 붙인다
      const X = f.live ? foeAt(f, drama).x * S : f.rag.q.pel.p[0]; f.sx = X - cam; f.on = f.sx > -0.9 * S && f.sx < W + 0.9 * S && !(f.live && f.side < 0 && foeAt(f, drama).idle); if (!f.on || f.still) continue; f.body = f.body ?? new Foe(f.S, f.kind, f.weapon, R); f.fig = f.fig ?? mk();
      const upd = f.flash === 3 || (tick + (f.th * 60 | 0)) % (f.live ? 2 : 2) === 0; if (!adv && f.flash !== 3) continue;
      let J; if (f.live) { const g = foeAt(f, drama); f.X = g.x * S; J = solve(g.P, f.S, -f.side); } else { f.X = X; J = f.rag.joints(X); }
      f.body.step(adv || DT * 0.2, J, f.X, wind); if (upd || !f.fig.X) { f.fig.clear(); f.body.draw(f.fig, J, f.X, { noWeapon: !f.live }); if (!f.live) gash(f, J); f.fig.resolve(); f.fig.X = f.X; }
      if (!f.live && f.rag.rest > 40) { f.still = bake(f.fig); f.still.X = f.fig.X; f.fig = null; }
    }
    const nd = []; for (const p of parts) { p.l -= pd; if (p.l <= 0) continue; const g = p.type === "blood" ? 560 : p.type === "snow" ? 170 : p.type === "spark" ? 300 : -8, dr = p.type === "snow" || p.type === "breath" ? 0.95 : 0.99; p.vy -= g * k * pd; p.vx = p.vx * dr + (p.type === "snow" || p.type === "breath" ? wind[0] * 0.35 * pd : 0); p.vy *= dr; p.x += p.vx * pd; p.y += p.vy * pd; p.z += p.vz * pd; if (p.y < 0) { if (p.type === "blood") { if (decals.length < 700) decals.push({ x: p.x, z: p.z, s: p.s + (R() < 0.25 ? 1 : 0), c: (R() * 3) | 0 }); continue; } p.y = 0; p.vy *= -0.2; } nd.push(p); } parts = nd;
    for (const s of sticks) if (!s.dead) { s.vy -= 9.2 * S * pd; s.x += s.vx * pd; s.y += s.vy * pd; s.a += s.va * pd; if (s.y < 0.02 * S && s.vy < 0) { s.y = 0.02 * S; s.dead = 1; emit("drop", s.x, { w: s.w }); s.a = s.w === "axe" || s.w === "mace" || R() < 0.45 ? (R() < 0.5 ? 0.1 : 3.05) : -1.1 - R() * 0.9; if (s.a < -1) s.y = 0.3 * S * (s.w === "spear" ? 2.4 : s.w === "arrow" ? 0.5 : 1.3); puff(s.x, s.z, 5, 40); s.f = 0; } }
    const tx = hx - W * lead - (still ? 0 : 0); cam += (tx - cam) * (1 - Math.exp(-DT * 6.5)); shake *= 0.86; if (title) title += DT; if (gust > 0) gust = Math.max(0, gust - DT / 1.5); else if (gust < 0) { gust = Math.max(-2.6, gust - DT); }
    for (const f of flakes) { const v = 0.35 + f.z; f.x -= (46 + 60 * v) * v * k * DT * 1.5; f.y += (22 + 34 * v) * k * DT * 1.3 + Math.sin(t * 2 + f.p) * 0.12; if (f.x < 0) f.x += W; if (f.y > H) { f.y -= H; f.x = R() * W; } }
  }
  function gash(f, J) { const c = view(add(J.chest, [0, 0, 0])), a = f.gash, n = 0.13 * f.S; f.fig.strip([c[0] - Math.cos(a) * n, c[1] + Math.sin(a) * n, c[2]], [c[0] + Math.cos(a) * n, c[1] - Math.sin(a) * n, c[2]], 2, M.blood, 50, 0.7, 0.5, 0.11 * f.S); }

  // ---------------------------------------------------------------- 그리기
  const sx = x => x - camI, sy = (y, z) => GY - y * 0.98 + z * LANE; let camI = 0, oy = 0;
  function trail(back) { // 칼 궤적: 지나간 날을 촘촘히 되짚어 초승달로
    for (const c of script.cuts) { if (drama < c.t0 || drama > c.t1 + 0.13) continue; const T1 = Math.min(drama, c.t1), T0 = Math.max(c.t0, drama - 0.125); if (T1 <= T0) continue; const n = Math.ceil((T1 - T0) * 420); let pg, pt, pz;
      for (let i = 0; i <= n; i++) { const tt = lerp(T0, T1, i / n), h = heroAt(script, tt), J = solve(h.P, S), q = swordPts(J, S), g = view(add(q.g, sub(q.t, q.g), c.thin ? 0.72 : 0.34)), e = view(add(q.g, sub(q.t, q.g), 1.03)), X = h.x * S - camI, a = [g[0] + X, g[1] + GY + oy], b = [e[0] + X, e[1] + GY + oy], age = (drama - tt) / 0.125, zz = e[2] < -0.12 * S;
        if (pg && zz === back && Math.hypot(b[0] - pt[0], b[1] - pt[1]) > 0.35) { const L = Math.max(1, Math.ceil(2 * Math.hypot(b[0] - a[0], b[1] - a[1]))), w = (1 - age) * clamp((tt - c.t0) / 0.035 + 0.1); const Q = Math.max(1, Math.ceil(2.1 * Math.hypot(b[0] - pt[0], b[1] - pt[1]))); for (let m = 0; m <= Q; m++) { const u = m / Q, ax = lerp(pg[0], a[0], u), ay = lerp(pg[1], a[1], u), bx = lerp(pt[0], b[0], u), by = lerp(pt[1], b[1], u); for (let r = 0; r <= L; r++) { const v = r / L; if (v < 1 - w * 0.98) continue; const s = (1 - v) * 4.2 + age * 3.1; if (s > 5.4) continue; sc.set(lerp(ax, bx, v), lerp(ay, by, v), TR[Math.min(5, s | 0)]); } } }
        pg = a; pt = b; } }
  }
  function part(p) {
    const x = sx(p.x), y = sy(p.y, p.z) + oy, a = p.l / p.m; if (x < -4 || x > W + 4) return;
    if (p.type === "blood") { const c = BL[a > 0.6 ? 0 : 1]; sc.set(x, y, c); if (p.s > 1) { sc.set(x + 1, y, c); sc.set(x, y + 1, BL[1]); sc.set(x + 1, y + 1, BL[2]); } else sc.set(x - p.vx * 0.008, y + p.vy * 0.008, BL[1]); }
    else if (p.type === "spark") { const c = SP[Math.min(3, ((1 - a) * 4) | 0)]; for (let i = 0; i < 3; i++) sc.set(x - p.vx * 0.006 * i, y + p.vy * 0.006 * i, i ? SP[Math.min(3, (((1 - a) * 4) | 0) + 1)] : c); }
    else { const r = p.s * (p.type === "breath" ? 1.4 - a * 0.7 : 0.5 + a * 0.7), c = p.type === "breath" ? SN[1] : SN[a > 0.55 ? 0 : a > 0.25 ? 1 : 2], q = Math.ceil(r); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= r * r && (a > 0.4 || ((x | 0) + i + (y | 0) + j) & 1)) sc.set(x + i, y + j, j > r * 0.35 ? SN[2] : c); }
  }
  const stickF = mk();
  function stick(s) { const x = sx(s.x); if (x < -S || x > W + S) return; if (s.w === "arrow" || !s.w) { const c = Math.cos(s.a), n = Math.sin(s.a), l = 0.15 * S; for (let i = -l; i < l; i++) sc.set(x + c * i, sy(s.y, s.z) - n * i + oy, i < -l * 0.55 ? SN[0] : rgb("#4a2f3a")); return; } if (!s.f) { stickF.clear(); drawWeapon(stickF, s.w, [0, 0, 0], [Math.cos(s.a), Math.sin(s.a), 0], s.S); stickF.resolve(); if (s.dead) s.f = bake(stickF); } sc.fig(s.f || stickF, x, sy(s.y, s.z) + oy); }
  function render() {
    oy = Math.round(Math.sin(tick * 2.4) * shake * 0.55 * k); camI = Math.round(cam + Math.cos(tick * 3.1) * shake * k * 0.8);
    world.back(sc, camI); world.mid(sc, camI); world.ground(sc, camI);
    for (const c of crowd) { const x = sx(c.x), far = Math.abs(c.x - hx) / S; if (x < -S || x > W + S) continue; const back = lightUp ? Math.min(1, (drama - (script.end - 6)) * 0.35) : 0, s = poses[c.p][c.x > hx ? 0 : 1][Math.sin(t * 3 + c.ph) > 0.55 && !lightUp ? 1 : 0]; if (back >= 1) continue; const Y = sy(0, c.z * S) + oy; if (c.flag) flag(x + 0.12 * S, Y, c, back); sc.shadow(s, x, Y, world.hz); sc.fig(s, x + (c.x > hx ? 1 : -1) * back * back * 3 * S, Y - Math.abs(Math.sin(t * 9 + c.ph)) * (back ? 3 : 0), { tint: [AIR, 0.5 + (far > 2.4 ? 0.06 : 0)] }); }
    const AF = (t * 7) | 0; for (const a of allies.slice().sort((p, q) => p.z - q.z)) { const x = sx(a.x); if (x < W + S) { const s = (lightUp ? a.b : a.a)[(AF + ((a.x * 7) | 0)) & 3], Y = sy(0, a.z * S) + oy; sc.shadow(s, x, Y, world.hz); sc.fig(s, x, Y - (lightUp && a.z < -0.1 ? Math.abs(Math.sin(t * 5 + a.x)) * 3 * k : 0), { tint: [AIR, 0.1] }); } }
    for (const d of decals) { const x = sx(d.x), y = sy(0, d.z) + oy; for (let i = 0; i < d.s + 1; i++) sc.set(x + i, y, BL[d.c]); if (d.s > 1) sc.set(x + 1, y + 1, BL[2]); }
    // 바닥 그림자 → 누운 적 → 선 적·주인공(앞뒤 순)
    const vis = foes.filter(f => f.on && (f.still || f.fig)); for (const f of vis) { const g = f.still || f.fig; sc.shadow(g, sx(g.X ?? f.X), sy(0, f.z * S) + oy, world.hz); } sc.shadow(figs[fi], sx(figs[fi].X), GY + oy, world.hz);
    for (const s of sticks) if (s.dead) stick(s);
    const list = vis.map(f => ({ z: f.live ? f.z : f.z - 0.4 * (f.rag.q.pel.p[1] < 0.2 * S ? 1 : 0), f })); list.push({ z: 0.001, h: 1 }); list.sort((a, b) => a.z - b.z);
    for (const e of list) if (e.h) { for (const g of ghosts) sc.fig(g.s, sx(g.x), GY + oy, { tint: [GHOST, 1], alpha: 0.42 * (g.l / 0.16) }); trail(true); sc.fig(figs[fi], sx(figs[fi].X), GY + oy); trail(false); } else { const f = e.f, g = f.still || f.fig; sc.fig(g, sx(g.X), sy(0, f.z * S) + oy, { flash: f.flash > 0 && freeze > 0 ? (f.flash === 3 ? WHITE : 0) : 0 }); if (f.flash > 0 && (tick & 3) === 0) f.flash--; }
    for (const s of sticks) if (!s.dead) stick(s);
    for (const a of arrows) { const u = clamp((drama - a.t0) / (a.t1 - a.t0)), x = sx(lerp(a.x + 3.1 * S, a.x, u)), y = GY - lerp(a.y + 0.22 * S, a.y, u) + oy; for (let i = 0; i < 1.5 * S; i++) { const Y = y - i * 0.07; if (i < 0.34 * S) { sc.set(x + i, Y, i < 4 ? WHITE : i > 0.26 * S ? SN[0] : rgb("#2a1622")); if (i < 3 || i > 0.26 * S) sc.set(x + i, Y + 1, SN[1]); } else if ((i + tick) % 7 < 5) sc.add(x + i, Y, 70 * (1 - i / (1.5 * S)), 52 * (1 - i / (1.5 * S)), 46 * (1 - i / (1.5 * S))); } }
    for (const p of parts) part(p);
    for (const f of flashes) { const x = sx(f.x), y = sy(f.y, f.z) + oy, a = f.l / 0.13, L = (f.star ? 0.2 : 0.5) * S * (0.5 + a * 0.6); for (const [an, l] of f.star ? [[0, 1], [1.57, 1], [0.78, 0.5], [2.36, 0.5]] : [[f.a, 1], [f.a + 1.57, 0.2]]) for (let i = -L * l; i <= L * l; i++) { const w = (1 - Math.abs(i) / (L * l)) * 2.6 * a; for (let j = -w; j <= w; j++) sc.set(x + Math.cos(an) * i - Math.sin(an) * j, y - Math.sin(an) * i - Math.cos(an) * j, Math.abs(j) < w * 0.5 ? WHITE : TR[2]); } }
    world.fore(sc, camI);
    // 눈: 멀리 1칸, 가까이 2칸 / 땅을 스치는 눈바람
    for (const f of flakes) { const c = f.z > 0.7 ? SN[0] : f.z > 0.35 ? SN[1] : SN[2]; sc.set(f.x, f.y, c); if (f.z > 0.82) { sc.set(f.x + 1, f.y, c); sc.set(f.x, f.y + 1, SN[1]); } }
    for (let i = 0; i < 9; i++) { const p = (t * (0.5 + i * 0.07) + i * 0.37) % 1, y = GY + (((i * 37) % 23) - 5) * 1.6 * k, x = W * 1.2 - p * W * 1.5, l = (26 + ((i * 13) % 30)) * k; for (let j = 0; j < l; j++) if ((j + i) % 5) sc.add(x + j, y + Math.sin((x + j) * 0.05 + i) * 2, 34, 26, 34); }
    if (title) drawTitle(); const g = gust > 0 ? gust : gust < 0 ? clamp((-gust - 1) / 1.35) : 0; if (g > 0) white(g);
    return sc.px;
  }
  const FL = [["#2a1830", "#43253c", "#7a3f45"], ["#8f8198", "#b9a3ac", "#e8bfa4"]].map(a => a.map(c => mix(rgb(c), AIR, 0.34))), POLE = mix(rgb("#1c1220"), AIR, 0.35);
  function flag(x, y, c, back) { // 열 사람마다 깃발 하나(什長執旗)
    if (back) return; const h = 1.08 * S, w = 0.42 * S, C = FL[c.flag - 1]; for (let j = 0; j < h; j++) { sc.set(x, y - j, POLE); if (j > h * 0.4) sc.set(x + 1, y - j, POLE); }
    for (let i = 0; i < w; i++) { // 제비꼬리로 갈라진 기 — 주름이 비스듬히 흐르고 가장자리에 밝은 테
      const u = i / w, dy = Math.sin(t * 6.5 - u * 7.5 + c.ph) * 5.5 * k * Math.sqrt(u) * (0.35 + u) + u * u * 9 * k, hh = Math.round(0.27 * S * (1 - u * 0.3)), X = Math.round(x - i * 0.94);
      for (let j = 0; j < hh; j++) { const v = (j + 0.5) / hh, cut = (u - 0.52) / 0.48 * 0.5, d = Math.abs(v - 0.5); if (d < cut) continue;
        const sl = Math.cos(t * 6.5 - u * 7.5 + c.ph - v * 1.3) * (0.4 + u * 0.8) + (((X & 1) ^ ((y + j) & 1)) - 0.5) * 0.22, edge = j < 2 || j >= hh - 2 || d < cut + 0.07; sc.set(X, y - h + dy + j + 1, C[edge ? (sl > -0.1 ? 2 : 1) : sl > 0.62 ? 2 : sl > -0.05 ? 1 : 0]); } }
  }
  function drawTitle() { // 大呼突陣 — 세로 넉 자, 붓 먹빛 대신 석양 흰빛
    const T = title; if (T > 2.3) { title = 0; return; } TM.length = 0; const s = Math.max(1, Math.round(k * 1.1)), x0 = Math.round(W > H ? W * lead - 0.95 * S : W - (GN + 12) * s), y0 = Math.round(W > H ? Math.max(10, GY - 1.62 * S - 0) : H * 0.13);
    for (let g = 0; g < 4; g++) { const u = T - g * 0.075; if (u < 0) continue; const j = u < 0.1 ? Math.round((1 - u / 0.1) * 7) : 0, out = clamp((T - 1.75) / 0.5); for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) if (((GLYPHS[g][y] >> (GN - 1 - x)) | (GLYPHS[g][y] >> (GN - x)) | ((GLYPHS[g][y - 1] ?? 0) >> (GN - 1 - x))) & 1) { if (((x * 7 + y * 13 + g * 5) % 17) / 17 < out) continue; for (let q = 0; q < s; q++) for (let r = 0; r < s; r++) { const X = x0 + x * s + q - j, Y = y0 + g * (GN + 3) * s + y * s + r; sc.set(X, Y, u < 0.14 ? WHITE : TITLE_L); TM.push(X, Y); } } }
    const lit = new Set(); for (let i = 0; i < TM.length; i += 2) lit.add(TM[i] * 4096 + TM[i + 1]); for (let i = 0; i < TM.length; i += 2) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [2, 2]]) if (!lit.has((TM[i] + dx) * 4096 + TM[i + 1] + dy)) sc.set(TM[i] + dx, TM[i + 1] + dy, TITLE_D);
  }
  const GHOST = rgb("#e2513a"), TM = [], TITLE_D = rgb("#2a0a18"), TITLE_L = rgb("#fff0cf");
  function white(g) { const c = GUST, px = sc.px; for (let y = 0; y < H; y++) { const w = g * 1.75 - 0.4 + 0.22 * Math.sin(y * 0.045 + t * 3) + 0.12 * Math.sin(y * 0.16 - t * 7); for (let x = 0; x < W; x++) { const v = w + (1 - x / W) * 0.25 * (gust > 0 ? 1 : -1) + (((x * 3 + y * 5 + ((t * 420) | 0)) % 13) / 13 - 0.5) * 0.1; if (v <= 0) continue; const o = y * W + x, q = v >= 1 ? 1 : (((v * 5) | 0) + 1) / 6; px[o] = mix(px[o], c, q); } } }
  reset();
  return { W, H, S, step, render, get t() { return t; }, get drama() { return drama; }, end: script.end, script, probe: () => ({ t, drama, hx, cam, live: foes.filter(f => f.live).length, down: foes.filter(f => !f.live).length, parts: parts.length, decals: decals.length, S }), px: sc.px };
}
