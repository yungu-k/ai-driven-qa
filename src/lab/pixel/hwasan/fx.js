// 매화 효과 — 꽃잎·꽃송이·칼 궤적·큰 매화·검은 물결. 모두 칸에 바로 찍는다.
import { rgb, mix } from "../cheok/raster.js";
import { fbm, dith, h2 } from "../cheok/world.js";
import { clamp, lerp } from "../cheok/rig.js";
import { flower, PETAL } from "./world.js";

const C = a => a.map(rgb);
export const TRAIL = { A: C(["#ffffff", "#ffe8ee", "#ffb3c6", "#f4688e", "#bb2c60", "#5f1848"]), B: C(["#ffffff", "#f8eeff", "#e2c8ff", "#f29cc4", "#a85fc0", "#43246e"]), C: C(["#ffffff", "#fff1e4", "#ffc8b4", "#ff7a80", "#cf3358", "#651a40"]) };
const P5 = PETAL, GOLD = rgb("#ffe9a8");

/** 뒤집히며 떨어지는 꽃잎 하나. ph = 뒤집힘, s = 크기, sh = 밝기 단(1~3) */
export function petal(set, x, y, ph, s, sh) {
  const q = Math.cos(ph), w = Math.abs(q), hi = P5[Math.min(5, sh + (q > 0 ? 2 : 1))], lo = P5[sh]; x = Math.floor(x); y = Math.floor(y);
  if (s < 1.5) { set(x, y, hi); if (w > 0.5) set(x + 1, y, lo); return; }
  if (s < 2.6) { if (w > 0.66) { set(x, y, hi); set(x + 1, y, hi); set(x, y + 1, lo); set(x + 1, y - 1, hi); } else if (w > 0.3) { set(x, y, hi); set(x + 1, y, lo); set(x, y - 1, hi); } else { set(x, y, lo); set(x, y - 1, hi); } return; }
  const a = ph * 0.37, c = Math.cos(a), n = Math.sin(a), R = s, rw = Math.max(0.35, w) * s * 0.72, m = Math.ceil(R); for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const u = (i * c + j * n) / R, v = (-i * n + j * c) / rw; if (u * u + v * v > 1 || (u > 0.72 && Math.abs(v) < 0.22)) continue; set(x + i, y + j, u < -0.45 ? lo : v < -0.25 ? hi : P5[Math.min(5, sh + 1)]); }
}
/** 핀 정도 open(0..1)에 맞춘 꽃 */
export const bloom = (set, x, y, r, open, s, a) => { const q = r * open; if (q < 1) { set(x, y, P5[3]); return; } if (q < 2.4) flower(set, x, y, q < 1.7 ? 1 : 2, s); else flower(set, x, y, q, s, a); };

/** 큰 매화: 다섯 원이 겹친 꽃. 반지름 R 짜리 색판을 한 번 굽고 크기만 바꿔 찍는다 */
export function makeBig(R) {
  const n = R * 2 + 1, px = new Uint8Array(n * n), DR = 0.54, PR = 0.45; // 0 빈칸 · 1.. 색 단
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i - R) / R, y = (j - R) / R; let best = 0, bz = -1; for (let p = 0; p < 5; p++) { const a = (p / 5) * 6.283, cx = Math.sin(a) * DR, cy = -Math.cos(a) * DR, d = Math.hypot(x - cx, y - cy) / PR; if (d > 1) continue; const an = Math.atan2(x, -y) - a, w = Math.atan2(Math.sin(an), Math.cos(an)), z = 1 - Math.abs(w) + (w > 0 ? 0.2 : 0); if (z <= bz) continue; bz = z; const rr = Math.hypot(x, y), vein = Math.abs(Math.sin(w * 22)) > 0.93 && rr > 0.22 && rr < 0.86 ? -0.12 : 0; let v = 0.2 + rr * 0.72 + vein + (x * 0.5 - y * 0.35) * 0.3 - (d > 0.9 ? 0 : 0); if (d > 0.955) v = 1.2; else if (d > 0.9) v -= 0.16; best = 1 + clamp(Math.floor(v * 6 + (dith(i, j) - 0.5) * 0.7), 0, 6); }
    const rr = Math.hypot(x, y); if (rr < 0.36) { const a = Math.atan2(y, x), s = Math.abs(Math.sin(a * 9)); if (rr < 0.09) best = 9; else if (s < 0.2 && rr < 0.3 + 0.05 * Math.sin(a * 5)) best = 8; else if (rr > 0.28 + 0.05 * Math.sin(a * 5) && s < 0.42 && rr < 0.35 + 0.04 * Math.sin(a * 5)) best = 9; } px[j * n + i] = best; }
  const COL = C(["#000000", "#6b1546", "#99265a", "#cc4272", "#f0708f", "#ff9fb2", "#ffcdd6", "#fff4f4", "#ffc9a0", "#fff0b0"]);
  return { R, draw(sc, x, y, s, spin, gone = 0, white = 0) { const r = Math.round(R * s), c = Math.cos(spin) / s, q = Math.sin(spin) / s; x = Math.round(x); y = Math.round(y); for (let j = Math.max(-r, -y); j <= r && y + j < sc.H; j++) for (let i = Math.max(-r, -x); i <= r && x + i < sc.W; i++) { const u = Math.round(i * c + j * q) + R, v = Math.round(-i * q + j * c) + R; if (u < 0 || v < 0 || u >= n || v >= n) continue; const k = px[v * n + u]; if (!k) continue; if (gone && h2(u >> 1, v >> 1, 5) * 0.7 + (1 - Math.hypot(u - R, v - R) / R) * 0.3 < gone) continue; const o = (y + j) * sc.W + x + i; sc.px[o] = white ? mix(COL[k], 0xffffffff, white) : COL[k]; } },
    /** i 번째 꽃잎 테두리를 u(0..1)까지 */
    line(p, u) { const a = (p / 5) * 6.283, m = 34, o = []; for (let i = 0; i <= m * u; i++) { const t = a + Math.PI + 0.62 + (i / m) * (6.283 - 1.24); o.push([Math.sin(a) * DR * R + Math.sin(t) * PR * R, -Math.cos(a) * DR * R - Math.cos(t) * PR * R]); } return o; } };
}

// ---------------------------------------------------------------- 어두운 기운: 흐르는 잡음판 하나를 여러 곳에 쓴다
const TN = 128; let TILE; const tile = () => { if (TILE) return TILE; TILE = new Float32Array(TN * TN); for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) { const w = y / TN; TILE[y * TN + x] = fbm(x, y, 32, 26, TN, 3, 4) * (1 - w) + fbm(x, y - TN, 32, 26, TN, 3, 4) * w; } return TILE; };
export const tn = (x, y) => tile()[((y | 0) & 127) * TN + ((x | 0) & 127)];
const DK = C(["#07030f", "#150726", "#2c0f4a", "#5a1f86", "#a83cc0", "#ffb0f0"]);
/** 장로를 두른 불꽃 */
export function aura(sc, x, y, S, k, t, pw) {
  const w = 0.62 * S * (0.8 + pw * 0.4), h = 1.75 * S * (0.7 + pw * 0.45); for (let j = Math.round(-h); j < 6 * k; j++) { const Y = Math.round(y + j); if (Y < 0 || Y >= sc.H) continue; const q = -j / h; for (let i = Math.round(-w); i < w; i++) { const X = Math.round(x + i); if (X < 0 || X >= sc.W) continue; const e = Math.abs(i) / w, n = tn(i / k * 1.1 + 300, j / k * 0.8 + t * 95), v = n * 1.5 - e * e * 0.75 - q * 0.62 - 0.12 - (j > -12 * k ? (j / k + 12) * 0.045 : 0); if (v < 0.12) continue; const o = Y * sc.W + X, c = v > 0.42 ? DK[0] : v > 0.3 ? DK[1] : v > 0.22 ? DK[2] : v > 0.17 ? DK[3] : DK[4]; sc.px[o] = v > 0.3 && dith(X, Y) > 0.8 ? mix(sc.px[o], c, 0.7) : c; } }
}
/** 왼쪽으로 달리는 검은 물결. x = 앞머리 */
export function wave(sc, x, y, S, k, t, pw) { // 앞으로 말려 덮치는 물마루
  const L = 1.7 * S, hh = 1.3 * S * pw, dy = Math.round(9 * k); for (let j = 0; j < hh; j++) { const Y = Math.round(y + dy - j); if (Y < 0 || Y >= sc.H) continue; const q = j / hh, fx = S * (0.34 * Math.pow(1 - q, 2.2) - 0.42 * q * q + 0.3 * (tn(j / k * 1.4, t * 80) - 0.5)); for (let i = Math.round(fx); i < L; i++) { const X = Math.round(x + i); if (X < 0) continue; if (X >= sc.W) break; const n = tn(i / k - t * 210, j / k + t * 60 + 40), f = i / L, v = 1.16 - q * (1 + Math.max(0, f) * 0.9) + (n - 0.5) * 1.25 - Math.max(0, f) * 0.75; if (v < 0.2) continue; const ed = Math.min(v - 0.2, (i - fx) / (0.2 * S)); sc.px[Y * sc.W + X] = ed < 0.05 ? DK[5] : ed < 0.13 ? DK[4] : ed < 0.26 ? DK[3] : ed < 0.44 ? DK[2] : n > 0.52 ? DK[1] : DK[0]; } }
}
/** 땅을 덮으며 밀려오는 어둠. x0 = 왼쪽 끝 */
export function mist(sc, x0, y, S, k, t, a) {
  if (a <= 0.01) return; const top = Math.round(y - 1.5 * S), bot = Math.min(sc.H, Math.round(y + 1.5 * S)); for (let Y = Math.max(0, top); Y < bot; Y++) { const q = Math.min(1.33, (Y - top) / (1.5 * S)) - Math.max(0, (Y - y) / S - 0.45) * 1.9, o = Y * sc.W; /* 발밑 아래로는 서서히 옅어진다 — 폰은 바닥이 길어 뚝 끊기면 금이 보인다 */ let v = 0; for (let X = Math.max(0, Math.round(x0 - 0.7 * S)) & ~3; X < sc.W; X++) { if (!(X & 3)) v = (tn((X - x0) / k * 0.55 + t * 26, Y / k * 1.3 + 20) - 0.5) * 1.5 + q * 0.95 - 0.3 + Math.min(0, (X - x0) / (0.8 * S)); if (v < 0.1) continue; const d = Math.min(3, (v * a * 5 + dith(X, Y)) | 0) / 4; if (d > 0) sc.px[o + X] = mix(sc.px[o + X], DK[1], d); } }
}
/** 칸마다 흩어지며 사라지는 몸. u 0 온전 → 1 사라짐 */
export function dissolve(sc, f, X, Y, u, e0, e1) {
  const dx = Math.round(X) - f.ox, dy = Math.round(Y) - f.oy, x0 = Math.max(f.x0, -dx), x1 = Math.min(f.x1, sc.W - 1 - dx), y0 = Math.max(f.y0, -dy), y1 = Math.min(f.y1, sc.H - 1 - dy);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = f.c[y * f.w + x]; if (!c) continue; const h = tn(x * 1.7, y * 1.7) * 0.8 + h2(x, y, 3) * 0.3 - 0.1; if (h < u) continue; sc.px[(y + dy) * sc.W + x + dx] = h < u + 0.05 ? e1 : h < u + 0.11 ? e0 : c; }
}
/** 꽃잎 장막: g 0 → 1 로 화면을 덮는다 */
export function curtain(sc, g, t, k, base, dir) {
  const c = Math.max(7, Math.round(11 * k)), W = sc.W, H = sc.H, set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) sc.px[y * W + x] = v; }; if (g >= 1) { sc.px.fill(base); }
  for (let j = -1; j <= H / c + 1; j++) for (let i = -1; i <= W / c + 1; i++) { const h = h2(i, j, 9), q = g * 2.1 - (dir > 0 ? i * c / W : 1 - i * c / W) * 0.75 - h * 0.35; if (q <= 0) continue; const r = Math.min(1, q) * c * 1.15, x = i * c + (h2(i, j, 2) - 0.5) * c + Math.sin(t * 2 + h * 9) * 2, y = j * c + (h2(i, j, 4) - 0.5) * c, sh = h > 0.66 ? base : h > 0.33 ? P5[4] : P5[3]; for (let b = -r; b <= r; b++) { const w = Math.sqrt(r * r - b * b) * (0.72 + 0.28 * h); for (let a = -w; a <= w; a++) set(Math.round(x + a + b * 0.3), Math.round(y + b), a > w - 1.4 && r < c ? P5[5] : sh); } }
}
export { flower, PETAL, GOLD, lerp };
