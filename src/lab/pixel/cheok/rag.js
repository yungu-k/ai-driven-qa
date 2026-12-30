// 쓰러지는 몸(막대로 이은 점)과 그림 굽기 — 척준경·화산 두 작품이 같이 쓴다.
import { v3, clamp } from "./rig.js";

const { add, sub, len, nrm, cross, dot } = v3, DT = 1 / 60;

// 쓰러짐: 관절 15개를 막대로 이어 던진다
const PT = ["head", "neck", "pel", "shr", "shl", "elr", "ell", "har", "hal", "hpr", "hpl", "knr", "knl", "anr", "anl"];
const ST = [["neck", "pel"], ["shr", "shl"], ["neck", "shr"], ["neck", "shl"], ["pel", "shr"], ["pel", "shl"], ["hpr", "hpl"], ["pel", "hpr"], ["pel", "hpl"], ["shr", "hpr"], ["shl", "hpl"], ["shr", "hpl"], ["shl", "hpr"], ["shr", "elr"], ["elr", "har"], ["shl", "ell"], ["ell", "hal"], ["hpr", "knr"], ["knr", "anr"], ["hpl", "knl"], ["knl", "anl"], ["head", "neck"]];
const MIN = [["head", "pel", 0.37], ["head", "shr", 0.13], ["head", "shl", 0.13], ["shr", "anr", 0.42], ["shl", "anl", 0.42], ["knr", "knl", 0.07], ["anr", "anl", 0.09], ["neck", "knr", 0.3], ["neck", "knl", 0.3], ["har", "pel", 0.1], ["hal", "pel", 0.1], ["hpr", "anr", 0.2], ["hpl", "anl", 0.2]];
export class Rag {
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
export const bake = f => { const w = f.x1 - f.x0 + 1, h = f.y1 - f.y0 + 1, c = new Uint32Array(w * h), m = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const o = (y + f.y0) * f.w + f.x0; c.set(f.c.subarray(o, o + w), y * w); m.set(f.m.subarray(o, o + w), y * w); } return { w, h, c, m, ox: f.ox - f.x0, oy: f.oy - f.y0, x0: 0, y0: 0, x1: w - 1, y1: h - 1 }; };
