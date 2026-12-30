// 안무 — 화산 검수 셋(A 대사형 · B 은발 · C 막내)이 저마다 줄 하나씩, 같은 시계로 움직인다. 길이 = 키(S) 배수, 시각 = 초.
import { blend, pose, clamp, lerp } from "../cheok/rig.js";
import { runPose, foeAt as foeBase } from "../cheok/script.js";

const EASE = { io: t => t * t * (3 - 2 * t), in: t => t * t, out: t => 1 - (1 - t) ** 3, lin: t => t }, TAU = Math.PI * 2;
const BASE = pose({ two: 0, off: [-0.04, -0.05, -0.24] }), po = o => ({ ...BASE, ...o });
const G = po({ p: [0, 0.462, 0], lean: 0.08, yaw: 0.6, hand: [0.17, -0.07, 0.1], blade: [0.8, 0.56, 0.1], fr: [0.17, 0, 0.07], fl: [-0.18, 0, -0.06] });
const STAND = po({ p: [0, 0.485, 0], lean: 0, yaw: 0.8, hand: [-0.02, -0.27, 0.16], blade: [0.3, -0.9, 0.2], off: [0.0, -0.28, -0.16], fr: [0.05, 0, 0.07], fl: [-0.06, 0, -0.06], nod: 0.1 });
const CARRY = { two: 0, hand: [-0.12, -0.14, 0.18], blade: [-0.9, 0.05, 0.36], off: [0.1, -0.1, -0.16], twist: 0.35 };
const SIGN = { off: [0.2, 0.02, -0.08] }; // 검결지: 두 손가락을 모아 앞으로

export const T = { mist: 2.8, draw: 6.1, cut: 6.3, cutEnd: 8.95, go: 9.0, wave: 20.9, eye: 24.6, eyeEnd: 26.45, bloom: 28.65, burst: 29.85, calm: 30.5, sheath: 33.0, end: 37.4 };
export const ELDER = 10; // 장로 자리

function actor(id, x0, z0) {
  const a = { id, K: [{ t: 0, x: x0, z: z0, P: STAND, e: "io", d: 1 }], cuts: [], foes: [], ev: [], drawn: 1e9, sheath: 1e9 }; let t = 0, x = x0, z = z0, d = 1, cur = STAND;
  const push = (e, o = {}) => a.K.push({ t, x, z, P: cur, e, d, ...o }), me = {
    a, get t() { return t; }, get x() { return x; },
    to(dt, P, dx = 0, e = "io", base = cur) { const n = { ...base, ...P }; for (const f of ["fr", "fl"]) if (n[f] === "k") n[f] = [cur[f][0] - dx, 0, cur[f][2]]; t += dt; x += dx * d; cur = n; push(e); return me; },
    hold(dt) { return me.to(dt, { p: [cur.p[0], cur.p[1] - 0.006, cur.p[2]] }); },
    until(T1, P) { if (P) me.to(Math.min(0.25, Math.max(0.02, T1 - t)), {}, 0, "io", P); while (t < T1 - 0.01) me.to(Math.min(0.9, T1 - t), { p: [cur.p[0], cur.p[1] + (a.K.length & 1 ? 0.007 : -0.007), cur.p[2]] }); return me; },
    run(dist, v = 3.2) { t += dist / v; x += dist * d; cur = po(runPose(0, CARRY)); push("lin", { run: 1 }); return me; },
    lane(nz) { z = nz; return me; }, face(s) { d = s; push("lin"); return me; }, put(nx) { x = nx; return me; },
    norm() { cur = { ...cur, spin: 0 }; push("lin"); return me; },
    E(k, o = {}) { a.ev.push({ t, k, id, x, z, ...o }); return me; },
    cut(t0, o = {}) { a.cuts.push({ t0, t1: t, ...o }); return me; },
    foe(kind, weapon, rx, imp, o = {}) { a.foes.push({ kind, weapon, th: t, die: t, hx: x + rx * d, side: rx * d < 0 ? -1 : 1, z: z + (o.dz ?? 0), D: 1.3, atk: "over", imp: [imp[0] * d, imp[1], imp[2]], cut: 0.5, stop: 0.07, ...o }); return me; },
  };
  return me;
}
// ---- 자주 쓰는 칼질
const slash = (m, f, dx = 0.3) => { m.to(0.16, { p: [-0.03, 0.44, 0], lean: 0.08, yaw: 0.7, twist: 0.6, spin: 0, nod: 0, hand: [-0.08, 0.06, 0.18], blade: [-0.82, 0.3, 0.45], off: [0.2, 0, -0.12], fr: [0.05, 0, 0.09], fl: [-0.22, 0, -0.07] }, 0.05); const a = m.t; m.to(0.055, { hand: [0.12, 0.02, 0.2], blade: [0.25, 0.08, 0.97], twist: 0.3, fr: [0.2, 0.05, 0.09], fl: "k" }, dx * 0.5, "in").to(0.05, { p: [0.04, 0.41, 0], hand: [0.29, -0.01, 0.05], blade: [0.99, -0.02, -0.1], lean: 0.24, twist: -0.2, off: [-0.16, 0, -0.2], fr: [0.28, 0, 0.09], fl: [-0.29, 0, -0.06] }, dx * 0.5, "lin"); f?.(); m.to(0.07, { hand: [0.16, -0.02, -0.15], blade: [0.12, -0.06, -0.99], twist: -0.8 }, 0.03, "out").cut(a); m.to(0.18, { blade: [-0.15, 0, -0.98] }, 0.02, "out"); };
const rise = (m, f) => { m.to(0.15, { p: [0, 0.39, 0], lean: 0.32, yaw: 0.6, twist: 0.5, spin: 0, nod: -0.1, hand: [0, -0.25, 0.16], blade: [-0.55, -0.55, 0.62], off: [0.16, -0.04, -0.14], fr: [-0.16, 0, 0.08], fl: [0.2, 0, -0.06] }, 0.1); const a = m.t; m.to(0.05, { hand: [0.2, -0.22, 0.12], blade: [0.6, -0.7, 0.36], twist: 0.2, fr: [0.1, 0.05, 0.08], fl: "k" }, 0.14, "in").to(0.05, { p: [0.02, 0.45, 0], hand: [0.28, 0.02, 0.05], blade: [0.98, 0.18, 0.1], lean: 0.14, fr: [0.26, 0, 0.08], fl: "k" }, 0.1, "lin"); f?.(); m.to(0.07, { p: [0.02, 0.488, 0], hand: [0.13, 0.27, 0], blade: [0.2, 0.97, -0.14], lean: -0.08, twist: -0.35, off: [-0.14, -0.06, -0.2] }, 0.04, "out").cut(a).to(0.2, { lean: -0.1, blade: [-0.05, 0.98, -0.16] }); };
const parry = (m, B, h = 0.84) => { m.to(0.1, { p: [-0.02, 0.44, 0], lean: 0, yaw: 0.6, twist: 0.1, spin: 0, hand: [0.18, 0.08, 0.08], blade: B, off: [-0.02, -0.06, -0.2], fr: [0.17, 0, 0.07], fl: [-0.2, 0, -0.06] }, 0, "out").E("clash", { h, dx: 0.42 }).to(0.12, { p: [-0.05, 0.43, 0], hand: [0.13, 0.08, 0.08], lean: -0.06 }, -0.05, "out"); };
/** 몸을 낮춰 지나치며 긋는다. d = 거리 */
const dash = (m, d, f, o = {}) => { m.to(o.wind ?? 0.26, { p: [-0.02, 0.385, 0], lean: 0.36, nod: 0, look: 0, yaw: 0.75, twist: 0.6, spin: 0, hand: [-0.1, -0.12, 0.17], blade: [-0.93, 0.02, 0.36], off: [0.2, -0.02, -0.1], fr: [-0.24, 0, 0.1], fl: [0.22, 0, -0.07] }, 0.03); const a = m.t; m.to(0.07, { p: [0.05, 0.372, 0], lean: 0.5, twist: 0.25, hand: [0.1, -0.08, 0.2], blade: [0.2, 0.02, 0.98], fr: [0.3, 0, 0.08], fl: [-0.34, 0.03, -0.06] }, 0.2 * d, "in"); const t1 = m.t; m.to(o.dur ?? 0.14, { hand: [0.29, -0.02, 0.05], blade: [0.98, 0.08, -0.15], twist: -0.2 }, 0.62 * d, "lin"); f?.(t1); m.to(0.07, { hand: [0.2, 0.06, -0.12], blade: [0.2, 0.3, -0.93], twist: -0.75, lean: 0.4, off: [-0.2, 0.02, -0.18], fr: [0.3, 0, 0.08], fl: [-0.34, 0, -0.06] }, 0.18 * d, "lin").cut(a + 0.02, { ...o.cut }).to(0.26, { p: [0.05, 0.38, 0], blade: [0.05, 0.36, -0.93] }, 0.2, "out"); };

export function buildScript() {
  const A = actor("A", 0.1, 0), B = actor("B", -0.72, -0.2), C = actor("C", 0.86, 0.13);
  const calm = (m, look, dt) => { m.until(2.2 + dt); m.to(0.6, { nod: -0.04, look }); m.until(T.draw + dt); }; // 바람 속에 서 있다가 고개를 든다
  const unsheathe = (m, B2) => { m.to(0.3, { p: [0, 0.462, 0], lean: 0.1, twist: -0.5, hand: [-0.04, -0.22, -0.02], off: [-0.02, -0.26, -0.12], fr: [0.13, 0, 0.07], fl: [-0.16, 0, -0.06] }); m.a.drawn = m.t; m.E("draw"); const a = m.t; m.to(0.13, { hand: [0.24, 0.04, 0.12], blade: B2, twist: 0.1, off: [-0.1, -0.04, -0.22] }, 0, "out").cut(a, { thin: 1 }); m.to(0.3, {}, 0, "io", G); };
  calm(A, 0, 0); unsheathe(A, [0.9, 0.4, 0.2]); calm(B, 0.1, 0.35); unsheathe(B, [0.6, 0.78, 0.2]); calm(C, -0.1, 0.7); unsheathe(C, [0.98, 0.1, 0.2]);
  A.until(T.go, G); B.until(T.go, { ...G, ...SIGN }); C.until(T.go, G);

  // ---------------- B 매화접무(梅花蝶舞): 나비처럼 두 바퀴를 돌며 벤다
  B.run(2.75, 3.9); B.E("form", { f: "dance" });
  { const sp = { hand: [0.22, 0.04, 0.14], blade: [0.66, 0.05, 0.75], twist: 0.1, lean: 0.08, off: [-0.24, 0.06, -0.12] };
    B.to(0.24, { p: [0, 0.43, 0], lean: 0.1, yaw: 0.6, twist: 0.6, hand: [-0.02, 0.04, 0.2], blade: [-0.7, 0.16, 0.7], off: [0.2, 0.04, -0.1], fr: [0.14, 0, 0.1], fl: [-0.16, 0, -0.08] }, 0.1); let a = B.t;
    B.to(0.14, { spin: -0.75, ...sp }, 0.1, "in"); B.foe("hood", "saber", 0.62, [1.6, 2, -0.6], { dz: 0.05, D: 1.5 }); B.to(0.17, { spin: -Math.PI, ...sp }, 0.08, "lin"); B.foe("mask", "axe", -0.62, [-2, 1.8, -0.5], { dz: -0.05, D: 1.2, ap: B.t - 1.3 }); B.to(0.2, { spin: -TAU, ...sp }, 0.12, "lin").cut(a, { ring: 1 }).norm();
    B.to(0.16, { p: [0, 0.4, 0], lean: 0.1, twist: 0.3 }, 0.05).E("hop"); a = B.t; // 두 번째 바퀴는 떠서
    B.to(0.16, { p: [0, 0.66, 0], spin: -1.2, ...sp, fr: [0.1, 0.2, 0.08], fl: [-0.14, 0.3, -0.06] }, 0.24, "out"); B.foe("hood", "spear", 0.72, [2, 1.6, 0.5], { atk: "thrust", D: 1.7 }); B.to(0.2, { p: [0, 0.72, 0], spin: -Math.PI - 0.6, ...sp, blade: [0.7, -0.1, 0.7] }, 0.2, "lin"); B.to(0.2, { p: [0, 0.5, 0], spin: -TAU, ...sp, fr: [0.12, 0.04, 0.08], fl: [-0.16, 0.06, -0.06] }, 0.24, "in").cut(a, { ring: 1 }).norm(); B.foe("mask", "saber", 0.6, [2.2, 1.5, 0.3], { D: 1.6 }); a = B.t;
    B.to(0.12, { p: [0.02, 0.42, 0], hand: [0.2, 0.05, -0.14], blade: [0.1, 0.5, -0.86], twist: -0.6, lean: 0.14, fr: [0.22, 0, 0.08], fl: [-0.24, 0, -0.06] }, 0.06, "out").cut(a).E("land"); B.to(0.5, { p: [0, 0.47, 0], lean: -0.04, twist: -0.2, hand: [-0.02, 0.24, -0.04], blade: [0.72, 0.66, -0.1], off: [0.26, 0.04, -0.02], nod: -0.05 }); B.until(14.4); }
  B.face(-1); B.to(0.12, G); parry(B, [0.3, 0.9, 0.3]); slash(B, () => B.foe("hood", "saber", 0.6, [1.8, 1.4, 0.2], { D: 1.1, ap: 13 }), 0.1); B.to(0.2, G).face(1); B.until(17.0, G); B.run(1.5); rise(B, () => B.foe("mask", "axe", 0.58, [1.4, 3, 0.2], { D: 1.2, cut: -0.9, ap: 15.6 })); B.until(19.1, G); B.run(7.05 - B.x, 3.6); B.until(T.wave + 0.1, G);

  // ---------------- C 매화점개(梅花漸開): 찌른 자리마다 꽃이 하나씩 — 마지막에 한꺼번에 터진다
  C.until(10.2, G); parry(C, [0.62, 0.7, 0.3]); slash(C, () => C.foe("hood", "axe", 0.56, [1.8, 1.6, 0.4], { D: 1.3, dz: 0.05 }), 0.2); C.until(12.75, G); C.run(4.35 - C.x, 4.2); C.to(0.12, G); C.until(13.75, G); C.E("form", { f: "dots" });
  C.to(0.2, { p: [-0.05, 0.42, 0], lean: 0.04, yaw: 0.7, twist: 0.5, hand: [-0.08, 0, 0.14], blade: [1, 0.05, 0.05], off: [0.22, 0, -0.1], fr: [0.14, 0, 0.08], fl: [-0.22, 0, -0.06] }, 0.05);
  { const start = C.t; for (const [i, [by, h]] of [[0.24, 0.1], [-0.1, 0.02], [0.4, 0.12], [0.02, 0.0], [-0.24, -0.06], [0.3, 0.14], [0.12, 0.05]].entries()) { const a = C.t; C.to(0.055, { p: [0.06, 0.4, 0], lean: 0.28, twist: -0.1, hand: [0.27, h, 0.04], blade: [1, by, 0.02], fr: [0.3, 0, 0.07], fl: [-0.28, 0, -0.06] }, i ? 0.03 : 0.12, "in").cut(a, { pierce: 1 }).E("dot", { i, n: 7 }); C.to(0.062, { hand: [0.06, h * 0.6, 0.12], twist: 0.25, lean: 0.18 }); }
    C.to(0.24, { p: [-0.08, 0.39, 0], lean: 0.1, twist: 0.6, hand: [-0.12, 0.02, 0.15], blade: [1, 0.02, 0.03], off: [0.24, 0.02, -0.08] }); const a = C.t; C.to(0.08, { p: [0.12, 0.365, 0], lean: 0.44, twist: -0.25, hand: [0.29, 0, 0.03], blade: [1, 0, 0], off: [-0.24, 0.05, -0.18], fr: [0.38, 0, 0.07], fl: [-0.34, 0, -0.06] }, 0.5, "in"); C.E("dotburst");
    C.foe("mask", "saber", 0.72, [3.2, 1.2, 0], { D: 1.5, fz: start + 0.1, stop: 0.13, cut: 0 }); C.foe("hood", "spear", 1.2, [2.8, 1.8, 0.4], { D: 1.2, fz: start + 0.16, dz: 0.06, stop: 0, cut: 0 }); C.cut(a, { pierce: 1 }).hold(0.4); }
  C.face(-1); C.until(17.6, G); slash(C, () => C.foe("hood", "saber", 0.58, [1.8, 1.5, 0.3], { D: 1.0, ap: 15.8 }), 0.1); C.to(0.2, G).face(1); C.until(19.3, G); C.run(7.55 - C.x, 3.6); C.until(T.wave + 0.1, G);

  // ---------------- A 낙매분분(落梅紛紛): 넷을 스쳐 지난 뒤, 돌아보지 않고 — 꽃이 먼저 진다
  A.face(-1); A.until(9.9, G); slash(A, () => A.foe("hood", "saber", 0.58, [1.7, 1.7, -0.3], { D: 1.0, ap: 8.6 }), 0.1); A.to(0.2, G).face(1); A.until(12.4, G); A.run(1.5); A.until(14.4, G); parry(A, [0.2, 0.94, 0.28]); rise(A, () => A.foe("mask", "spear", 0.6, [1.4, 2.6, 0], { atk: "thrust", D: 1.2, cut: -0.9, ap: 13 })); A.until(15.5, G); A.run(5.15 - A.x, 4.4); A.to(0.14, G); A.until(16.4, G); A.E("form", { f: "fall" }); A.hold(0.25);
  { const x0 = A.x, foes = [["hood", "saber", 0.75, 0.05], ["mask", "axe", 1.3, -0.08], ["hood", "spear", 1.85, 0.07], ["mask", "saber", 2.35, -0.05]], dieAt = 18.9; dash(A, 3.0, t1 => { const t2 = A.t; foes.forEach(([k, w, rx, dz], i) => { A.a.foes.push({ kind: k, weapon: w, th: t1 + ((rx - 0.4) / 2.3) * (t2 - t1), hx: x0 + rx, side: 1, z: dz, D: 0.55 + i * 0.1, atk: w === "spear" ? "thrust" : "over", imp: [(i & 1 ? -1 : 1) * 0.9, 1.5 + i * 0.2, i & 1 ? -0.8 : 0.8], cut: i & 1 ? 0.5 : -0.4, stop: i ? 0 : 0.09, die: dieAt + i * 0.07, late: 1 }); }); }, { wind: 0.4, dur: 0.17 });
    A.to(0.55, { p: [0, 0.475, 0], lean: 0, twist: -0.15, hand: [0.05, -0.2, 0.17], blade: [0.5, -0.78, 0.3], off: [0, -0.26, -0.15], fr: [0.1, 0, 0.08], fl: [-0.1, 0, -0.07], nod: 0.06 }, 0.06); A.until(dieAt - 0.12); const a = A.t; A.to(0.12, { hand: [0.12, -0.23, 0.2], blade: [0.78, -0.5, 0.36] }, 0, "out").cut(a, { thin: 1 }).E("petals"); A.until(20.2); A.until(T.wave + 0.1, G); }

  // ---------------- 장로의 검은 물결 — 셋이 막고 밀려난다
  for (const [m, z, B2, back, dt] of [[A, 0, [0.12, 0.96, 0.24], 0.95, 0.1], [B, -0.2, [0.3, 0.9, 0.3], 0.8, 0.38], [C, 0.13, [0.5, 0.82, 0.24], 0.85, 0.3]]) {
    m.lane(z).to(0.08 + dt, { p: [-0.04, 0.42, 0], lean: 0.2, yaw: 0.65, twist: 0.1, spin: 0, nod: 0, two: 1, hand: [0.2, 0.03, 0.08], blade: B2, fr: [0.24, 0, 0.07], fl: [-0.28, 0, -0.06] }, 0, "out").E("block"); m.to(0.75, { p: [-0.06, 0.41, 0], lean: 0.24, hand: [0.15, 0.04, 0.09] }, -back, "out"); m.to(0.9, { p: [-0.04, 0.4, 0], lean: 0.3 }, -0.04); }
  B.to(0.5, { p: [0, 0.4, 0], two: 0, lean: 0.24, hand: [0.1, -0.16, 0.14], blade: [0.6, -0.74, 0.3] }); C.to(0.45, { p: [-0.02, 0.36, 0], two: 0, lean: 0.36, nod: 0.2, hand: [0.12, -0.14, 0.12], blade: [0.3, -0.92, 0.1], off: [0.14, -0.2, -0.1] }); A.to(0.5, {}, 0, "io", G);
  A.until(T.eye - 0.55); A.to(0.55, { p: [0, 0.478, 0], lean: -0.02, hand: [0.1, 0.02, 0.16], blade: [0.16, 0.98, 0.1], off: [0.17, 0.0, -0.02], nod: 0.04, twist: 0 }); A.E("focus"); B.until(T.eye, { ...G, ...SIGN }); C.until(T.eye, G);

  // ---------------- 매화만개(梅花滿開): 다섯 획으로 허공에 꽃 하나
  const S5 = T.eyeEnd + 0.35, st = [0, 0.3, 0.6, 0.9, 1.32].map(q => S5 + q), leap = (m, i, x1, face, hi) => { // i 번째 획: 장로 옆을 스쳐 난다
    m.until(st[i] - 0.3).face(face); const dx = (x1 - m.x) * face; m.to(0.18, { ...G, p: [0, 0.36, 0], lean: 0.4, twist: 0.6, hand: [-0.1, -0.1, 0.17], blade: [-0.9, -0.1, 0.4] }, 0.04); const a = m.t; m.to(0.12, { p: [0, hi, 0], lean: 0.4, twist: 0.1, hand: [0.2, 0, 0.18], blade: [0.5, 0.2, 0.84], fr: [0.2, hi - 0.36, 0.08], fl: [-0.3, hi - 0.3, -0.06] }, dx * 0.5, "in"); m.E("stroke", { i }); m.to(0.13, { p: [0, hi * 0.9, 0], hand: [0.24, 0.05, -0.08], blade: [0.5, 0.3, -0.8], twist: -0.5 }, dx * 0.4, "lin").cut(a); m.to(0.16, { p: [0, 0.38, 0], lean: 0.3, fr: [0.24, 0, 0.08], fl: [-0.28, 0, -0.06] }, dx * 0.1 - 0.04, "out"); };
  A.E("form", { f: "full" }); A.a.ev[A.a.ev.length - 1].t = S5 - 0.2;
  leap(C, 0, ELDER + 1.5, 1, 0.9); leap(B, 1, ELDER + 1.15, 1, 0.62); leap(C, 2, ELDER - 1.45, -1, 0.8); leap(B, 3, ELDER - 1.1, -1, 0.95); C.to(0.2, {}).face(1); B.to(0.2, {}).face(1);
  A.until(st[4] - 0.62); { A.to(0.4, { p: [-0.02, 0.38, 0], lean: 0.38, yaw: 0.75, twist: 0.6, hand: [-0.1, -0.12, 0.17], blade: [-0.93, 0.02, 0.36], off: [0.2, -0.02, -0.1], fr: [-0.24, 0, 0.1], fl: [0.22, 0, -0.07] }, 0.03); const a = A.t, dx = ELDER + 1.0 - A.x; A.E("last").to(0.1, { p: [0.05, 0.37, 0], lean: 0.5, twist: 0.25, hand: [0.1, -0.08, 0.2], blade: [0.2, 0.02, 0.98], fr: [0.3, 0, 0.08], fl: [-0.34, 0.03, -0.06] }, dx * 0.3, "in").E("stroke", { i: 4 }).to(0.16, { hand: [0.29, -0.02, 0.05], blade: [0.98, 0.08, -0.15], twist: -0.2 }, dx * 0.55, "lin").to(0.08, { hand: [0.2, 0.06, -0.12], blade: [0.2, 0.3, -0.93], twist: -0.75, off: [-0.2, 0.02, -0.18], fr: [0.3, 0, 0.08], fl: [-0.34, 0, -0.06] }, dx * 0.15, "lin").cut(a + 0.02).to(0.4, { p: [0.05, 0.38, 0], lean: 0.36 }, 0.16, "out"); }
  A.until(T.bloom); A.E("bloom"); A.until(T.burst); A.E("burst"); A.until(T.calm);

  // ---------------- 꽃비 속에 검을 거둔다
  const back = (m, dt, x1) => { m.until(T.calm + dt); m.to(0.8, { ...STAND, p: [0, 0.478, 0], hand: [0.06, -0.2, 0.17], blade: [0.5, -0.8, 0.3], nod: 0, look: 0 }); const w = x1 - m.x; if (Math.abs(w) > 0.1) { const n = Math.max(1, Math.round(Math.abs(w) / 0.26)); for (let i = 0; i < n; i++) m.to(0.4, { p: [0.01, 0.478, 0], lean: 0.05, fr: i & 1 ? "k" : [0.13, 0, 0.08], fl: i & 1 ? [0.13, 0, -0.07] : "k" }, w / n, "lin"); } m.until(T.sheath + dt * 0.5); m.to(0.34, { ...STAND, hand: [0.18, 0.14, 0.14], blade: [-0.3, 0.9, -0.1] }).to(0.4, { hand: [0.12, 0.02, 0.02], blade: [-0.86, -0.3, -0.34], twist: -0.4, off: [-0.02, -0.26, -0.12] }).to(0.45, { hand: [-0.04, -0.21, -0.03], twist: -0.5, nod: 0.12 }); m.a.sheath = m.t; m.E("click"); m.to(0.6, { ...STAND, nod: 0 }); m.to(0.8, { nod: -0.12, look: 0.1 }); m.until(T.end); };
  back(A, 0.1, A.x); back(B, 0.5, ELDER - 0.25); back(C, 0.3, ELDER - 1.0);
  const acts = [A.a, B.a, C.a], foes = acts.flatMap(a => a.foes), ev = acts.flatMap(a => a.ev);
  // 처음 안개 속에서 떠오르는 무리: 싸우다 남은 자들은 매화만개에 한꺼번에
  for (const f of foes) f.ap = f.ap ?? (Math.abs(f.hx - 6.15) < 0.7 && f.z > -0.02 ? T.cut + 1.5 : T.mist + 0.6 + ((f.hx * 7.3) % 1 + 1) % 1 * 1.6); /* 장로가 처음 선 자리(6.15) 앞을 가리는 자는 얼굴 컷 뒤에 나온다 */ let i = 0; for (const [rx, z, w] of [[-1.2, -0.3, "spear"], [-0.85, 0.16, "saber"], [-0.5, -0.26, "axe"], [0.7, -0.26, "spear"], [0.95, 0.15, "saber"], [1.6, -0.2, "spear"], [2.0, 0.1, "axe"]]) foes.push({ kind: i & 1 ? "mask" : "hood", weapon: w, hx: ELDER + rx, side: 1, z, D: 0, th: T.burst + 0.02 + Math.abs(rx) * 0.05, die: T.burst + 0.02 + Math.abs(rx) * 0.05, atk: "wait", imp: [Math.sign(rx) * 2.4, 2.6, z * 4], cut: 0.3, stop: 0, ap: T.mist + 1 + i++ * 0.17, mass: 1 });
  const E = (t, k, o = {}) => ev.push({ t, k, x: ELDER, z: 0, id: "E", ...o }); E(0.35, "form", { f: "open" }); E(T.mist, "mist"); E(T.mist + 2.0, "eyes"); E(T.cut, "faces"); E(T.wave - 0.9, "charge"); E(T.wave, "wave"); E(T.eye, "eye"); E(T.eye + 0.05, "gather"); E(T.sheath + 3.2, "curtain"); ev.sort((p, q) => p.t - q.t);
  // 눈길: [시각, 자리(S), 화면 안 자리] — 넓은 화면은 셋이 한눈에, 폰은 그때의 주인공
  const look = [[0, 0.1], [T.mist + 0.3, 0.1], [T.mist + 1.4, 3.5, 5.5], [T.draw - 0.55, 3.5, 5.5], [T.draw + 0.1, 0.1], [T.go, 0.3, 0.1], [9.9, 1.9, 2.4], [12.6, 2.6, 3.3], [13.5, 4.0, 4.7], [15.8, 4.2, 4.9], [16.4, 5.2, "A"], [17.0, 6.6, "A"], [19.6, 7.0, "A"], [20.2, 8.1, ELDER - 0.5], [21.0, 8.1, 9], [21.6, 7.2, "A"], [T.eye, 7.1, "A"], [T.eyeEnd, 8.4, ELDER - 0.7], [T.eyeEnd + 0.4, ELDER, ELDER], [T.burst + 0.5, ELDER, ELDER], [T.calm + 1.4, ELDER + 0.3, "A"], [T.end, ELDER + 0.3, "A"]];
  return { acts, foes, ev, look, end: T.end };
}

/** 시각 t 의 검수: { x, z, P, d } */
export function actAt(a, t) {
  const K = a.K; let i = 1; while (i < K.length - 1 && K[i].t < t) i++; const A = K[i - 1], B = K[i], d = B.t - A.t, u = d > 0 ? clamp((t - A.t) / d) : 1, e = EASE[B.e](u), x = lerp(A.x, B.x, e), z = lerp(A.z, B.z, e);
  if (B.run) { const w = Math.min(1, (u * d) / 0.13), R = po(runPose((x - A.x) / 1.15 + 0.1, CARRY)); return { x, z, d: B.d, run: 1, P: w < 1 ? blend(A.P, R, EASE.io(w)) : R }; }
  return { x, z, d: B.d, P: blend(A.P, B.P, e, (B.x - A.x) * B.d) };
}
export function lookAt(sc, t, wide, ax) { const L = sc.look; let i = 1; while (i < L.length - 1 && L[i][0] < t) i++; const v = q => { const r = wide ? q[1] : q[2] ?? q[1]; return r === "A" ? ax : r; }, A = L[i - 1], B = L[i]; return lerp(v(A), v(B), EASE.io(clamp((t - A[0]) / (B[0] - A[0] || 1)))); }

/** 맞기 전의 마교도. fz: 그 시각에 얼어붙는다(꽃에 붙들림) */
export function foeAt(f, t) {
  if (f.atk === "wait") { const q = foeBase({ ...f, atk: "over", D: 1, th: 1e6 }, t); return { ...q, x: f.hx + 0.02 * Math.sin(t * 0.9 + f.hx) }; }
  if (t > f.th) t = f.th; if (f.fz && t > f.fz) { const q = foeBase(f, f.th - 0.12); return { ...q, x: q.x + 0.012 * Math.sin(t * 90) }; } return foeBase(f, t);
}
const EL = po({ p: [0, 0.5, 0], lean: -0.02, yaw: 0.6, hand: [0.06, -0.2, 0.16], off: [0.05, -0.2, -0.16], blade: [1, 0, 0], fr: [0.05, 0, 0.07], fl: [-0.07, 0, -0.06] }), CH = { hand: [0.02, 0.3, 0.14], off: [0.02, 0.3, -0.14], lean: -0.12, nod: -0.1 }, PU = { hand: [0.28, 0.06, 0.1], off: [0.28, 0.02, -0.1], lean: 0.16 };
const EK = [[0, {}], [T.wave - 0.95, {}], [T.wave - 0.35, CH], [T.wave - 0.04, CH], [T.wave + 0.08, PU], [T.wave + 1.5, PU], [T.wave + 2.3, {}], [T.eye - 0.9, {}], [T.eye, CH], [T.bloom, CH], [T.bloom + 0.1, { lean: -0.25, nod: -0.4, hand: [-0.1, 0.1, 0.24], off: [-0.12, 0.08, -0.24], p: [0, 0.52, 0] }], [T.end, {}]];
export function elderAt(t) { let i = 1; while (i < EK.length - 1 && EK[i][0] < t) i++; const A = EK[i - 1], B = EK[i], u = EASE.io(clamp((t - A[0]) / (B[0] - A[0]))), P = blend({ ...EL, ...A[1] }, { ...EL, ...B[1] }, u), fl = 0.12 + 0.03 * Math.sin(t * 1.7); P.p = [P.p[0], P.p[1] + fl, P.p[2]]; P.fr = [P.fr[0], fl, P.fr[2]]; P.fl = [P.fl[0], fl + 0.02, P.fl[2]]; return { x: t < T.cut + 1.2 ? 6.15 : ELDER, P }; } // 처음엔 무리 속에 어렴풋이, 얼굴 컷 뒤로는 제자리에
