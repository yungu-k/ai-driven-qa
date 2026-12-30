// 골짜기 — 1108년 정월 해 질 녘, 가한촌 병목(甁項)의 좁은 길. 하늘·산·숲·눈밭을 층마다 한 번만 그려 두고 옆으로 이어 붙인다.
import { rgb, mix, Fig } from "./raster.js";

export const rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const h2 = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const sm = t => t * t * (3 - 2 * t), md = (a, n) => ((a % n) + n) % n;
/** 가로로 P 칸마다 이어지는 잡음 */
export function noise(x, y, cx, cy, P, s) { const n = Math.max(1, Math.round(P / cx)); x = (x / P) * n; y /= cy; const X = Math.floor(x), Y = Math.floor(y), u = sm(x - X), v = sm(y - Y), g = (a, b) => h2(md(a, n), b, s); return (g(X, Y) * (1 - u) + g(X + 1, Y) * u) * (1 - v) + (g(X, Y + 1) * (1 - u) + g(X + 1, Y + 1) * u) * v; }
export const fbm = (x, y, cx, cy, P, s, o = 4) => { let a = 0, w = 0.5, t = 0; for (let i = 0; i < o; i++) { a += w * noise(x, y, cx, cy, P, s + i * 17); t += w; w /= 2; cx /= 2; cy /= 2; } return a / t; };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const dith = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
/** 0..1 → 색띠. 띠가 만나는 좁은 자리만 섞는다(w) */
export const band = (cols, v, x, y, w = 0.3) => { const n = cols.length, t = Math.min(n - 1.001, Math.max(0, v * n - 0.5)), i = Math.floor(t), f = t - i, e = (f - 0.5) / w + 0.5; return cols[Math.min(n - 1, i + (e > dith(x, y) ? 1 : 0))]; };
const C = a => a.map(rgb);

export class Layer { constructor(w, h) { this.w = w; this.h = h; this.px = new Uint32Array(w * h); } set(x, y, c) { x = md(Math.floor(x), this.w); y = Math.floor(y); if (y >= 0 && y < this.h) this.px[y * this.w + x] = c; } get(x, y) { return y < 0 || y >= this.h ? 0 : this.px[Math.floor(y) * this.w + md(Math.floor(x), this.w)]; } }

const SKY = C(["#17143a", "#1f1845", "#2c1d52", "#3d235c", "#532a63", "#6d3165", "#893a62", "#a6465c", "#c25755", "#da6d4f", "#ec874f", "#f7a258", "#fdbc69", "#ffd486"]);

export function makeWorld(W, H, S, GY, seed = 11) {
  const R = rng(seed), k = S / 108, hz = Math.round(GY - 0.3 * S); // hz: 눈밭 위 끝
  const horizon = Math.round(GY - 0.62 * S), sun = { x: Math.round(W * (W > H ? 0.7 : 0.66)), y: Math.round(horizon - 0.92 * S), r: Math.round(0.43 * S) };
  // ---------------- 하늘(안 움직인다)
  const sky = new Layer(W, horizon + 40);
  for (let y = 0; y < sky.h; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot((x - sun.x) * 0.62, y - sun.y) / (S * 2.7), v = Math.pow(Math.min(1, y / horizon), 1.25) * 0.8 + 0.42 * Math.exp(-d * d * 1.7) - 0.02;
    let c = band(SKY, v, x, y, 0.36);
    // 길게 누운 구름: 밑이 해를 받는다
    const cy = y + 6 * Math.sin(x / (70 * k)), n = fbm(x + 900, cy, 150 * k, 15 * k, 4096, 5, 4), th = 0.55 + 0.1 * Math.abs(y / horizon - 0.55), e = n - th;
    if (e > 0 && y < horizon - 6) { const u = fbm(x + 900, cy + 4 * k, 150 * k, 15 * k, 4096, 5, 4) - th, near = Math.exp(-d * d * 1.1); const lit = u < e - 0.012; const s = Math.min(SKY.length - 1, Math.round(v * 13 + (lit ? 1.4 + 2.2 * near : -1.3 - 1.4 * near))); c = SKY[Math.max(0, s)]; }
    const r = Math.hypot(x - sun.x, y - sun.y); if (r < sun.r) { const cut = Math.sin((y - sun.y) * 0.9) > 0.86 && y > sun.y + sun.r * 0.1; if (!cut) c = r < sun.r * 0.72 ? rgb("#fff6d2") : r < sun.r * 0.9 ? rgb("#ffecb2") : rgb("#ffdc90"); }
    sky.px[y * W + x] = c;
  }
  if (H > W) for (let i = 0; i < 26; i++) sky.set(R() * W, R() * horizon * 0.34, rgb(i % 3 ? "#5b4a86" : "#a390bd")); // 폰: 하늘이 길어 이른 별
  // ---------------- 산 두 겹
  const ridge = (P, top, amp, cx, s) => x => top - amp * (1 - Math.abs(2 * fbm(x, 3, cx, 9, P, s, 5) - 1)) + amp * 0.42;
  const mount = (P, hh, base, amp, cx, s, cols, rim) => {
    const L = new Layer(P, hh), f = ridge(P, base, amp, cx, s);
    for (let x = 0; x < P; x++) { const y0 = Math.floor(f(x)); for (let y = Math.max(0, y0); y < hh; y++) {
      const q = (y - y0) / (amp * 1.3), wide = f(x + 14 * k) - f(x - 14 * k), sd = (wide < 0 ? -1 : 1) * Math.max(0.45, Math.min(1, Math.abs(wide) / (9 * k))), fold = fbm(x - (y - base) * 0.8, y, cx * 0.2, 30 * k, P, s + 40, 4), slope = f(x + 3) - f(x - 3); // 골: 오른쪽 비탈이 해를 받는다
      const top = Math.exp(-(y - y0) / (9 * k)); let v = 0.36 + (fold - 0.5) * 1.5 + (sd * 0.1 + (slope > 0 ? 0.16 : -0.1)) * top - q * 0.12; v = v * (1 - Math.min(1, q * 0.8)) + 0.62 * Math.min(1, q * 0.8); // 아래로 갈수록 안개
      let c = band(cols, v, x, y, 0.22); if (y - y0 < 1 + (slope > 1 ? 1 : 0) && slope > -0.6) c = rim; L.px[y * P + x] = c; } }
    return L;
  };
  const m1 = mount(Math.round(900 * k), horizon + 30, horizon - 0.5 * S, 0.62 * S, 190 * k, 21, C(["#6c3563", "#7f3d66", "#954967", "#ad5a68", "#c57068", "#d98a6c"]), rgb("#ffc489"));
  const m2 = mount(Math.round(1100 * k), hz + 10, horizon - 0.12 * S, 0.5 * S, 130 * k, 61, C(["#351c4a", "#43224f", "#552b57", "#6b375e", "#844664", "#a35a69"]), rgb("#f2a070"));
  // ---------------- 나무
  const pine = (L, x, by, h, p, sd) => { // 전나무: 층층 처진 가지 + 눈
    const r = rng(sd), w = h * (0.19 + r() * 0.05), n = Math.max(5, Math.round(h / (8.5 * k))); x = Math.round(x);
    for (let y = 0; y < h; y++) { const t = y / h, q = t * n, f = q - Math.floor(q), hw = (0.1 + t) * w * (0.42 + 0.62 * f) + 1, jl = h2(sd, y, 3) * 3.2 * k, jr = h2(sd, y, 4) * 3.2 * k, sag = f * 1.5;
      for (let dx = -Math.round(hw + jl); dx <= Math.round(hw + jr); dx++) { const e = Math.abs(dx) / (hw + 0.01), sn = f < 0.34 + 0.2 * h2(Math.floor((x + dx) / 2), Math.floor(q), sd) && h2(Math.floor((x + dx) / 3), Math.floor(q) * 3, sd + 1) > 0.28 - e * 0.2, right = dx > hw * 0.35;
        L.set(x + dx, by - h + y + sag * e, sn ? (right ? p[4] : p[3]) : right && e > 0.75 ? p[2] : h2(x + dx, y >> 1, sd) > 0.72 ? p[1] : p[0]); } }
    for (let y = 0; y < h * 0.06 + 2; y++) for (let d = -1; d <= 1; d++) L.set(x + d, by + y - 1, p[0]);
  };
  const branch = (L, x, y, a, l, w, p, r) => { // 잎 진 나무 가지
    const n = Math.max(2, Math.round(l)); let X = x, Y = y; for (let i = 0; i < n; i++) { X += Math.cos(a); Y -= Math.sin(a); a += (r() - 0.5) * 0.16; const ww = Math.max(1, Math.round(w * (1 - (i / n) * 0.7))); for (let j = 0; j < ww; j++) L.set(X + j, Y, j === ww - 1 && ww > 1 ? p[2] : p[0]); if (ww < 3 && Math.abs(Math.cos(a)) > 0.45 && r() < 0.75) L.set(X, Y - 1, p[3]); if (i > n * 0.25 && r() < 3.4 / n && l > 7) branch(L, X, Y, a + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.5), l * (0.4 + r() * 0.25), ww * 0.6, p, r); }
  };
  const trunk = (L, x, by, h, w, p, sd, br = 7) => { // 굵은 줄기: 왼쪽에 눈, 오른쪽은 석양
    const r = rng(sd), lean = (r() - 0.5) * 0.08;
    for (let i = 0; i < br; i++) { const y = by - h * (0.34 + 0.6 * (i / br) + r() * 0.05), sd2 = r() < 0.5 ? -1 : 1; branch(L, x + lean * (by - y), y, sd2 > 0 ? 0.35 + r() * 0.5 : Math.PI - 0.35 - r() * 0.5, h * (0.2 + r() * 0.12), w * 0.36, p, r); }
    for (let y = 0; y <= h; y++) { const t = y / h, ww = Math.max(1, w * (1 - t * 0.55) * Math.min(1, (1 - t) * 2.6 + 0.12) * (1 + 0.5 * Math.exp(-y / (5 * k)))), c = x + lean * y; for (let d = -ww / 2; d < ww / 2; d++) { const u = d / ww + 0.5, b = h2(Math.floor((c + d) / 2), Math.floor((by - y) / 5), sd); L.set(c + d, by - y, u > 0.86 ? p[4] : u > 0.68 ? p[2] : u < 0.2 && fbm(y, x, 13, 5, 512, sd, 2) > 0.45 ? p[3] : b > 0.7 ? p[1] : p[0]); } }
    for (const a of [1.15, 1.6, 2.05]) branch(L, x + lean * h * 0.94, by - h * 0.94, a + (r() - 0.5) * 0.2, h * (0.12 + r() * 0.08), w * 0.24, p, r); // 우듬지: 뚝 끊기지 않게 잔가지로 끝낸다(세로 화면)
  };
  const haze = (a, b, t) => a.map(c => mix(c, b, t)), WD = C(["#120d1e", "#1f1629", "#5a3238", "#7a739f", "#ffb673"]), AIR = rgb("#8d4a66");
  // ---------------- 먼 숲(0.3) · 가까운 숲(0.6)
  const P1 = Math.round(1000 * k), far = new Layer(P1, hz + 14), pf = haze(C(["#1e1534", "#2a1c40", "#7a4258", "#8d86b4", "#ffb27c"]), AIR, 0.46);
  for (let i = 0; i < 74; i++) pine(far, (i / 74) * P1 + R() * 9, hz - 6 * k + R() * 10 * k, (0.42 + R() * 0.52) * S, pf, 300 + i);
  for (let x = 0; x < P1; x++) for (let y = hz - Math.round(26 * k); y < far.h; y++) { const f = (y - hz + 26 * k) / (34 * k) + (noise(x, y, 60 * k, 9 * k, P1, 9) - 0.5) * 0.8; if (f > dith(x, y)) { const c = far.get(x, y); far.set(x, y, c ? mix(c, rgb("#b5657a"), 0.55) : rgb("#b5657a")); } }
  const P2 = Math.round(1300 * k), mid = new Layer(P2, hz + Math.round(16 * k)), pm = haze(WD, AIR, 0.17);
  for (let i = 0; i < 15; i++) pine(mid, (i + R() * 0.7) * (P2 / 15), hz + 5 * k + R() * 5 * k, (0.8 + R() * 0.75) * S, haze(WD, AIR, 0.24), 700 + i);
  for (let i = 0; i < 9; i++) trunk(mid, (i + 0.2 + R() * 0.6) * (P2 / 9), hz + 9 * k, (2.1 + R() * 1.2) * S, (7 + R() * R() * 17) * k, pm, 800 + i, 9);
  // ---------------- 눈밭(1.0). 칸 색 알파 끝 비트 1 = 그림자를 받을 수 있는 자리
  const P3 = Math.round(1600 * k), up = Math.round(15 * k), gh = H - hz + up, ground = new Layer(P3, gh), SN = C(["#3c3570", "#4c447f", "#5f558f", "#77689c", "#9680a4", "#bb97a3", "#dfb09b", "#ffcf9f"]);
  const tree = Array.from({ length: 11 }, () => ({ x: R() * P3, w: (7 + R() * 12) * k }));
  for (let y = 0; y < gh; y++) { const d = Math.max(0, y - up) / (gh - up), sc = 0.5 + d * 1.6; for (let x = 0; x < P3; x++) { if (y < up - 13 * k * (fbm(x, 2, 90 * k, 9, P3, 91, 4) - 0.32) * 1.5) continue;
    const a = fbm(x, y * 1.0, 120 * k * sc, 13 * k * sc, P3, 70, 4), b = fbm(x + 4, y + 2.4 * sc, 120 * k * sc, 13 * k * sc, P3, 70, 4), g = (a - b) * 9; // 결의 기울기
    let v = 0.6 - d * 0.34 + g * 0.5 + (a - 0.5) * 0.5; for (const t of tree) { const dx = md(x + y * 2.5 - t.x + P3 / 2, P3) - P3 / 2; if (Math.abs(dx) < t.w * (0.6 + d)) v -= 0.2; } // 숲 그림자: 왼쪽 앞으로
    if (h2(Math.floor(x / 2), y, 5) > 0.9965 && d > 0.05) v += 0.4; // 눈 반짝
    ground.px[y * P3 + x] = band(SN, v, x, y, 0.16); } }
  for (let i = 0; i < 34; i++) { const x = R() * P3, r = (6 + R() * R() * 17) * k, y = up + (R() * 7 - 1) * k; for (let a = -r; a <= r; a++) { const h = Math.sqrt(1 - (a / r) ** 2) * r * 0.62 * (0.75 + 0.5 * h2(Math.floor((x + a) / 3), i, 2)); for (let j = 0; j < h; j++) { const e = j / h; ground.set(x + a, y - j, e > 0.62 ? (a > r * 0.3 ? pm[4] : pm[3]) : a > r * 0.7 ? pm[2] : h2(Math.floor((x + a) / 2), j >> 1, i) > 0.6 ? pm[1] : pm[0]); } } } // 눈 덮인 덤불(叢薄)
  for (let i = 0; i < 190; i++) { const x = R() * P3, y = up + 5 * k + R() * R() * gh * 0.8, w = (2 + R() * 3) * k, dk = SN[0]; for (let j = 0; j < w; j++) { ground.set(x + j, y, dk); if (j < w - 1) ground.set(x + j, y + 1, SN[6]); } } // 발자국
  for (let i = 0; i < 90; i++) { const x = R() * P3, y = up + 3 * k + R() * gh * 0.66, n = 3 + R() * 5; for (let j = 0; j < n; j++) { const l = (4 + R() * 9) * k * (0.6 + y / gh), a = 1.1 + R() * 0.9; for (let q = 0; q < l; q++) ground.set(x + j * 1.6 + Math.cos(a) * q - q * q * 0.02, y - Math.sin(a) * q, q > l * 0.6 ? rgb("#d99561") : rgb("#4a2f3f")); } } // 마른 풀
  // 꽂힌 화살 · 버려진 방패
  for (let i = 0; i < 20; i++) { const x = R() * P3, y = up + 6 * k + R() * gh * 0.45, a = 1.9 + R() * 0.5, l = (15 + R() * 6) * k; for (let q = 0; q < l; q++) { const X = x + Math.cos(a) * q, Y = y - Math.sin(a) * q; ground.set(X, Y, q > l * 0.72 ? rgb(i % 2 ? "#e9dccb" : "#c24a35") : rgb("#3a2430")); if (q > l * 0.72) ground.set(X + 1, Y, rgb("#8d7f93")); } }
  // ---------------- 앞(1.55): 검은 풀·가지
  const P4 = Math.round(1900 * k), fh = Math.round(0.62 * S), fore = new Layer(P4, fh), ink = C(["#0b0815", "#0b0815", "#2c1a28", "#2d2947", "#7a4238"]);
  for (let i = 0; i < 17; i++) { const x = R() * P4, m = 9 + R() * 16; for (let j = 0; j < m; j++) { const l = (12 + R() * 36) * k, a0 = 1.25 + R() * 0.75; for (let q = 0; q < l; q++) { const a = a0 + q * 0.012; fore.set(x + j * 2.4 * k + Math.cos(a) * q, fh - Math.sin(a) * q, q > l * 0.8 ? ink[4] : ink[0]); if (q < l * 0.5) fore.set(x + j * 2.4 * k + Math.cos(a) * q + 1, fh - Math.sin(a) * q, ink[0]); } } }
  for (let i = 0; i < 5; i++) branch(fore, (i + R() * 0.6) * (P4 / 5), fh, 0.9 + R() * 1.2, (44 + R() * 34) * k, 3.4 * k, ink, R);

  const L = (l, par, y0) => ({ l, par, y0 });
  const back = [L(m1, 0.05, 0), L(m2, 0.12, 0), L(far, 0.3, 0)], w = { hz, horizon, sun, sky, S, k };
  const lay = (s, { l, par, y0 }, cam) => { const { W, H, px } = s, off = md(Math.round(cam * par), l.w), a = Math.max(0, y0), b = Math.min(H, y0 + l.h); for (let y = a; y < b; y++) { const r = (y - y0) * l.w, o = y * W; for (let x = 0, u = off; x < W; x++) { const c = l.px[r + u]; if (c) px[o + x] = c; if (++u === l.w) u = 0; } } };
  w.back = (s, cam) => { s.px.set(sky.px.subarray(0, Math.min(sky.px.length, s.px.length))); for (const b of back) lay(s, b, cam); };
  w.mid = (s, cam) => lay(s, L(mid, 0.6, 0), cam);
  w.ground = (s, cam) => lay(s, L(ground, 1, hz - up), cam);
  w.fore = (s, cam) => lay(s, L(fore, 1.55, H - fh), cam);
  return w;
}
