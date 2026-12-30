// 화산 꼭대기 — 보름달, 연꽃처럼 선 화강암 봉우리, 구름바다, 외딴 바위의 정자, 쇠사슬 난간과 매화나무. 층마다 한 번만 그려 옆으로 이어 붙인다.
import { rgb, mix } from "../cheok/raster.js";
import { rng, h2, sm, noise, fbm, dith, band, Layer } from "../cheok/world.js";

const C = a => a.map(rgb), md = (a, n) => ((a % n) + n) % n;
const SKY = C(["#060920", "#090d2c", "#0d133a", "#141a4a", "#1d225b", "#29296b", "#38317a", "#4c3c88", "#654a95", "#825c9f", "#a272a8", "#c08cb2"]);
export const PETAL = C(["#5c1440", "#a02a5a", "#dd5480", "#f893ae", "#ffc9d4", "#fff0f0"]);

/** 매화 한 송이(작은 것). r 1~4 칸, s = 밝기 단(0 어두움 · 1 보통 · 2 달빛) */
export function flower(set, x, y, r, s = 1, a = 0) {
  const p = PETAL, c0 = p[s + 1], c1 = p[s + 2], c2 = p[Math.min(5, s + 3)]; x = Math.round(x); y = Math.round(y);
  if (r <= 1) { set(x, y, c1); set(x + 1, y, c2); set(x, y + 1, c0); return; }
  if (r === 2) { for (const [i, j, c] of [[0, -1, c1], [1, -1, c2], [-1, 0, c1], [2, 0, c1], [0, 1, c0], [1, 1, c1], [0, 0, c2], [1, 0, rgb("#ffe9a8")]]) set(x + i, y + j, c); return; }
  for (let i = 0; i < 5; i++) { const q = a + (i / 5) * 6.283, X = x + Math.sin(q) * r * 0.62, Y = y - Math.cos(q) * r * 0.62, R = r * 0.46; for (let v = -Math.ceil(R); v <= R; v++) for (let u = -Math.ceil(R); u <= R; u++) if (u * u + v * v <= R * R + 0.3) set(Math.round(X + u), Math.round(Y + v), u - v > R * 0.4 ? c2 : u - v < -R * 0.7 ? c0 : c1); }
  set(x, y, rgb("#ffe9a8")); if (r > 3) { set(x + 1, y, rgb("#ffe9a8")); set(x, y - 1, rgb("#fff6d0")); }
}

export function makeWorld(W, H, S, GY, seed = 24) {
  const R = rng(seed), k = S / 108, hz = Math.round(GY - 0.33 * S), tall = Math.max(S * 1.75, hz * 0.62), horizon = Math.round(hz - 0.1 * S), moon = { x: Math.round(W * (W > H ? 0.7 : 0.64)), y: Math.round(W > H ? hz * 0.3 : hz * 0.27), r: Math.round((W > H ? 0.36 : 0.44) * S) };
  // ---------------- 하늘과 달
  const sky = new Layer(W, hz + 20);
  for (let y = 0; y < sky.h; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - moon.x, y - moon.y) / S, v = Math.pow(y / hz, 1.5) * 0.8 + 0.34 * Math.exp(-d * d * 0.55) + 0.16 * Math.exp(-Math.max(0, d - 0.36) * 5); let c = band(SKY, v, x, y, 0.4);
    const n = fbm(x + 300, y + 5 * Math.sin(x / (60 * k)), 170 * k, 13 * k, 4096, 8, 4) - 0.57; if (n > 0 && y > hz * 0.06) { const u = fbm(x + 300, y - 3 * k + 5 * Math.sin(x / (60 * k)), 170 * k, 13 * k, 4096, 8, 4) - 0.57; c = SKY[Math.min(11, Math.max(0, Math.round(v * 11 + (u < n - 0.008 ? 1.3 + 2.4 * Math.exp(-d * 0.8) : 0.4))))]; }
    if (h2(x, y, 77) > 0.9972 && d > 0.7 && y < hz * 0.72 && n < 0) c = rgb(h2(x, y, 78) > 0.6 ? "#e8ecff" : "#8e92d0");
    const r = d * S; if (r < moon.r) { const m = fbm(x - moon.x + 200, y - moon.y + 200, 34 * k, 30 * k, 4096, 31, 3), e = r / moon.r; c = m > 0.56 && e < 0.9 ? rgb(m > 0.63 ? "#cbc6e6" : "#dcd8f0") : e > 0.95 ? rgb("#e2dcf4") : rgb("#f1edfb"); } else if (r < moon.r * 1.1 && dith(x, y) > (r / moon.r - 1) * 10) c = rgb("#c9bfe6");
    sky.px[y * W + x] = c;
  }
  // ---------------- 화강암 봉우리: 세로 결이 선 기둥 바위
  const pillar = (L, cx, by, w, h, cols, sd, rim, p = 3.2) => {
    const top = new Float32Array(Math.ceil(w) * 2 + 1), pk = (h2(sd, 3, 7) - 0.5) * 1.1; for (let i = 0; i < top.length; i++) { const u = (i - w) / w; top[i] = h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), p)), 0.62) * (0.93 + 0.12 * noise(i, sd, 9 * k + 2, 3, 512, sd)) * (1 - 0.3 * Math.abs(u - pk)) - (h2(i >> 1, sd, 4) * 3 * k); }
    for (let i = 0; i < top.length; i++) { const u = (i - w) / w; for (let j = 0; j < top[i]; j++) { const y = by - j, q = j / h, st = fbm(i + j * 0.05, y, 11 * k, 90 * k, 512, sd, 3), cr = fbm(i, y, 26 * k, 15 * k, 512, sd + 9, 3); let v = 0.3 + sm(Math.min(1, Math.max(0, (u + 0.55) / 1.4))) * 0.42 + (st - 0.5) * 0.95 + (cr > 0.6 ? 0.16 : cr < 0.36 ? -0.14 : 0); if (top[i] - j < 5 * k) v += 0.2; const fog = Math.pow(1 - Math.min(1, q * 1.45), 1.6); v = v * (1 - fog) + 0.86 * fog; L.set(cx + i - w, y, u > 0.3 && (j + 1 >= top[i] || (top[i + 1] ?? 0) < j) ? rim : band(cols, v, Math.round(cx + i), y, 0.3)); } }
    return x => (Math.abs(x - cx) < w ? by - top[Math.round(x - cx + w)] : by);
  };
  const tuft = (L, x, y, s, p, sd) => { for (let j = 0; j < s; j++) { const w = (1 - j / s) * s * 0.5 * (0.7 + 0.6 * h2(j, sd, 1)); for (let d = -w; d <= w; d++) L.set(x + d, y - j, d > w * 0.4 ? p[1] : p[0]); } };
  const peaks = (P, by, n, hgt, wid, cols, rim, pc, sd) => { const L = new Layer(P, by + 2), r = rng(sd), a = Array.from({ length: n }, (_, i) => ({ x: ((i + r() * 0.8) / n) * P, h: hgt * (0.4 + 0.6 * r() * r() + (i % 4 === 1 ? 0.28 : 0)), w: wid * (0.55 + r() * 0.8) })).sort((p, q) => q.h - p.h); for (const [i, m] of a.entries()) { const f = pillar(L, m.x, by, m.w, m.h, cols, sd + i * 3, rim); for (let j = 0; j < 9; j++) { const x = m.x + (r() - 0.5) * m.w * 1.5; tuft(L, x, f(x) + 2 + (j > 5 ? r() * m.h * 0.4 : 0), (4 + r() * 6) * k * (wid / (60 * k)), pc, i * 9 + j); } } return L; };
  const p1 = peaks(Math.round(1000 * k), horizon, 11, tall * 0.92, 62 * k, C(["#2a2a68", "#343276", "#443d86", "#594b95", "#7560a3", "#9778b0"]), rgb("#c7b3dc"), C(["#26265e", "#5a5398"]), 21);
  const p2 = peaks(Math.round(1200 * k), horizon + Math.round(12 * k), 8, tall * 0.7, 78 * k, C(["#14163f", "#1d1f50", "#2a2a62", "#3e3a78", "#5d5292", "#8472ae"]), rgb("#d6cdf2"), C(["#0f1236", "#3f3f7c"]), 57);
  // ---------------- 외딴 바위와 정자
  const P3 = Math.round(1300 * k), crag = new Layer(P3, hz + 8), CR = C(["#0d0f30", "#15173f", "#21224f", "#333366", "#555087", "#7b70a8"]);
  for (const [x, w, h, hut] of [[0.3, 62, 0.8, 1], [0.82, 46, 0.55, 0]]) {
    const cx = x * P3, f = pillar(crag, cx, hz + 6, w * k, h * S * (H > W ? 1.35 : 1.12), CR, 91 + w, rgb("#dcd6f6"), 5), y = f(cx) + 3 * k; for (let j = 0; j < 7; j++) { const a = cx + (R() - 0.5) * w * 1.7 * k; tuft(crag, a, f(a) + 3, (12 + R() * 14) * k, C(["#0a0c28", "#38396e"]), j + w); }
    if (!hut) continue; const rf = C(["#0f1032", "#1d1c48", "#36315f", "#e2dcf8"]); // 정자: 기둥 넷, 들린 처마, 등불 하나
    for (const d of [-22, -8, 8, 22]) for (let j = 0; j < 24 * k; j++) { crag.set(cx + d * k, y - j, rf[0]); crag.set(cx + d * k + 1, y - j, rf[2]); }
    for (let d = -26 * k; d <= 26 * k; d++) { crag.set(cx + d, y - 5 * k, rf[2]); crag.set(cx + d, y, rf[1]); crag.set(cx + d, y + 1, rf[0]); }
    for (let t = 0; t < 2; t++) { const b = y - (24 + t * 12) * k, w2 = (36 - t * 14) * k, hh = 11 * k; for (let d = -w2; d <= w2; d++) { const u = Math.abs(d) / w2, up = b - Math.pow(u, 3) * 7 * k + 1.5 * k, tp = b - hh * Math.pow(1 - u, 1.5) - Math.pow(u, 3) * 7 * k; for (let yy = tp; yy <= up; yy++) crag.set(cx + d, yy, yy - tp < 1.2 && d > -w2 * 0.2 ? rf[3] : Math.round(d) % 4 === 0 ? rf[0] : d > 0 ? rf[2] : rf[1]); } }
    for (let j = 0; j < 6 * k; j++) crag.set(cx, y - (47 + j - 6) * k, rf[2]); for (let j = -3; j <= 3; j++) for (let i = -2; i <= 2; i++) crag.set(cx - 14 * k + i, y - 15 * k + j, rgb(Math.abs(i) + Math.abs(j) < 3 ? "#ffe3a0" : "#e8894c"));
  }
  // ---------------- 구름바다(시간 따라 흐른다)
  const cloud = (P, h, cols, sd, cx) => { const L = new Layer(P, h), r = rng(sd), puff = Array.from({ length: Math.round(P / (17 * k)) }, () => ({ x: r() * P, r: (9 + r() * r() * 26) * k, y: r() })); for (let x = 0; x < P; x++) { let t = h * 0.62 - h * 0.34 * fbm(x, 1, cx, 5, P, sd, 3); for (const p of puff) { const d = md(x - p.x + P / 2, P) - P / 2; if (Math.abs(d) < p.r) t = Math.min(t, h * (0.55 + p.y * 0.3) - Math.sqrt(p.r * p.r - d * d) * 0.72); } t = Math.max(1, t); L.top = L.top ?? new Float32Array(P); L.top[x] = t; }
    for (let x = 0; x < P; x++) { const t = L.top[x], g = L.top[(x + 3) % P] - L.top[(x - 3 + P) % P]; for (let y = Math.floor(t); y < h; y++) { const q = (y - t) / (26 * k), n = fbm(x, y, 38 * k, 11 * k, P, sd + 5, 3); let v = 1.02 - q * 0.62 + (g > 0 ? 0.12 : -0.16) * Math.exp(-q * 2) + (n - 0.5) * 0.9 * Math.min(1, q + 0.2); L.px[y * P + x] = band(cols, v, x, y, 0.34); } } return L; };
  const c1 = cloud(Math.round(900 * k), Math.round(60 * k), C(["#5a4f9a", "#6f5da4", "#8b70ae", "#ab88bb", "#cba6c9", "#ead0e2"]), 5, 130 * k), c2 = cloud(Math.round(1100 * k), Math.round(66 * k), C(["#31306f", "#413b80", "#5b4d93", "#7d68a8", "#a88cc0", "#dcc6e6"]), 15, 150 * k), c3 = cloud(Math.round(1000 * k), Math.round(52 * k), C(["#232658", "#34336f", "#4d4687", "#7363a2", "#a28cc2", "#e4d6f2"]), 25, 120 * k);
  // ---------------- 매화나무 · 난간
  const WD = C(["#0b0a20", "#17142f", "#2b2546", "#4d4470", "#a79fd2"]), P4 = Math.round(1500 * k), th = hz + Math.round(14 * k), trees = new Layer(P4, th), wset = (x, y, c) => trees.set(x, y, c);
  // 매화는 벚꽃과 달리 꽃이 성글고 가지가 각지게 꺾인다 — 검은 가지가 먼저 보이고 꽃은 가지를 따라 한 송이씩
  const tree = (L, x, by, h, sd, WDc) => { const r = rng(sd), fl = [], side = r() < 0.5 ? -1 : 1;
    const limb = (X, Y, a, l, w, d) => { let n = 0, turn = 0, seg = 0; const w0 = w; while (n < l) { if (--seg < 0) { seg = (6 + r() * 12) * k; turn = (r() - 0.5) * (d === 0 ? 0.9 : 1.1); a += turn; if (d === 0) a += (1.45 - a) * 0.35; else if (Math.sin(a) < 0.05) a += Math.cos(a) > 0 ? 0.3 : -0.3; }
        X += Math.cos(a); Y -= Math.sin(a); n++; const t = n / l; w = Math.max(1, w0 * (1 - t * (d === 0 ? 0.5 : 0.75))); const vert = Math.abs(Math.sin(a)) > 0.5, m = Math.round(w); for (let j = 0; j < m; j++) { const u = (j + 0.5) / m, c = m < 3 ? (j ? WDc[2] : WDc[0]) : (vert ? u : 1 - u) > 0.82 ? WDc[4] : (vert ? u : 1 - u) > 0.58 ? WDc[2] : h2(Math.round(X) >> 1, Math.round(Y) >> 1, sd) > 0.74 ? WDc[3] : WDc[u < 0.25 ? 0 : 1]; if (vert) { L.set(X + j - m / 2, Y, c); L.set(X + j - m / 2, Y + 1, c); } else { L.set(X, Y + j - m / 2, c); L.set(X + 1, Y + j - m / 2, c); } }
        if (d > 0 && r() < (d === 1 ? 0.07 : 0.17) / k) { const q = (r() < 0.5 ? -1 : 1) * (w / 2 + 1 + r() * 2.4 * k); fl.push([X - Math.sin(a) * q, Y - Math.cos(a) * q, r()]); }
        const p = d === 0 ? (t > 0.34 ? 6.5 / l : 0) : d === 1 ? 6 / l : d === 2 ? 3.2 / l : 0; if (r() < p) limb(X, Y, d === 0 ? (r() < 0.5 ? 0.35 + r() * 0.5 : 2.3 + r() * 0.5) : a + (r() < 0.5 ? -1 : 1) * (0.55 + r() * 0.6), (d === 0 ? 0.5 : 0.42) * h * (0.6 + r() * 0.5) * (d > 1 ? 0.4 : d === 1 ? 0.62 : 1), w * (d === 0 ? 0.55 : 0.6), d + 1); }
      if (d === 0) for (const q of [0.5, 1.2, 2.4]) limb(X, Y, q + (r() - 0.5) * 0.3, h * 0.36, w * 0.6, 1); if (d > 1) fl.push([X, Y, r()]); };
    limb(x, by, 1.57 + side * 0.35, h * 0.5, 15 * k * (h / (1.9 * S)), 0);
    for (const [X, Y, q] of fl) { const e = q + ((X - x) / h) * 0.6 - ((Y - by) / h + 0.6) * 0.3, z = e < 0.34 ? 0 : e < 0.95 ? 1 : 2; flower((a, b, c) => L.set(a, b, c), X, Y, q > 0.55 && k > 0.9 ? 3 : q > 0.12 ? 2 : 1, z, q * 9); } };
  const tr = [[0.1, 1.9, 5], [0.34, 1.35, 9], [0.6, 2.05, 14], [0.86, 1.5, 31]]; for (const [x, h, sd] of tr) tree(trees, x * P4, hz + 8 * k, h * S, sd, WD);
  const P5 = Math.round(1700 * k), rail = new Layer(P5, hz + Math.round(16 * k)), gap = 85 * k, nP = Math.round(P5 / gap), IR = C(["#0c0c24", "#1e1f42", "#474a78", "#c4caf0"]);
  for (let i = 0; i < nP; i++) { const x = (i / nP) * P5, by = hz + 9 * k, ph = 34 * k; for (let j = 0; j < ph; j++) for (let d = -2; d <= 2; d++) rail.set(x + d * k, by - j, d > 1 ? IR[3] : d > 0 ? IR[2] : IR[1]); for (let d = -4; d <= 4; d++) for (let j = 0; j < 4 * k; j++) rail.set(x + d * k, by - ph - j, d > 2 ? IR[3] : IR[2]);
    for (const [y0, sag] of [[30, 11], [18, 9]]) for (let q = 0; q < gap; q++) { const u = q / gap, y = by - y0 * k + Math.sin(u * 3.14) * sag * k; rail.set(x + q, y, q % 4 < 2 ? IR[2] : IR[0]); if (q % 4 === 1) rail.set(x + q, y - 1, IR[3]); rail.set(x + q, y + 1, IR[0]); }
    for (let r = 0; r < 4; r++) { const u = 0.14 + r * 0.22 + R() * 0.1, y = by - 30 * k + Math.sin(u * 3.14) * 11 * k, l = (11 + R() * 12) * k, c = C(R() < 0.75 ? ["#7a1b3e", "#d2405f"] : ["#8a7448", "#ecd08a"]); for (let j = 0; j < l; j++) for (let d = 0; d < 1 + k; d++) rail.set(x + u * gap + d - j * 0.3 - Math.sin(j / (3 * k) + r) * 1.6 * k, y + j * 0.9, d > 1 ? c[1] : c[0]); } } // 난간에 맨 붉은 끈
  // ---------------- 바위 마당
  const P6 = Math.round(1600 * k), up = Math.round(10 * k), gh = H - hz + up, ground = new Layer(P6, gh), GR = C(["#171941", "#20224d", "#2b2c5b", "#3a3a6b", "#504d80", "#6f6799", "#958bba", "#c5bcdf"]);
  for (let y = 0; y < gh; y++) { const d = Math.max(0, y - up) / (gh - up), sc = 0.5 + d * 1.7; for (let x = 0; x < P6; x++) { if (y < up - 7 * k * fbm(x, 2, 60 * k, 9, P6, 41, 3)) continue; const a = fbm(x, y, 95 * k * sc, 10 * k * sc, P6, 70, 4), b = fbm(x + 3, y + 2 * sc, 95 * k * sc, 10 * k * sc, P6, 70, 4), ck = Math.abs(fbm(x + y * 1.3, y * 1.5, 70 * k * sc, 16 * k * sc, P6, 120, 3) - 0.5), sn = fbm(x, y * 1.2, 130 * k, 15 * k * sc, P6, 200, 4); let v = 0.5 - d * 0.36 + (a - b) * 5 + (a - 0.5) * 0.4; if (ck < 0.006) v -= 0.26; else if (ck < 0.012) v += 0.1; if (sn > 0.64) v = 0.7 - d * 0.2 + (sn - 0.64) * 1.2 + (a - b) * 3 - (sn < 0.65 ? 0.16 : 0); ground.px[y * P6 + x] = band(GR, v, x, y, 0.2); } }
  for (let i = 0; i < 620; i++) { const x = R() * P6, y = up + R() * R() * gh, s = R(); ground.set(x, y, PETAL[s < 0.4 ? 1 : s < 0.8 ? 2 : 3]); if (s > 0.3) ground.set(x + 1, y, PETAL[s < 0.8 ? 3 : 4]); if (s > 0.7) ground.set(x, y + 1, PETAL[1]); } // 떨어진 꽃잎
  // ---------------- 앞: 검은 매화 가지(위 구석)와 바위
  const P7 = Math.round(1500 * k), fh = Math.round(0.5 * S), fore = new Layer(P7, fh), ink = C(["#06061a", "#080820", "#12122e", "#191838", "#6a64a0"]);
  for (let i = 0; i < 5; i++) { const cx = ((i + R() * 0.5) / 5) * P7, w = (34 + R() * 44) * k, h = (10 + R() * 17) * k; for (let d = -w; d <= w; d++) { const t = h * Math.pow(1 - Math.pow(Math.abs(d / w), 2.4), 0.6) * (0.8 + 0.4 * noise(d + w, i, 8 * k, 3, 512, i)); for (let j = 0; j < t; j++) fore.set(cx + d, fh - j, j > t - 1.6 && d > -w * 0.3 ? ink[4] : ink[1]); } }
  const bw = Math.round(Math.min(W * 0.5, 2.1 * S)), bh = Math.round(1.05 * S), bough = new Layer(bw, bh); { const r = rng(71), fl = [], put = (x, y, c) => { if (x >= 0 && x < bw) bough.set(x, y, c); }, limb = (X, Y, a, l, w, d) => { const n = Math.round(l); for (let i = 0; i < n; i++) { X += Math.cos(a); Y -= Math.sin(a); a += (r() - 0.5) * 0.28; const ww = Math.max(1, w * (1 - (i / n) * 0.6)); for (let j = 0; j < ww; j++) put(X, Y + j, j < 1 && ww > 2 ? ink[4] : ink[0]); if (r() < 0.045 / k) fl.push([X, Y + (r() - 0.3) * 7 * k, r()]); if (d < 3 && r() < 3 / n) limb(X, Y, a + (r() < 0.6 ? -1 : 1) * (0.4 + r() * 0.5), l * 0.46, ww * 0.6, d + 1); } fl.push([X, Y, r()]); }; limb(-4, 0.06 * S, -0.2, bw * 0.62, 7 * k, 0); limb(-4, 0.4 * S, -0.05, bw * 0.3, 4 * k, 1); for (const [x, y, q] of fl) flower(put, x, y, k > 0.85 ? (q > 0.45 ? 5 : 4) : 3, q < 0.5 ? 0 : 1, q * 9); }

  const w = { hz, horizon, moon, sky, S, k, seedTrees: tr.map(([x, h]) => ({ x: x * P4, h: h * S })), P4 };
  const lay = (s, l, off, y0) => { const { W, H, px } = s, a = Math.max(0, y0), b = Math.min(H, y0 + l.h), o0 = md(Math.round(off), l.w); for (let y = a; y < b; y++) { const r = (y - y0) * l.w, o = y * W; for (let x = 0, u = o0; x < W; x++) { const c = l.px[r + u]; if (c) px[o + x] = c; if (++u === l.w) u = 0; } } };
  w.back = (s, cam, t) => { s.px.set(sky.px.subarray(0, Math.min(sky.px.length, s.px.length))); lay(s, p1, cam * 0.05, 0); lay(s, c1, cam * 0.09 + t * 3 * k, horizon - c1.h + Math.round(6 * k)); lay(s, p2, cam * 0.13 + 300 * k, 0); lay(s, c2, cam * 0.2 + t * 5 * k, horizon - c2.h + Math.round(24 * k)); lay(s, crag, cam * 0.3, 0); lay(s, c3, cam * 0.42 + t * 8 * k, hz - c3.h + Math.round(18 * k)); };
  w.mid = (s, cam) => { lay(s, trees, cam * 0.82, 0); }; w.ground = (s, cam) => { lay(s, ground, cam, hz - up); lay(s, rail, cam, 0); };
  w.fore = (s, cam, t) => { lay(s, fore, cam * 1.5, H - fh); const dy = Math.round(Math.sin(t * 0.7) * 1.5 * k), dx = Math.round(-cam * 0.02 % 30 - 6 * k); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const c = bough.px[y * bw + x]; if (c) s.set(x + dx + (Math.sin(t * 0.7 + x * 0.02) * x * 0.012 | 0), y + dy, c); } };
  return w;
}
