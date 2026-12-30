// 얼굴 컷 — 화산 검수 셋의 얼굴을 크게. 그림 파일 없이 곡선으로 면을 치고(셀 채색) 칸으로 끊는다.
// 단위: 얼굴 반폭 = 1, 원점 = 두 눈 사이 조금 아래, y 아래. turn = 고개 돌림, tilt = 기울임.
import { rgb, mix } from "../cheok/raster.js";
import { rng, dith } from "../cheok/world.js";

const C = a => a.map(rgb), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const SK = C(["#4c2f52", "#7d5272", "#b48394", "#dcb1ae", "#f4d8cb", "#fff3e8"]); // 살빛: 그늘 → 달빛
const LINE = rgb("#2a1530"), LINE2 = rgb("#5a3450");

/** 점들을 지나는 매끄러운 선. 점에 세 번째 값 1 = 꺾인 모서리 */
export function curve(p, closed = false, n = 7) {
  const o = [], N = p.length, at = i => (closed ? p[(i + N) % N] : p[clamp(i, 0, N - 1)]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), m = b[2] ? [0, 0] : [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2], q = c[2] ? [0, 0] : [(d[0] - b[0]) / 2, (d[1] - b[1]) / 2];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2; o.push([h1 * b[0] + h2 * m[0] + h3 * c[0] + h4 * q[0], h1 * b[1] + h2 * m[1] + h3 * c[1] + h4 * q[1]]); }
  }
  if (!closed) o.push([...p[N - 1]].slice(0, 2)); return o;
}

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Uint32Array(w * h); this.f = (x, y) => [x, y]; }
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  /** 면 채우기. col = 색 또는 (칸x, 칸y) → 색(0 = 안 칠함) */
  poly(pts, col) {
    const q = pts.map(p => this.f(p[0], p[1])), fn = typeof col === "function"; let y0 = 1e9, y1 = -1e9; for (const p of q) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) { const X = [], Y = y + 0.5; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if (a[1] <= Y !== b[1] <= Y) X.push(a[0] + ((Y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil(X[i] - 0.5)); x < Math.min(this.w, X[i + 1] - 0.5 + 0.001); x++) { const c = fn ? col(x, y) : col; if (c) this.px[y * this.w + x] = c; } }
  }
  /** 굵기가 변하는 획: w(t) 칸 */
  stroke(pts, w, col) {
    const q = pts.map(p => this.f(p[0], p[1])); let L = 0; const s = [0]; for (let i = 1; i < q.length; i++) s.push((L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])));
    for (let i = 1; i < q.length; i++) { const n = Math.max(1, Math.ceil((s[i] - s[i - 1]) * 2)); for (let k = 0; k <= n; k++) { const t = lerp(s[i - 1], s[i], k / n) / (L || 1), x = lerp(q[i - 1][0], q[i][0], k / n), y = lerp(q[i - 1][1], q[i][1], k / n), r = (typeof w === "function" ? w(t) : w) / 2, c = typeof col === "function" ? col(t) : col; if (r <= 0.05) continue; if (r <= 0.5) { this.set(x, y, c); continue; } for (let j = Math.floor(y - r); j <= y + r; j++) for (let e = Math.floor(x - r); e <= x + r; e++) if ((e + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 <= r * r) this.set(e, j, c); } }
  }
}

/** 머리 한 가닥: 뿌리 → 끝. 가운데가 통통하고 끝이 뾰족하다. hi = 빛 띠 자리(0..1) */
function lock(g, p, w, H, o = {}) {
  const c = curve(p, false, 9), n = c.length, L = [], R = [], hi = o.hi ?? 0.34, hw = o.hw ?? 0.09, root = o.root ?? 0.55, sd = o.sd ?? 1;
  for (let i = 0; i < n; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / (n - 1), k = w * (t < 0.35 ? lerp(root, 1, Math.sin((t / 0.35) * 1.57)) : Math.pow(1 - (t - 0.35) / 0.65, 0.8)); const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; L.push([c[i][0] + nx * k, c[i][1] + ny * k]); R.push([c[i][0] - nx * k, c[i][1] - ny * k]); }
  for (let i = 0; i + 1 < n; i++) { const t = i / (n - 1), z = Math.abs(t - hi - 0.03 * Math.sin(sd * 7)), s = z < hw * 0.45 ? (o.soft ? 3 : 4) : z < hw ? 3 : t < 0.12 ? 1 : 2, m = [lerp(L[i][0], R[i][0], 0.32), lerp(L[i][1], R[i][1], 0.32)], m2 = [lerp(L[i + 1][0], R[i + 1][0], 0.32), lerp(L[i + 1][1], R[i + 1][1], 0.32)], k = [lerp(L[i][0], R[i][0], 0.74), lerp(L[i][1], R[i][1], 0.74)], k2 = [lerp(L[i + 1][0], R[i + 1][0], 0.74), lerp(L[i + 1][1], R[i + 1][1], 0.74)];
    g.poly([L[i], L[i + 1], m2, m], H[Math.max(0, s - 1)]); g.poly([m, m2, k2, k], H[s]); g.poly([k, k2, R[i + 1], R[i]], H[Math.max(0, s - (o.flip ? 0 : 1))]); }
  if (o.line !== 0) { g.stroke(L, 1, H[0]); g.stroke(R, 1, H[0]); }
}

// 앞머리 가닥: [굵기, 뿌리 … 끝]
const BANGS = {
  curtain: [[0.1, [-0.92, -0.75], [-1.1, 0.3], [-1.0, 1.5], [-1.2, 3.0]], [0.1, [0.94, -0.75], [1.08, 0.3], [0.98, 1.4], [1.12, 2.7]], [0.17, [0.1, -1.12], [-0.42, -1.4], [-0.94, -0.82], [-1.07, 0.1], [-0.88, 1.12]], [0.16, [0.14, -1.12], [0.58, -1.36], [0.98, -0.78], [1.03, 0.08], [0.86, 0.95]], [0.13, [0.1, -1.1], [-0.36, -1.24], [-0.82, -0.7], [-0.95, -0.02], [-0.86, 0.5]], [0.1, [0.14, -1.1], [0.52, -1.2], [0.9, -0.66], [0.97, -0.1], [0.92, 0.36]], [0.075, [0.12, -1.08], [-0.06, -0.96], [-0.26, -0.56], [-0.22, -0.12]], [0.05, [0.12, -1.08], [0.24, -0.92], [0.34, -0.55], [0.28, -0.26]]],
  sweep: [[0.17, [-0.9, -0.6], [-1.14, 0.5], [-1.04, 1.8], [-1.25, 3.6]], [0.17, [0.92, -0.6], [1.12, 0.5], [1.02, 1.8], [1.2, 3.6]], [0.14, [0.38, -1.12], [0.74, -1.32], [1.02, -0.74], [1.05, 0.2], [0.9, 1.05]], [0.09, [0.38, -1.1], [0.62, -1.08], [0.84, -0.6], [0.86, -0.14]], [0.2, [0.36, -1.12], [-0.12, -1.44], [-0.76, -0.98], [-1.02, -0.2], [-0.9, 0.75]], [0.16, [0.36, -1.1], [-0.02, -1.26], [-0.52, -0.82], [-0.78, -0.2], [-0.72, 0.3]], [0.1, [0.36, -1.08], [0.08, -1.04], [-0.26, -0.66], [-0.46, -0.24]]],
  tousle: [[0.12, [-0.92, -0.7], [-1.06, -0.1], [-0.98, 0.5], [-1.04, 0.86]], [0.12, [0.92, -0.7], [1.05, -0.1], [0.96, 0.45], [1.02, 0.8]], [0.16, [0, -1.3], [-0.5, -1.36], [-0.92, -0.86], [-1.0, -0.2]], [0.16, [0, -1.3], [0.5, -1.36], [0.92, -0.88], [0.98, -0.26]], [0.14, [-0.05, -1.28], [-0.4, -1.16], [-0.66, -0.72], [-0.72, -0.34]], [0.13, [0.02, -1.28], [0.38, -1.18], [0.62, -0.78], [0.62, -0.42]], [0.12, [-0.08, -1.26], [-0.26, -1.04], [-0.38, -0.66], [-0.32, -0.32]], [0.1, [0, -1.26], [0.14, -1.0], [0.26, -0.66], [0.36, -0.44]], [0.09, [-0.04, -1.25], [-0.06, -0.96], [-0.04, -0.66], [0.06, -0.42]]],
};
/** o: turn 고개(-1..1), tilt 기울임, eye {w 폭, h 높이, up 눈꼬리, iris 색 셋, lid 내리깐 정도, open}, brow {y, tilt, w}, mouth(-1..1), hair 이름, H 머리색 다섯, cloth */
export function portrait(w, h, u, cx, cy, o, bg) {
  const g = new Pix(w, h), R = rng(o.seed ?? 3), H = C(o.H), T = o.turn ?? 0, ct = Math.cos(o.tilt ?? 0), st = Math.sin(o.tilt ?? 0);
  if (bg) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g.px[y * w + x] = bg(x, y);
  const rot = (x, y) => [cx + (x * ct - (y - 1) * st) * u, cy + (x * st + (y - 1) * ct + 1) * u]; g.f = rot;
  const face = (x, y) => { const a = Math.asin(clamp(x * 0.82, -0.99, 0.99)) + T * 0.42; return [Math.sin(a) / 0.82, y]; }; // 얼굴 위 자리: 고개를 돌리면 원통처럼 밀린다
  const F = pts => pts.map(p => [...face(p[0], p[1]), p[2] ?? 0]);
  const cl = C(o.cloth), inn = C(o.inner);

  // ---- 뒷머리
  const long = o.hair !== "short";
  if (long) { g.poly(curve([[-0.9, -1.25], [-1.2, -0.55], [-1.2, 0.3], [-1.12, 1.2], [-1.3, 2.2], [-1.2, 3.8], [1.2, 3.8], [1.28, 2.2], [1.08, 1.2], [1.18, 0.3], [1.18, -0.55], [0.85, -1.25], [0, -1.62]], true), H[1]);
    for (let i = 0; i < 18; i++) { const q = i & 1 ? 1 : -1, a = 0.72 + R() * 0.5, y0 = -0.7 + R() * 0.7; lock(g, [[q * a * 0.85, y0], [q * (a + 0.22), y0 + 1.1], [q * (a + 0.1 + R() * 0.22), y0 + 2.3], [q * (a + 0.05 + R() * 0.45), y0 + 3.8 + R()]], 0.15 + R() * 0.08, H, { hi: 0.3 + R() * 0.25, hw: 0.035, sd: i, soft: 1, line: i % 3 ? 0 : 1 }); } }
  else g.poly(curve([[-0.9, -1.25], [-1.12, -0.6], [-1.08, 0.2], [-0.84, 0.95], [0.84, 0.95], [1.06, 0.2], [1.1, -0.6], [0.85, -1.25], [0, -1.62]], true), H[1]);
  if (o.tail) for (let i = 0; i < 12; i++) { const q = i / 11, k = o.tail; lock(g, [[-0.1, -1.8], [-0.85 - q * 0.5, -2.12 + q * 0.4], [-1.75 - q * 0.4 * k, -1.35 + q * 0.7], [-2.2 + q * 0.4, 0.2 + q * 0.5], [-2.7 + q * 0.7, 1.9 * k + R()]], 0.19, H, { hi: 0.36 + 0.06 * R(), hw: 0.05, sd: i, line: i & 1 }); }

  // ---- 목·옷깃
  const N = T * 0.1;
  g.poly(curve([[-0.56 + N, 0.8], [-0.55 + N, 1.6], [-0.72, 1.98], [-1.2, 2.24], [-0.2, 3.4], [0.5, 3.4], [1.2, 2.24], [0.72, 1.98], [0.57 + N, 1.6], [0.58 + N, 0.8]], true), (x, y) => { const p = (y - cy) / u, q = (x - cx) / u; const v = p < 1.74 + q * 0.2 ? 2 : q < -0.12 + 0.25 * (p - 1.6) ? 3 : 4; return SK[v]; });
  g.stroke(curve([[0.44 + N, 1.6], [0.24, 2.0], [0.06, 2.3]]), 1, SK[2]); g.stroke(curve([[-0.38 + N, 1.62], [-0.2, 2.04], [-0.04, 2.3]]), 1, SK[2]); g.stroke([[-0.52, 2.26], [-0.12, 2.38]], 1, SK[2]); g.poly(curve([[0.0 + N, 1.84], [0.09 + N, 1.92], [0.03 + N, 2.03], [-0.05 + N, 1.93]], true), SK[3]); g.stroke([[0.14, 2.38], [0.56, 2.24]], 1, SK[2]);
  const fold = (pts, cols, sh) => g.poly(curve(pts, true, 6), (x, y) => { const q = (x - cx) / u, p = (y - cy) / u, a = Math.atan2(p - 1.2, Math.abs(q) - 0.1), v = Math.sin(a * 13 + sh) * 0.42 + Math.sin(a * 29 + sh * 3) * 0.2 + (q > 0 ? 0.55 : -0.05) - (p - 2) * 0.22; return cols[v > 0.42 ? 3 : v > -0.12 ? 2 : v > -0.5 ? 1 : 0]; });
  fold([[-3.4, 4.2, 1], [-3.1, 2.7], [-1.9, 2.16], [-1.04, 1.86], [-0.7, 1.9, 1], [0.2, 3.3, 1], [0.2, 4.2, 1]], cl, 0.4); fold([[3.4, 4.2, 1], [3.1, 2.65], [1.9, 2.1], [1.06, 1.84], [0.72, 1.88, 1], [-0.16, 3.2, 1], [-0.4, 4.2, 1]], cl, 2.2);
  for (const [s, c] of [[1, inn], [-1, inn]]) { const q = [[s * 0.6, 1.82, 1], [s * 0.34, 2.4], [-s * 0.14, 3.25, 1], [-s * 0.32, 3.6, 1], [s * 0.08, 3.6, 1], [s * 0.62, 2.62], [s * 0.86, 1.86, 1]]; g.poly(curve(q, true, 6), (x, y) => c[(x - cx) / u > 0 ? 2 : 1]); g.stroke(curve(q.slice(0, 4)), 1, c[0]); g.stroke(curve(q.slice(4)), 1, c[3]); }

  // ---- 귀
  for (const s of [-1, 1]) { const e = s * (0.99 + T * s * -0.02); g.poly(curve([[e, -0.12], [e + s * 0.15, -0.22], [e + s * 0.17, 0.12], [e + s * 0.07, 0.5], [e - s * 0.05, 0.5]], true), SK[s > 0 ? 4 : 2]); g.stroke(curve([[e + s * 0.03, -0.08], [e + s * 0.11, -0.08], [e + s * 0.08, 0.26]]), 1, SK[s > 0 ? 2 : 1]); }
  // ---- 얼굴
  const jx = T * 0.13, J = o.jaw ?? 0, con = [[-0.96 - T * 0.03, -0.5], [-0.955, 0.05], [-0.895, 0.5], [-0.765 - J + jx * 0.4, 0.96], [-0.45 + jx, 1.36], [-0.17 + jx, 1.55], [0.17 + jx, 1.55], [0.45 + jx, 1.36], [0.765 + J + jx * 0.4, 0.96], [0.895, 0.5], [0.955, 0.05], [0.96 - T * 0.03, -0.5], [0.8, -1.15], [0, -1.45], [-0.8, -1.15]], oc = curve(con, true, 10);
  g.poly(oc, (x, y) => { // 달빛은 오른쪽 위에서 — 왼뺨과 턱 밑에 그늘
    const X = (x - cx) / u, Y = (y - cy) / u, q = X * ct + (Y - 1) * st, p = -X * st + (Y - 1) * ct + 1, e = q - T * 0.3; const edge = -0.6 + 0.1 * Math.sin(p * 3.2 + 0.6) + (p > 0.55 ? (p - 0.55) * 0.52 : 0) + (p < -0.1 ? -0.1 : 0);
    if (e < edge - 0.1) return SK[2]; if (e < edge) return dith(x, y) > (e - edge + 0.1) * 10 ? SK[2] : SK[3]; if (e < edge + 0.13) return SK[3];
    const r0 = 0.93 - Math.max(0, p - 0.2) * 0.42 - Math.max(0, p - 0.9) * 0.55; return q > r0 - 0.09 && p > 0.3 ? SK[3] : p > 0.27 && p < 0.33 && e > 0.36 && e < 0.68 ? SK[5] : SK[4];
  });
  g.stroke(curve(con.slice(0, 12), false, 10), t => 1 + 0.5 * Math.sin(t * 3.14), t => (t < 0.55 ? LINE : LINE2));
  // 뺨 홍조
  for (const s of [-1, 1]) { const [bx] = face(s * 0.56, 0); g.poly(curve([[bx - 0.2, 0.5], [bx, 0.43], [bx + 0.2, 0.5], [bx, 0.6]], true), (x, y) => (dith(x, y) < 0.13 ? rgb("#ecb6b0") : 0)); }

  // ---- 눈
  const E = { w: 0.28, h: 0.12, up: 0.05, lid: 0, open: 1, ...o.eye }, ir = C(E.iris);
  for (const s of [-1, 1]) {
    const x0 = s * (0.45 - E.w * 0.92), x1 = s * (0.45 + E.w * 1.06), my = 0.13, hh = E.h * E.open, top = [[x0, my + 0.035, 1], [lerp(x0, x1, 0.3), my - hh * 0.82], [lerp(x0, x1, 0.62), my - hh], [x1, my - E.up, 1]], bot = [[x1, my - E.up, 1], [lerp(x0, x1, 0.72), my + hh * 0.62], [lerp(x0, x1, 0.38), my + hh * 0.72], [x0, my + 0.035, 1]];
    if (E.open > 0.15) {
      const eye = curve(F([...top, ...bot.slice(1, -1)]), true, 8); g.poly(eye, rgb("#f6f1f4"));
      const mask = new Uint8Array(w * h), M2 = new Pix(w, h); M2.f = g.f; M2.poly(eye, 1); for (let i = 0; i < mask.length; i++) mask[i] = M2.px[i]; // 눈동자는 흰자 안에만
      const [ix, iy] = rot(...face(s * 0.45 + (o.gaze ?? T * 0.07), my - hh * 0.12)), r = E.h * 1.1 * u, rx = r * 0.86;
      for (let y = Math.floor(iy - r); y <= iy + r; y++) for (let x = Math.floor(ix - rx); x <= ix + rx; x++) { if (x < 0 || y < 0 || x >= w || y >= h || !mask[y * w + x]) continue; const a = (x + 0.5 - ix) / rx, b = (y + 0.5 - iy) / r, d = Math.hypot(a, b); if (d > 1) continue; g.px[y * w + x] = d > 0.84 ? LINE : d < 0.36 ? rgb("#1b0c20") : b > 0.25 ? ir[2] : b > -0.15 ? ir[1] : ir[0]; }
      const gl = Math.max(1, Math.round(u * 0.035)); for (let j = 0; j < gl + 1; j++) for (let i = 0; i < gl; i++) if (mask[(Math.floor(iy - r * 0.42) + j) * w + Math.floor(ix + rx * 0.2) + i]) g.set(ix + rx * 0.2 + i, iy - r * 0.42 + j, rgb("#ffffff")); if (gl > 1) g.set(ix - rx * 0.45, iy + r * 0.42, ir[3] ?? rgb("#ffffff"));
      g.poly(curve(F([...top, [lerp(x0, x1, 0.62), my - hh * 0.6], [lerp(x0, x1, 0.3), my - hh * 0.42]]), true, 8), (x, y) => (mask[y * w + x] ? mix(g.px[y * w + x], rgb("#6a4a78"), 0.5) : 0)); // 눈꺼풀 그늘
    }
    const lash = curve(F([...top.slice(0, 3), [x1, my - E.up], [x1 + s * 0.07, my - E.up - 0.055]]), false, 9); g.stroke(lash, t => u * (0.022 + 0.04 * Math.sin(Math.min(1, t * 1.15) * 2.2)), LINE);
    g.stroke(curve(F([[lerp(x0, x1, 0.12), my - hh * 0.9 - 0.045], [lerp(x0, x1, 0.55), my - hh - 0.085], [lerp(x0, x1, 0.98), my - E.up - 0.085]])), 1, SK[1]); // 쌍꺼풀
    g.stroke(curve(F(bot.slice(0, 3))), 1, SK[1]); g.stroke(F([[x1, my - E.up], [lerp(x0, x1, 0.8), my + hh * 0.42]]), 1, LINE);
    const B = { y: -0.2, tilt: 0.09, w: 0.062, ...o.brow }, b0 = s * 0.17, b1 = s * 0.84; g.stroke(curve(F([[b0, B.y + B.tilt], [lerp(b0, b1, 0.38), B.y + B.tilt * 0.45], [lerp(b0, b1, 0.74), B.y - 0.05], [b1, B.y + 0.03]]), false, 9), t => u * B.w * (t < 0.12 ? 0.6 + t * 3.3 : 1 - Math.max(0, t - 0.5) * 1.7), B.c ? rgb(B.c) : H[0]);
    g.poly(curve(F([[s * 0.16, 0.0], [s * 0.2, -0.08], [s * 0.3, -0.05], [s * 0.2, 0.08]]), true), s < 0 ? SK[2] : SK[3]); // 눈머리 그늘
  }
  // ---- 코·입
  const nx = T * 0.18; g.stroke(curve([[-0.055 + nx, 0.12], [-0.05 + nx, 0.42], [-0.1 + nx, 0.66]]), Math.max(1, u * 0.03), SK[3]); g.poly(curve([[-0.12 + nx, 0.71], [0.0 + nx * 1.1, 0.65], [0.11 + nx, 0.71], [0.02 + nx, 0.785]], true), SK[2]); g.stroke([[-0.1 + nx, 0.74], [-0.04 + nx, 0.765]], 1, SK[1]); g.stroke([[0.05 + nx, 0.765], [0.11 + nx, 0.74]], 1, SK[1]); g.stroke(curve([[0.045 + nx, 0.1], [0.06 + nx, 0.42], [0.035 + nx, 0.6]]), Math.max(1, u * 0.022), SK[5]); g.set(...rot(0.03 + nx, 0.64), rgb("#ffffff"));
  const m = o.mouth ?? 0, mx = T * 0.15, my = 1.06, L1 = rgb("#8a3a52"), L2 = rgb("#c9747c"), L3 = rgb("#e8a19c");
  g.poly(curve([[-0.2 + mx, my - m * 0.03, 1], [-0.06 + mx, my - 0.042], [mx, my - 0.026], [0.06 + mx, my - 0.042], [0.21 + mx, my - m * 0.045, 1], [mx, my + 0.02]], true), L2); g.poly(curve([[-0.13 + mx, my + 0.015], [mx, my + 0.02], [0.14 + mx, my + 0.015], [0.02 + mx, my + 0.095]], true), L3);
  g.stroke(curve([[-0.22 + mx, my - m * 0.035], [-0.07 + mx, my + 0.012], [mx, my + 0.004], [0.08 + mx, my + 0.012], [0.23 + mx, my - m * 0.055]]), 1, L1); g.stroke([[-0.07 + mx, 1.25], [0.09 + mx, 1.25]], 1, SK[3]);

  // ---- 앞머리
  const sh = (pts, d) => { g.poly(curve(pts.map(p => [p[0] - 0.05, p[1] + d]), true), (x, y) => { const c = g.px[y * w + x], i = SK.indexOf(c); return i >= 3 ? SK[i - 1] : 0; }); }; // 이마에 지는 그늘
  const cap = [[-1.04, -0.32, 1], [-1.13, -0.85], [-0.86, -1.4], [-0.3, -1.68], [0.3, -1.68], [0.86, -1.4], [1.12, -0.85], [1.03, -0.32, 1], [0.86, -0.72], [0.4, -0.98], [o.part ?? 0.1, -1.05], [-0.4, -0.98], [-0.86, -0.72]]; sh([[-0.98, -0.3], [-0.8, -0.95], [0, -1.1], [0.8, -0.95], [0.98, -0.3], [0.7, -0.62], [0, -0.78], [-0.7, -0.62]], 0.1);
  g.poly(curve(cap, true, 8), H[2]);
  const pt = o.part ?? 0.1; for (let i = 0; i < 24; i++) { const q = 1 - (i >> 1) / 11.5, e = i & 1 ? 1 : -1; lock(g, [[pt * (1 - q) + e * q * 1.06, -1.04 + 0.62 * q * q], [pt * (1 - q) * 0.8 + e * q * 1.0, -1.34 + 0.42 * q * q], [e * q * 0.34, -1.74]], 0.075, H, { hi: 0.36, hw: 0.13, sd: i * 0.4, root: 0.8, line: i % 4 < 2 ? 1 : 0 }); } // 이마에서 정수리로 빗어 올린 결
  if (o.crown) { // 머리 꼭대기: 상투와 관
    const by = -1.74; g.poly(curve([[-0.28, by + 0.12], [-0.33, by - 0.2], [-0.16, by - 0.42], [0.13, by - 0.43], [0.32, by - 0.2], [0.28, by + 0.12]], true), H[2]); for (let i = 0; i < 6; i++) lock(g, [[-0.26 + i * 0.105, by + 0.1], [-0.28 + i * 0.112, by - 0.18], [-0.12 + i * 0.05, by - 0.4]], 0.07, H, { hi: 0.5, hw: 0.12, sd: i, line: i & 1 });
    const K = C(o.crown); g.poly([[-0.29, by + 0.16], [-0.33, by + 0.0], [-0.17, by - 0.04], [0, by - 0.17], [0.17, by - 0.04], [0.33, by + 0.0], [0.29, by + 0.16]], (x, y) => K[(x - cx) / u > 0.12 ? 2 : (x - cx) / u > -0.2 ? 1 : 0]); g.stroke([[-0.33, by + 0.0], [-0.17, by - 0.04], [0, by - 0.17], [0.17, by - 0.04], [0.33, by + 0.0]], 1, K[3]); g.stroke([[-0.29, by + 0.16], [0.29, by + 0.16]], 1, LINE); g.stroke([[-0.56, by + 0.07], [0.6, by + 0.03]], Math.max(1, u * 0.028), K[2]); blossom(g, 0.0, by + 0.04, 0.1, 0.3);
  }
  if (o.band) { const K = C(o.band), q = x => -0.7 - 0.12 * (1 - x * x); g.poly(curve([[-1.02, q(1) + 0.12], [-0.5, q(0.5) + 0.15], [0, q(0) + 0.15], [0.5, q(0.5) + 0.15], [1.02, q(1) + 0.12], [1.04, q(1) - 0.12], [0.5, q(0.5) - 0.12], [0, q(0) - 0.12], [-0.5, q(0.5) - 0.12], [-1.04, q(1) - 0.12]], true), (x) => K[(x - cx) / u > 0.2 ? 2 : 1]); g.stroke(curve([[-1.04, q(1) - 0.12], [-0.5, q(0.5) - 0.12], [0, q(0) - 0.12], [0.5, q(0.5) - 0.12], [1.04, q(1) - 0.12]]), 1, K[3]); g.stroke(curve([[-1.02, q(1) + 0.13], [-0.5, q(0.5) + 0.16], [0, q(0) + 0.16], [0.5, q(0.5) + 0.16], [1.02, q(1) + 0.13]]), 1, SK[1]); } // 영웅건
  for (const [i, [w0, ...b]] of BANGS[o.bangs].entries()) { const e = b[b.length - 1][0] < pt ? -1 : 1, q = b.map((p, n) => [p[0] + (o.blow ?? 0) * (n / b.length) ** 2 * (p[1] > 0.4 ? 1 : 0.35), p[1]]); if (b[b.length - 1][1] < 1.3) sh(curve(q).concat(curve(q.map(p => [p[0] + e * 0.06 + w0 * 0.8, p[1]])).reverse()), 0.07); lock(g, q, w0, H, { hi: 0.4, hw: 0.075, sd: i * 3, root: 0.3 }); }
  if (o.ribbon) { const K = C(o.ribbon); for (const q of [0, 1]) { const p = curve([[-0.4, -1.72], [-1.2, -2.0 + q * 0.3], [-2.0, -1.5 + q * 0.5], [-2.9, -1.9 + q * 0.9]], false, 12); g.stroke(p, t => u * (0.12 - 0.02 * t), t => K[Math.sin(t * 9 + q) > 0.2 ? 2 : 1]); g.stroke(p.map(e => [e[0], e[1] - 0.05]), 1, K[3]); } }
  return g;
}

/** 다섯 잎 매화 한 송이(얼굴 컷 단위) */
export function blossom(g, x, y, r, a0 = 0, P = ["#7c1838", "#c93a5c", "#f08aa0", "#ffd9dc"]) {
  const c = C(P); for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * 6.283, q = [x + Math.sin(a) * r * 0.58, y - Math.cos(a) * r * 0.58], o = []; for (let k = 0; k < 12; k++) o.push([q[0] + Math.cos((k / 12) * 6.283) * r * 0.5, q[1] + Math.sin((k / 12) * 6.283) * r * 0.5]); g.poly(o, c[i === 1 || i === 2 ? 2 : 1]); }
  const o = []; for (let k = 0; k < 8; k++) o.push([x + Math.cos(k * 0.785) * r * 0.2, y + Math.sin(k * 0.785) * r * 0.2]); g.poly(o, rgb("#ffe6a0"));
}

const WHITE = ["#5d5a86", "#8f8db6", "#c9c8e2", "#f3f1fb"], PLUM = ["#3d0f2c", "#7a1b3e", "#b8325a", "#ea6f86"], VIO = ["#22153f", "#43296a", "#6d469a", "#a07fd0"];
export const FACES = {
  // 대사형: 높이 묶은 검은 머리, 서늘하고 곧은 눈
  first: { seed: 5, turn: 0.45, tilt: -0.05, tail: 1, bangs: "curtain", part: 0.12, H: ["#0a091a", "#14132c", "#232444", "#46507e", "#9fb2dc"], eye: { w: 0.29, h: 0.128, up: 0.08, iris: ["#3a1430", "#8c2f52", "#e06a80", "#ffd0d0"] }, brow: { y: -0.2, tilt: 0.13, w: 0.085 }, mouth: 0.1, cloth: WHITE, inner: PLUM, crown: ["#4c4f78", "#8f97bd", "#d6def0", "#ffffff"], ribbon: ["#4d0f2c", "#8e1f42", "#d8415f", "#ff93a0"], blow: -0.12 },
  // 둘째: 풀어 내린 은빛 머리, 웃음기 있는 긴 눈
  second: { seed: 9, turn: -0.3, tilt: 0.06, bangs: "sweep", part: 0.34, H: ["#24243f", "#4a4f74", "#7f8ab0", "#b9c6e2", "#f4f8ff"], eye: { w: 0.305, h: 0.115, up: 0.07, iris: ["#231a4c", "#4e46a0", "#8f97ea", "#e2e6ff"] }, brow: { y: -0.2, tilt: 0.08, w: 0.066, c: "#3b3d60" }, mouth: 1, cloth: WHITE, inner: VIO, crown: ["#5b3d1c", "#a97a34", "#ecc56a", "#fff1b8"], blow: -0.1 },
  // 막내: 짧은 앞머리에 붉은 영웅건, 불꽃 같은 눈
  third: { seed: 14, turn: 0.12, tilt: 0.05, hair: "short", tail: 0.55, jaw: 0.02, bangs: "tousle", part: -0.05, H: ["#120a12", "#25151f", "#40252e", "#7a4a44", "#d59a78"], eye: { w: 0.29, h: 0.142, up: 0.06, iris: ["#3c1d14", "#8a4d28", "#d99a50", "#ffe6b0"] }, brow: { y: -0.2, tilt: 0.14, w: 0.096 }, mouth: 0.8, cloth: WHITE, inner: PLUM, band: ["#4d0f2c", "#8e1f42", "#d8415f", "#ff93a0"], blow: -0.05 },
};
