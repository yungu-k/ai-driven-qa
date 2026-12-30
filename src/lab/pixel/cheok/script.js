// 안무 — 척준경의 움직임(자세 열쇠)과 베이는 적의 자리·시각을 한 줄 시간표로 짠다. 길이 = 키(S) 배수, 시각 = 초.
import { REST, blend, pose, clamp, lerp } from "./rig.js";

const EASE = { io: t => t * t * (3 - 2 * t), in: t => t * t, out: t => 1 - (1 - t) ** 3, lin: t => t };
const TAU = Math.PI * 2;

/** 달리기 자세. ph = 달린 거리/보폭 */
export function runPose(ph, o) {
  const a = ph * TAU, leg = q => { const u = ((q / TAU) % 1 + 1) % 1; return u < 0.45 ? [lerp(0.24, -0.28, u / 0.45), 0] : [lerp(-0.28, 0.24, EASE.io((u - 0.45) / 0.55)), 0.2 * Math.sin((Math.PI * (u - 0.45)) / 0.55) ** 1.2]; };
  const r = leg(a), l = leg(a + Math.PI), b = Math.sin(a * 2 + 0.8);
  return pose({ p: [0.03, 0.455 + 0.022 * b, 0], lean: 0.3, yaw: 0.45, twist: 0.14 * Math.cos(a), fr: [r[0], r[1], 0.055], fl: [l[0], l[1], -0.05], ...o, hand: [o.hand[0] + 0.03 * Math.cos(a), o.hand[1] + 0.015 * b, o.hand[2]] });
}
const CARRY = { hand: [-0.1, -0.2, 0.15], blade: [-0.86, -0.12, 0.42], two: 0, off: [0.14, -0.12, -0.12], twist: 0.35 }; // 칼을 뒤로 늘인 채 달린다

const G = pose({ p: [0, 0.462, 0], lean: 0.1, yaw: 0.55, hand: [0.16, -0.11, 0.07], blade: [0.56, 0.82, 0.08], fr: [0.17, 0, 0.07], fl: [-0.18, 0, -0.06] });
const STAND = pose({ p: [0, 0.485, 0], lean: 0.02, yaw: 0.8, twist: 0, two: 0, hand: [-0.06, -0.27, 0.17], blade: [-0.42, -0.86, 0.28], off: [0.02, -0.29, -0.16], fr: [-0.1, 0, 0.08], fl: [0.1, 0, -0.07], nod: 0.12 });

export function buildScript() {
  const K = [{ t: 0, x: 0, P: STAND, e: "io" }], foes = [], cuts = [], ev = []; let t = 0, x = 0, cur = STAND;
  const to = (d, P, dx = 0, e = "io", base = cur) => { // 발에 "k" = 디딘 자리 그대로
    const n = { ...base, ...P }; for (const f of ["fr", "fl"]) if (n[f] === "k") n[f] = [cur[f][0] - dx, 0, cur[f][2]]; t += d; x += dx; cur = n; K.push({ t, x, P: n, e }); };
  const hold = d => to(d, { p: [cur.p[0], cur.p[1] - 0.006, cur.p[2]] });
  const run = (dist, v = 3.1) => { t += dist / v; x += dist; cur = pose({ ...runPose(0, CARRY) }); K.push({ t, x, P: cur, e: "lin", run: 1 }); };
  const norm = () => { cur = { ...cur, spin: 0 }; K.push({ t, x, P: cur, e: "lin" }); };
  // 적: 지금(t)이 맞는 순간. rx = 맞는 자리(내 앞 +), D = 기다리던 거리
  const foe = (kind, weapon, rx, imp, o = {}) => foes.push({ kind, weapon, th: t, hx: x + rx, side: rx < 0 ? -1 : 1, z: 0, D: 1.5, atk: "over", imp, cut: 0.5, stop: 0.085, ...o });
  const cut = (a, o = {}) => cuts.push({ t0: a, t1: t, ...o });
  const E = (k, o = {}) => ev.push({ t, k, x, ...o });

  // ---- 여는 자리: 바람 속에 홀로 서서, 칼을 들고, 외친다
  to(1.7, { nod: 0.1, lean: 0.03 }); to(0.5, { nod: -0.05, look: -0.1 }); E("draw"); to(0.55, {}, 0.1, "io", G); hold(0.3);
  to(0.28, { p: [0, 0.445, 0], lean: -0.08, nod: -0.1, hand: [0.08, -0.05, 0.12] }, 0); E("shout");
  to(0.12, { p: [0.02, 0.43, 0], lean: 0.26, nod: -0.3, yaw: 0.75, two: 0, hand: [-0.12, -0.12, 0.24], blade: [-0.62, 0.55, 0.55], off: [0.06, -0.1, -0.24], fr: [0.24, 0, 0.09], fl: [-0.24, 0, -0.08] }, 0, "out");
  to(0.95, { lean: 0.3, nod: -0.34 });

  const dash = (f, d = 1) => { // 일섬: 몸을 낮춰 뒤로 감았다가 지나치며 벤다
    to(0.2, { p: [-0.02, 0.4, 0], lean: 0.34, nod: 0, look: 0, yaw: 0.75, twist: 0.6, two: 1, hand: [-0.1, -0.17, 0.15], blade: [-0.92, -0.16, 0.36], fr: [-0.24, 0, 0.1], fl: [0.22, 0, -0.07] }, 0.05); to(0.1, { p: [-0.02, 0.385, 0] });
    const a = t; to(0.1, { p: [0.05, 0.372, 0], lean: 0.5, twist: 0.25, hand: [0.1, -0.12, 0.2], blade: [0.2, -0.06, 0.98], fr: [0.3, 0, 0.08], fl: [-0.34, 0.03, -0.06] }, 0.8 * d, "in"); f(); to(0.045, { hand: [0.27, -0.03, 0.04], blade: [0.97, 0.08, -0.22], twist: -0.25 }, 0.55 * d, "lin");
    to(0.06, { hand: [0.18, 0.05, -0.12], blade: [0.2, 0.3, -0.93], twist: -0.75, lean: 0.42, fr: [0.3, 0, 0.08], fl: [-0.34, 0, -0.06] }, 0.55 * d, "lin"); cut(a + 0.03); to(0.24, { p: [0.05, 0.38, 0], blade: [0.05, 0.36, -0.93] }, 0.3 * d, "out"); };
  const over = f => { // 내려베기
    to(0.17, { p: [-0.02, 0.475, 0], lean: -0.07, yaw: 0.5, twist: 0, spin: 0, two: 1, nod: 0, hand: [0.02, 0.27, 0.05], blade: [-0.62, 0.78, 0.1], fr: [0.14, 0, 0.07], fl: [-0.18, 0, -0.06] }, 0.08); to(0.05, { lean: -0.1 });
    const a = t; to(0.055, { hand: [0.17, 0.2, 0.05], blade: [0.35, 0.94, 0.05], lean: 0.08, fr: [0.24, 0.05, 0.07], fl: "k" }, 0.12, "in"); to(0.045, { p: [0.04, 0.42, 0], hand: [0.27, 0.02, 0.04], blade: [0.98, 0.2, 0.05], lean: 0.28, fr: [0.28, 0, 0.07], fl: [-0.28, 0, -0.06] }, 0.14, "lin"); f();
    to(0.05, { p: [0.05, 0.375, 0], hand: [0.2, -0.24, 0.04], blade: [0.74, -0.67, 0.05], lean: 0.44 }, 0, "out"); cut(a); to(0.17, { p: [0.05, 0.37, 0], lean: 0.46 }); };
  const rise = f => { // 올려베기
    to(0.15, { p: [0, 0.385, 0], lean: 0.36, yaw: 0.6, twist: 0.5, spin: 0, two: 1, nod: -0.1, hand: [0, -0.27, 0.15], blade: [-0.55, -0.55, 0.62], fr: [-0.16, 0, 0.08], fl: [0.2, 0, -0.06] }, 0.12);
    const a = t; to(0.05, { hand: [0.2, -0.23, 0.12], blade: [0.6, -0.7, 0.36], twist: 0.2, fr: [0.1, 0.05, 0.08], fl: "k" }, 0.14, "in"); to(0.045, { p: [0.02, 0.44, 0], hand: [0.28, 0.02, 0.05], blade: [0.98, 0.18, 0.1], lean: 0.16, fr: [0.26, 0, 0.08], fl: "k" }, 0.1, "lin"); f();
    to(0.055, { p: [0.02, 0.488, 0], hand: [0.13, 0.27, 0], blade: [0.2, 0.97, -0.14], lean: -0.08, twist: -0.35 }, 0.04, "out"); cut(a); to(0.2, { lean: -0.1, blade: [-0.05, 0.98, -0.16] }); };
  const sweep = (f, dx = 0.35) => { // 횡베기
    to(0.17, { p: [-0.03, 0.43, 0], lean: 0.12, yaw: 0.7, twist: 0.65, spin: 0, two: 1, nod: 0, hand: [-0.09, 0.02, 0.17], blade: [-0.85, 0.22, 0.45], fr: [0.05, 0, 0.09], fl: [-0.22, 0, -0.07] }, 0.05); const a = t;
    to(0.05, { hand: [0.12, 0, 0.2], blade: [0.25, 0.04, 0.97], twist: 0.3, fr: [0.2, 0.05, 0.09], fl: "k" }, dx * 0.5, "in"); to(0.045, { p: [0.04, 0.41, 0], hand: [0.28, -0.01, 0.05], blade: [0.99, -0.02, -0.1], lean: 0.26, twist: -0.2, fr: [0.28, 0, 0.09], fl: [-0.29, 0, -0.06] }, dx * 0.5, "lin"); f();
    to(0.06, { hand: [0.16, -0.02, -0.15], blade: [0.12, -0.06, -0.99], twist: -0.8 }, 0.03, "out"); cut(a); to(0.18, { blade: [-0.15, 0, -0.98] }, 0.02, "out"); };
  const thrust = f => { to(0.17, { p: [-0.05, 0.44, 0], lean: -0.02, yaw: 0.7, twist: 0.5, spin: 0, two: 1, hand: [-0.05, -0.02, 0.13], blade: [1, 0.03, 0.05], fr: [0.12, 0, 0.08], fl: [-0.2, 0, -0.06] }); const a = t; to(0.075, { p: [0.1, 0.385, 0], lean: 0.4, twist: -0.2, hand: [0.28, 0, 0.03], blade: [1, 0, 0], fr: [0.36, 0, 0.07], fl: [-0.32, 0, -0.06] }, 0.42, "in"); f(); cut(a, { thin: 1 }); hold(0.15); to(0.13, { p: [0, 0.43, 0], lean: 0.1, hand: [0.05, -0.04, 0.11] }, 0, "out"); };
  const parry = (B, z = 0) => { to(0.09, { p: [-0.02, 0.44, 0], lean: 0, yaw: 0.6, twist: 0.1, spin: 0, two: 1, hand: [0.18, 0.08, 0.08], blade: B, fr: [0.17, 0, 0.07], fl: [-0.2, 0, -0.06] }, 0, "out"); E("clash", { h: 0.86, dx: 0.42, z }); to(0.1, { p: [-0.05, 0.43, 0], hand: [0.13, 0.08, 0.08], lean: -0.06 }, -0.05, "out"); };
  const turn = f => { // 뒤에서 오는 적: 돌아서며 벤다
    to(0.1, { p: [0, 0.42, 0], lean: 0.16, yaw: 0.6, twist: 0.4, two: 1, hand: [0.04, -0.04, 0.2], blade: [-0.3, 0.05, 0.95], fr: [0.14, 0, 0.09], fl: [-0.16, 0, -0.08] }); const a = t; to(0.13, { spin: -Math.PI * 0.8, hand: [0.2, 0, 0.17], blade: [0.5, 0.03, 0.86] }, 0, "in"); to(0.045, { spin: -Math.PI, hand: [0.28, 0, 0.03], blade: [0.99, 0.02, -0.1], lean: 0.26, fr: [0.26, 0, 0.09], fl: [-0.22, 0, -0.07] }, -0.06, "lin"); f(); to(0.06, { hand: [0.15, 0.04, -0.15], blade: [0.1, 0.2, -0.97], twist: -0.7 }, 0, "out"); cut(a); to(0.2, {}, 0); to(0.2, { spin: -TAU, twist: 0, hand: [0.12, -0.1, 0.1], blade: [0.4, 0.8, 0.2], lean: 0.1 }, 0.1); norm(); };

  // ---- 1) 셋이 막아선다
  run(1.15); dash(() => foe("light", "saber", 0.52, [-1.2, 2.6, -1], { D: 1.1, cut: 0.2 })); to(0.12, {}, 0.1, "io", G);
  parry([0.2, 0.94, 0.28]); over(() => foe("hard", "spear", 0.6, [1.4, -0.6, 0.3], { atk: "thrust", D: 0.9, cut: 1.2, stop: 0.11 }));
  turn(() => foe("light", "axe", -0.62, [-2.6, 1.7, -0.6], { D: 3.2, cut: 0.1 }));
  // ---- 2) 달려 들어가며
  run(0.9); rise(() => foe("light", "saber", 0.58, [1.6, 4.4, 0.2], { cut: -0.9, D: 1.5 })); to(0.1, {}, 0.12, "io", G);
  sweep(() => { foe("light", "axe", 0.56, [1.9, 1.5, 1.2], { z: 0.1, cut: 0.05, D: 1.3 }); foe("hard", "saber", 0.7, [2.4, 1.2, -1.1], { z: -0.22, cut: 0.05, D: 1.6, stop: 0.03 }); });
  thrust(() => foe("hard", "spear", 0.86, [3.3, 0.8, 0], { D: 1.4, atk: "thrust", cut: 0, stop: 0.12 }));
  // ---- 3) 화살을 쳐내고 뛰어오른다
  run(0.7); to(0.14, {}, 0.05, "io", G); hold(0.12);
  for (const [B, h] of [[[0.3, 0.9, 0.3], 0.84], [[0.75, 0.5, 0.42], 0.66], [[0.1, 0.96, -0.24], 0.95]]) { to(0.12, { hand: [0.08, -0.02, 0.14], blade: [-0.1, 0.9, 0.4] }, 0.06); const a = t; to(0.07, { hand: [0.2, h - 0.8, 0.06], blade: B, lean: 0.12, twist: -0.1 }, 0.03, "out"); E("arrow", { h, dx: 0.4 }); cut(a, { thin: 1 }); hold(0.1); }
  to(0.17, { p: [0, 0.37, 0], lean: 0.34, hand: [0.05, -0.2, 0.12], blade: [-0.7, 0.3, 0.4], fr: [0.14, 0, 0.07], fl: [-0.16, 0, -0.06] }); E("jump");
  to(0.27, { p: [0, 1.0, 0], lean: -0.1, hand: [0, 0.27, 0.05], blade: [-0.6, 0.8, 0.1], fr: [0.15, 0.62, 0.07], fl: [-0.13, 0.5, -0.06], twist: 0 }, 1.05, "out");
  { const a = t; to(0.1, { p: [0.03, 0.72, 0], lean: 0.2, hand: [0.24, 0.12, 0.05], blade: [0.8, 0.6, 0.05], fr: [0.26, 0.24, 0.07], fl: [-0.22, 0.22, -0.06] }, 0.42, "in"); foe("light", "bow", 0.5, [1.2, -0.4, 0.3], { D: 0, atk: "bow", cut: 1.3, stop: 0.12 }); to(0.055, { p: [0.05, 0.36, 0], lean: 0.5, hand: [0.2, -0.23, 0.04], blade: [0.76, -0.64, 0.05], fr: [0.3, 0, 0.07], fl: [-0.28, 0, -0.06] }, 0.1, "lin"); cut(a); E("slam", { dx: 0.7 }); hold(0.2); }
  // ---- 4) 에워싼 셋 — 한 바퀴 돌며
  to(0.18, { p: [0, 0.42, 0], lean: 0.14, yaw: 0.6, twist: 0.6, two: 1, hand: [-0.02, 0.02, 0.2], blade: [-0.7, 0.1, 0.7], fr: [0.16, 0, 0.1], fl: [-0.18, 0, -0.08] }, 0.12); { const a = t, sp = { hand: [0.22, 0.02, 0.14], blade: [0.62, 0.03, 0.78], twist: 0.1, lean: 0.12 };
    to(0.1, { spin: -0.75, ...sp }, 0.08, "in"); foe("light", "saber", 0.62, [2, 2.2, -0.8], { z: 0.05, D: 1.2, cut: 0.1, stop: 0.05 }); to(0.13, { spin: -Math.PI, ...sp }, 0.02, "lin"); foe("light", "axe", -0.62, [-2.3, 2, -0.6], { z: -0.05, D: 3.2, cut: 0.1, stop: 0.05 }); to(0.17, { spin: -TAU, ...sp }, 0.05, "lin"); foe("hard", "saber", 0.66, [2.4, 1.4, 0.9], { z: 0.16, D: 1.9, cut: 0.1, stop: 0.09 }); to(0.09, { spin: -TAU - 0.5, ...sp, blade: [0.4, 0.1, 0.3] }, 0, "out"); cut(a); to(0.2, { spin: -TAU, twist: -0.2, hand: [0.14, -0.1, 0.05] }, 0.05); norm(); }
  // ---- 5) 우두머리
  run(1.3, 3.3); E("duel"); to(0.16, {}, 0.1, "io", G); hold(0.35);
  const chief = { kind: "chief", weapon: "mace", z: 0, side: 1, D: 0.35, atk: "duel", hits: [] };
  parry([0.1, 0.9, 0.42]); chief.hits.push(t - 0.1); to(0.12, { hand: [0.1, -0.05, 0.14] }, 0.05); hold(0.46); parry([0.62, 0.66, 0.42]); chief.hits.push(t - 0.1); to(0.2, { p: [-0.04, 0.42, 0], lean: 0.05, fr: [0.12, 0, 0.07], fl: [-0.18, 0, -0.06] }, -0.27, "out"); hold(0.24);
  E("slow"); dash(() => foe("chief", "mace", 0.55, [-0.4, 1.0, -0.2], { ...chief, imp: [-0.9, 0.9, -0.2], cut: 0.3, stop: 0.24, last: 1 }), 1.15);
  // ---- 6) 지나친 자리에 서서 — 피를 떨치고
  to(0.5, { p: [0.03, 0.4, 0], lean: 0.3 }); E("still"); to(0.7, { p: [0, 0.47, 0], lean: 0.05, yaw: 0.7, twist: -0.1, two: 0, hand: [0.2, -0.06, 0.12], blade: [0.7, 0.6, 0.35], off: [0.02, -0.27, -0.16], fr: [0.12, 0, 0.08], fl: [-0.12, 0, -0.07] }, 0.12);
  { const a = t + 0.02; to(0.1, { hand: [0.1, -0.24, 0.2], blade: [0.45, -0.75, 0.45], twist: 0.1 }, 0, "in"); cut(a, { thin: 1 }); E("flick"); } to(0.6, {}); to(0.8, {}, 0.05, "io", { ...STAND, nod: -0.06 }); E("cheer"); to(0.5, { nod: -0.08 });
  for (const f of ["fr", "fl", "fr"]) to(0.52, { p: [0.02, 0.478, 0], lean: 0.07, fr: f === "fr" ? [0.13, 0, 0.08] : "k", fl: f === "fl" ? [0.13, 0, -0.07] : "k", twist: f === "fr" ? 0.08 : -0.08 }, 0.2, "lin"), E("step"); // 윤관에게 두어 걸음
  to(0.7, { p: [0, 0.483, 0], lean: 0.1, nod: 0.2, off: [0.24, -0.1, -0.06], twist: -0.25 }); to(2.6, { nod: 0.24 }); E("gust"); to(1.6, {});
  return { K, foes, cuts, ev, end: t, endX: x };
}

/** 시각 t 의 척준경: { x, P } */
export function heroAt(sc, t) {
  const K = sc.K; let i = 1; while (i < K.length - 1 && K[i].t < t) i++; const A = K[i - 1], B = K[i], d = B.t - A.t, u = d > 0 ? clamp((t - A.t) / d) : 1, e = EASE[B.e](u), x = lerp(A.x, B.x, e);
  if (B.run) { const w = Math.min(1, (u * d) / 0.13), R = runPose((x - A.x) / 1.15 + 0.1, CARRY); return { x, P: w < 1 ? blend(A.P, R, EASE.io(w)) : R }; }
  return { x, P: blend(A.P, B.P, e, B.x - A.x) };
}

// ---------------------------------------------------------------- 적의 움직임(맞기 전)
const FG = { spear: { hand: [0.06, -0.15, 0.1], blade: [0.97, 0.16, 0.06] }, saber: { two: 0, off: [0.14, -0.12, -0.13], hand: [0.1, -0.06, 0.13], blade: [0.4, 0.9, 0.05] }, axe: { hand: [0.1, -0.08, 0.1], blade: [0.15, 0.97, 0.1] }, mace: { hand: [0.06, -0.06, 0.12], blade: [-0.25, 0.95, 0.1] }, bow: { two: 0, off: [0.24, 0.04, 0], hand: [0.02, 0.03, 0.12], blade: [1, 0, 0] } };
const WIND = { spear: { hand: [-0.12, -0.06, 0.13], blade: [1, 0.03, 0], lean: 0, twist: 0.4 }, saber: { hand: [-0.02, 0.24, 0.12], blade: [-0.6, 0.75, 0.1], lean: -0.08, twist: 0.3 }, axe: { hand: [0, 0.26, 0.08], blade: [-0.65, 0.72, 0.1], lean: -0.1, twist: 0.2 }, mace: { hand: [-0.02, 0.26, 0.08], blade: [-0.7, 0.7, 0.1], lean: -0.1, twist: 0.3 }, bow: { hand: [-0.08, 0.05, 0.12] } };
const HITP = { spear: { hand: [0.22, -0.04, 0.06], blade: [1, 0.02, 0], lean: 0.3, twist: -0.1 }, mace: { hand: [0.24, 0.02, 0.05], blade: [0.95, 0.3, 0], lean: 0.24, twist: -0.1 } };
const V = 2.7;
export function foeAt(f, t) {
  const g = pose({ p: [0, 0.455, 0], lean: 0.12, yaw: 0.6, fr: [-0.13, 0, 0.06], fl: [0.16, 0, -0.06], ...FG[f.weapon] }), tau = f.th - t; let x, P;
  const near = 0.26, lead = 0.42, rd = Math.max(0, f.D - near), tr = lead + rd / V;
  const idle = { ...g, p: [0, 0.455 + 0.008 * Math.sin(t * 5 + f.hx * 9), 0] };
  if (f.atk === "duel") { // 두 번 내려치고 막힌다
    let P0 = idle; for (const h of f.hits) { const a = h - t; const W = { ...g, ...WIND.mace, fr: [-0.2, 0, 0.06], fl: [0.14, 0, -0.06] }, H = { ...g, ...HITP.mace, p: [0.04, 0.43, 0], fr: [-0.24, 0, 0.06], fl: [0.24, 0, -0.06] }; if (a > 0.08 && a < 0.55) P0 = blend(idle, W, EASE.io(clamp((0.55 - a) / 0.3))); else if (a <= 0.08 && a > 0) P0 = blend(W, H, EASE.in(1 - a / 0.08)); else if (a <= 0 && a > -0.4) P0 = blend(H, idle, EASE.io(clamp((-a - 0.12) / 0.28))); }
    if (tau < 0.36) P0 = blend(idle, { ...g, ...WIND.mace }, EASE.io(1 - clamp((tau - 0.05) / 0.31))); return { x: f.hx + 0.02, P: P0 };
  }
  if (f.atk === "bow") return { x: f.hx, P: tau < 0.35 ? blend(idle, pose({ ...g, lean: -0.22, nod: -0.4, off: [0.16, 0.2, 0], hand: [0.1, 0.16, 0.12] }), clamp((0.35 - tau) / 0.2)) : { ...idle, hand: [0.1 - 0.16 * clamp(Math.sin(t * 5.2)), 0.03, 0.12] } };
  if (tau > tr) return { x: f.hx + f.side * f.D, P: idle, idle: 1 };
  const W = { ...g, ...WIND[f.weapon], p: [0, 0.45, 0] };
  if (tau > lead) { const s = (tr - tau) * V, w = Math.min(1, (tr - tau) / 0.12, (tau - lead) / 0.1); x = f.hx + f.side * (f.D - s); const R = runPose(s / 1.05 + f.hx, { ...FG[f.weapon], lean: 0.24 }); P = blend(idle, R, w); return { x, P }; }
  const u = 1 - tau / lead; x = f.hx + f.side * near * (1 - EASE.out(u)); P = blend(idle, W, EASE.io(clamp(u / 0.6)));
  if (f.atk === "thrust" && u > 0.7) P = blend(W, { ...g, ...HITP.spear }, clamp((u - 0.7) / 0.3) * 0.5); return { x, P };
}
