// 도트 인물 그리개 — 관절(3D 점)에 살을 붙여 칸 단위로 찍는다. 그림 파일 없음, 외부 라이브러리 없음.
//  - 몸은 캡슐·타원체·삼각형. 칸마다 면이 향한 쪽(법선)을 구해 석양(오른쪽 뒤)과 하늘빛으로 밝기를 내고, 재질마다 6단 색으로 끊는다.
//  - 끊은 뒤 윤곽: 앞 부위가 뒤 부위를 가리는 자리는 어둡게, 해 쪽 가장자리는 밝게(역광 테).
// 좌표: x 오른쪽 · y 아래 · z 보는 사람 쪽(모두 칸).

const hex = h => { const n = parseInt(h.slice(1), 16); return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16); };
export const rgb = h => hex(h) >>> 0;

// 재질 = 어두움 → 밝음 6단. 아래 넷은 하늘빛 든 그늘, 위 둘은 석양을 받은 색
const RAMPS = {
  none: ["#000000", "#000000", "#000000", "#000000", "#000000", "#000000"],
  iron: ["#110f1c", "#211f33", "#38384f", "#595a75", "#a78a88", "#ffd7a0"],
  lace: ["#1d0a18", "#3a1020", "#651a28", "#8f2b30", "#d65f3c", "#ffb066"],
  red: ["#260a1a", "#4f1021", "#821a28", "#b52d2c", "#ea5f34", "#ffb465"],
  skin: ["#3a1a24", "#6b3334", "#a05a47", "#cd8760", "#f0ae78", "#ffdca6"],
  hair: ["#0a0812", "#14101d", "#231b2d", "#382a3b", "#7a4c40", "#d8935a"],
  steel: ["#434a6b", "#7f8aab", "#b8c2d8", "#e6ecf5", "#fff3da", "#ffffff"],
  gold: ["#2b1518", "#5b311b", "#945722", "#cb8a32", "#f6c55e", "#fff0b4"],
  hemp: ["#2d2943", "#4f4a69", "#7d7690", "#aba2ac", "#e6c9b0", "#ffe9c4"],
  fur: ["#170e17", "#2e1c24", "#4b2e2d", "#70473a", "#b0734c", "#efb678"],
  furW: ["#2b2536", "#4b4252", "#75686f", "#a19089", "#dcb48e", "#ffe0b0"],
  gilt: ["#1c1119", "#3a2325", "#61402f", "#8e653c", "#d29a4c", "#ffdf8e"],
  leather: ["#130c14", "#251820", "#3d2829", "#5c3d33", "#a56b45", "#eeb074"],
  wood: ["#170f18", "#2c1d25", "#48302f", "#694a3c", "#b07a4e", "#f2bb7c"],
  blue: ["#0e1230", "#1a2350", "#2b3b78", "#4660a0", "#a08cae", "#ffd0a4"],
  yellow: ["#33201c", "#64411f", "#9a6c27", "#cf9f3a", "#fbd267", "#fff2ae"],
  green: ["#0c1c22", "#163634", "#265647", "#437a58", "#a0a062", "#f4d88a"],
  white: ["#3b3757", "#625d80", "#938ea9", "#c6c0cb", "#f3dcc4", "#fff4da"],
  purple: ["#1b0f2e", "#331b4c", "#50306e", "#744a90", "#c37a92", "#ffc09c"],
  boot: ["#0d0a14", "#191320", "#2a2029", "#403036", "#825642", "#d99a62"],
  blood: ["#22060f", "#4a0a16", "#7a1019", "#a81c1e", "#cf3a26", "#f2663a"],
};
export const M = {};
export const RAMP = new Uint32Array(Object.keys(RAMPS).length * 8);
Object.entries(RAMPS).forEach(([k, v], i) => { M[k] = i; v.forEach((c, j) => { RAMP[i * 8 + j] = rgb(c); }); });

const nrm = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
export const SUN = nrm(0.8, -0.4, -0.44); // 해: 오른쪽 위, 인물 뒤
const FILL = nrm(-0.3, -0.72, 0.62); // 하늘빛: 왼쪽 위 앞
const OUT = rgb("#0c0915");

export function light(nx, ny, nz) {
  const f = nx * FILL[0] + ny * FILL[1] + nz * FILL[2], k = nx * SUN[0] + ny * SUN[1] + nz * SUN[2];
  return 0.15 + (f > 0 ? f * 0.43 : 0) + (k > 0.05 ? 0.3 + k * 0.42 : 0) + (ny > 0.4 ? (ny - 0.4) * 0.12 : 0);
}

export class Fig {
  constructor(w, h, ox, oy) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy; // ox, oy: 발밑(뿌리)이 놓이는 칸
    this.z = new Float32Array(w * h); this.i = new Float32Array(w * h); this.m = new Uint8Array(w * h); this.p = new Uint8Array(w * h);
    this.c = new Uint32Array(w * h); // 다 된 색(0 = 빈칸)
    this.x0 = 0; this.y0 = 0; this.x1 = w - 1; this.y1 = h - 1; this.clear();
  }
  clear() {
    this.z.fill(-1e9); this.m.fill(0); this.c.fill(0);
    this.x0 = this.w; this.y0 = this.h; this.x1 = -1; this.y1 = -1;
  }
  box(x0, y0, x1, y1) {
    x0 = Math.max(1, Math.floor(x0)); y0 = Math.max(1, Math.floor(y0)); x1 = Math.min(this.w - 2, Math.ceil(x1)); y1 = Math.min(this.h - 2, Math.ceil(y1));
    if (x0 > x1 || y0 > y1) return null;
    if (x0 < this.x0) this.x0 = x0; if (y0 < this.y0) this.y0 = y0; if (x1 > this.x1) this.x1 = x1; if (y1 > this.y1) this.y1 = y1;
    return [x0, y0, x1, y1];
  }
  /** 굵기가 변하는 캡슐. pat(u 길이칸, v -1..1 옆, nx,ny,nz) → 밝기 더하기 */
  cap(a, b, ra, rb, mat, part, pat, dz = 0) {
    const ax = a[0] + this.ox, ay = a[1] + this.oy, bx = b[0] + this.ox, by = b[1] + this.oy, r = Math.max(ra, rb);
    const q = this.box(Math.min(ax - r, bx - r), Math.min(ay - r, by - r), Math.max(ax + r, bx + r), Math.max(ay + r, by + r)); if (!q) return;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, L = Math.hypot(dx, dy, b[2] - a[2]) || 1, il = L2 > 1e-6 ? 1 / L2 : 0, l2 = Math.sqrt(L2) || 1;
    for (let y = q[1]; y <= q[3]; y++) for (let x = q[0], o = y * this.w + x; x <= q[2]; x++, o++) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay; let t = (px * dx + py * dy) * il; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const R = ra + (rb - ra) * t, ex = px - dx * t, ey = py - dy * t, d2 = ex * ex + ey * ey;
      if (d2 >= R * R) continue;
      const nz = Math.sqrt(1 - d2 / (R * R)), z = a[2] + (b[2] - a[2]) * t + nz * R + dz;
      if (z <= this.z[o]) continue;
      const nx = ex / R, ny = ey / R; let i = light(nx, ny, nz), mt = mat;
      if (pat) { const v = (ex * -dy + ey * dx) / (l2 * R); const g = pat(t * L, v, nx, ny, nz); if (g > 50) { mt = (g / 100) | 0; i += g - mt * 100 - 10; } else i += g; }
      this.z[o] = z; this.i[o] = i; this.m[o] = mt; this.p[o] = part;
    }
  }
  /** 타원체: 축 세 개(단위 벡터)와 반지름. pat(l0,l1,l2 — 축 안 좌표 -1..1) */
  ell(c, A, B, C, ra, rb, rc, mat, part, pat, dz = 0) {
    const R = Math.max(ra, rb, rc), cx = c[0] + this.ox, cy = c[1] + this.oy, q = this.box(cx - R, cy - R, cx + R, cy + R); if (!q) return;
    // 칸에서 z 방향 빛줄기: |M(p + z·ẑ)|² = 1
    const a0 = A[0] / ra, a1 = A[1] / ra, a2 = A[2] / ra, b0 = B[0] / rb, b1 = B[1] / rb, b2 = B[2] / rb, c0 = C[0] / rc, c1 = C[1] / rc, c2 = C[2] / rc;
    const qa = a2 * a2 + b2 * b2 + c2 * c2;
    for (let y = q[1]; y <= q[3]; y++) for (let x = q[0], o = y * this.w + x; x <= q[2]; x++, o++) {
      const px = x + 0.5 - cx, py = y + 0.5 - cy, u = a0 * px + a1 * py, v = b0 * px + b1 * py, w = c0 * px + c1 * py;
      const qb = u * a2 + v * b2 + w * c2, qc = u * u + v * v + w * w - 1, D = qb * qb - qa * qc; if (D <= 0) continue;
      const zz = (-qb + Math.sqrt(D)) / qa, z = c[2] + zz + dz; if (z <= this.z[o]) continue;
      const l0 = u + a2 * zz, l1 = v + b2 * zz, l2 = w + c2 * zz;
      let nx = l0 * a0 + l1 * b0 + l2 * c0, ny = l0 * a1 + l1 * b1 + l2 * c1, nz = l0 * a2 + l1 * b2 + l2 * c2; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      let i = light(nx, ny, nz), mt = mat;
      if (pat) { const g = pat(l0, l1, l2, nx, ny, nz); if (g === -99) continue; if (g > 50) { mt = (g / 100) | 0; i += g - mt * 100 - 10; } else i += g; }
      this.z[o] = z; this.i[o] = i; this.m[o] = mt; this.p[o] = part;
    }
  }
  /** 삼각형 천·판. 꼭짓점 [x,y,z,u,v], 법선 하나. 뒷면은 어둡게 */
  tri(a, b, c, n, mat, part, pat, back = -0.22) {
    const ox = this.ox, oy = this.oy, ax = a[0] + ox, ay = a[1] + oy, bx = b[0] + ox, by = b[1] + oy, cx = c[0] + ox, cy = c[1] + oy;
    const D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 0.01) return;
    const q = this.box(Math.min(ax, bx, cx), Math.min(ay, by, cy), Math.max(ax, bx, cx), Math.max(ay, by, cy)); if (!q) return;
    const s = n[2] < 0 ? -1 : 1, I = light(n[0] * s, n[1] * s, n[2] * s) + (s < 0 ? back : 0), id = 1 / D;
    for (let y = q[1]; y <= q[3]; y++) for (let x = q[0], o = y * this.w + x; x <= q[2]; x++, o++) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay, w1 = (px * (cy - ay) - (cx - ax) * py) * id, w2 = ((bx - ax) * py - px * (by - ay)) * id;
      if (w1 < -0.001 || w2 < -0.001 || w1 + w2 > 1.001) continue;
      const z = a[2] + (b[2] - a[2]) * w1 + (c[2] - a[2]) * w2; if (z <= this.z[o]) continue;
      let i = I, mt = mat;
      if (pat) { const g = pat(a[3] + (b[3] - a[3]) * w1 + (c[3] - a[3]) * w2, a[4] + (b[4] - a[4]) * w1 + (c[4] - a[4]) * w2, s); if (g > 50) { mt = (g / 100) | 0; i += g - mt * 100 - 10; } else i += g; }
      this.z[o] = z; this.i[o] = i; this.m[o] = mt; this.p[o] = part;
    }
  }
  /** 두께 w 칸 띠(리본·창대·칼날). i = 밝기 고정 */
  strip(a, b, w, mat, part, i, i2 = i, dz = 0) {
    const ax = a[0] + this.ox, ay = a[1] + this.oy, dx = b[0] - a[0], dy = b[1] - a[1], n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), flat = Math.abs(dx) >= Math.abs(dy), h = (w - 1) / 2;
    if (!this.box(Math.min(ax, ax + dx) - w, Math.min(ay, ay + dy) - w, Math.max(ax, ax + dx) + w, Math.max(ay, ay + dy) + w)) return;
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = ax + dx * t, y = ay + dy * t, z = a[2] + (b[2] - a[2]) * t + dz;
      for (let j = 0; j < w; j++) {
        const X = Math.floor(flat ? x : x - h + j + 0.01), Y = Math.floor(flat ? y - h + j + 0.01 : y); if (X < 1 || Y < 1 || X > this.w - 2 || Y > this.h - 2) continue;
        const o = Y * this.w + X; if (z <= this.z[o]) continue;
        this.z[o] = z; this.i[o] = j === 0 && w > 1 ? i2 : i; this.m[o] = mat; this.p[o] = part;
      }
    }
  }
  dot(p, mat, part, i, dz = 0) { this.strip(p, p, 1, mat, part, i, i, dz); }
  /** 밝기 → 6단 색, 윤곽·역광 테 */
  resolve(o = {}) {
    const { w, z, m, p, c } = this, I = this.i, thr = o.thr ?? 3, rim = o.rim ?? 1, RP = o.ramp ?? RAMP, OL = o.out ?? OUT; // ramp·out: 다른 작품이 제 색표를 끼운다(hwasan/)
    const x0 = Math.max(1, this.x0 - 1), y0 = Math.max(1, this.y0 - 1), x1 = Math.min(w - 2, this.x1 + 1), y1 = Math.min(this.h - 2, this.y1 + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0, q = y * w + x; x <= x1; x++, q++) {
      if (!m[q]) {
        if (o.line !== 0 && (m[q + 1] || m[q - w])) c[q] = OL; // 왼쪽·아래 바깥선(해 반대쪽)
        continue;
      }
      let s = (I[q] * 6) | 0; const zz = z[q], P = p[q];
      const R = q + 1, L = q - 1, U = q - w, D = q + w;
      if ((m[R] && p[R] !== P && z[R] > zz + thr) || (m[L] && p[L] !== P && z[L] > zz + thr) || (m[U] && p[U] !== P && z[U] > zz + thr) || (m[D] && p[D] !== P && z[D] > zz + thr)) s -= 2;
      else if (rim) {
        if (!m[R]) s = Math.max(s + 1, 4); else if (!m[U] && s < 4) s += 1;
        else if (m[R] && z[R] < zz - thr * 2.5 && p[R] !== P) s += 1; // 몸 안에서도 해 쪽 끝은 한 단 밝게
      }
      c[q] = RP[m[q] * 8 + (s < 0 ? 0 : s > 5 ? 5 : s)];
    }
    this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1;
  }
}

/** 화면 버퍼 */
export class Screen {
  constructor(W, H) { this.W = W; this.H = H; this.px = new Uint32Array(W * H); }
  /** 인물 찍기. flash: 그 색 한 가지로(맞는 순간), tint: [색, 0..1] 공기 */
  fig(f, X, Y, o = {}) {
    const { W, H, px } = this, dx = Math.round(X) - f.ox, dy = Math.round(Y) - f.oy, fl = o.flash, t = o.tint, al = o.alpha;
    const x0 = Math.max(f.x0, -dx), x1 = Math.min(f.x1, W - 1 - dx), y0 = Math.max(f.y0, -dy), y1 = Math.min(f.y1, H - 1 - dy);
    for (let y = y0; y <= y1; y++) { let q = y * f.w + x0, d = (y + dy) * W + x0 + dx; for (let x = x0; x <= x1; x++, q++, d++) { const c = f.c[q]; if (c) px[d] = al ? mix(px[d], t[0], al) : fl ? fl : t ? mix(c, t[0], t[1]) : c; } }
  }
  /** 눈 위 그림자: 해가 뒤 오른쪽이라 왼쪽 앞으로 눕는다 */
  shadow(f, X, Y, top) {
    const { W, H, px } = this, bx = Math.round(X), by = Math.round(Y);
    const n = Math.min(f.oy - f.y0, 400) * 0.36 | 0;
    for (let k = -3; k <= n; k++) { // k: 땅 위 앞쪽으로 간 칸
      const h = k / 0.36, sy = Math.round(f.oy - h), Y2 = by + k; if (sy < 0 || sy >= f.h || Y2 < top || Y2 >= H) continue;
      const sh = Math.round(h * 0.95);
      for (let x = f.x0; x <= f.x1; x++) if (f.m[sy * f.w + x]) { const X2 = bx + x - f.ox - sh; if (X2 >= 0 && X2 < W) { const d = Y2 * W + X2; if (!(px[d] & 0x01000000)) continue; px[d] = dark(px[d]); } }
    }
  }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.W && y < this.H) this.px[y * this.W + x] = c; }
  add(x, y, r, g, b) {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const d = y * this.W + x, c = this.px[d];
    const R = Math.min(255, (c & 255) + r), G = Math.min(255, ((c >> 8) & 255) + g), B = Math.min(255, ((c >> 16) & 255) + b); this.px[d] = (0xff000000 | (B << 16) | (G << 8) | R) >>> 0;
  }
}
export function mix(a, b, t) {
  const s = 1 - t; return (0xff000000 | (((a >> 16) & 255) * s + ((b >> 16) & 255) * t) << 16 | (((a >> 8) & 255) * s + ((b >> 8) & 255) * t) << 8 | ((a & 255) * s + (b & 255) * t)) >>> 0;
}
// 그림자 진 눈: 알파 끝 비트를 0 으로 내려 두 번 겹쳐 어두워지지 않게 한다(눈밭 칸만 1 — world.js)
const dark = c => (0xfe000000 | (((c >> 16) & 255) * 0.74) << 16 | (((c >> 8) & 255) * 0.52) << 8 | ((c & 255) * 0.5)) >>> 0;
