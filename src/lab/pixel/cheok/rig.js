// 뼈대 — 자세(발·골반·손·칼 방향) → 관절. 길이 단위는 키(1 = 머리끝까지), 나올 때 칸(S 배)으로 바뀐다.
// 몸 좌표: x 가는 쪽 · y 위 · z 보는 사람 쪽. 오른쪽을 볼 때 오른손이 보는 사람 쪽이다.

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const v3 = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  len: a => Math.hypot(a[0], a[1], a[2]), nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};
const { add, sub, len, nrm, dot, cross } = v3;

export const REST = {
  p: [0, 0.485, 0], yaw: 0.5, lean: 0.06, side: 0, twist: 0, nod: 0, look: 0, spin: 0,
  hand: [0.15, -0.12, 0.08], blade: [0.5, 0.85, 0.1], two: 1, off: [0.1, -0.2, -0.1],
  fr: [0.1, 0, 0.07], fl: [-0.12, 0, -0.06],
};
const L = { up: 0.158, fo: 0.15, th: 0.238, sh: 0.232, ank: 0.04 };

function bend(a, c, l1, l2, pole) { // 두 마디 팔다리: 끝점을 닿는 데까지 당기고 꺾이는 점을 준다
  let d = sub(c, a), D = len(d); const max = (l1 + l2) * 0.995; if (D > max) { c = add(a, d, max / D); d = sub(c, a); D = max; } if (D < 1e-4) D = 1e-4;
  const n = [d[0] / D, d[1] / D, d[2] / D], x = clamp((l1 * l1 - l2 * l2 + D * D) / (2 * D), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const q = nrm(sub(pole, [n[0] * dot(pole, n), n[1] * dot(pole, n), n[2] * dot(pole, n)]));
  return [[a[0] + n[0] * x + q[0] * h, a[1] + n[1] * x + q[1] * h, a[2] + n[2] * x + q[2] * h], c];
}

/** 자세 → 관절(칸, 뿌리 기준, y 위) */
export function solve(P, S, dir = 1) {
  const J = {}, yaw = P.yaw, cy = yaw + P.twist;
  let pel = [...P.p];
  const f = [Math.cos(yaw), 0, Math.sin(yaw)], r = [-Math.sin(yaw), 0, Math.cos(yaw)];
  const hr = add([0, -0.015, 0], r, 0.062), hl = add([0, -0.015, 0], r, -0.062), ar = add(P.fr, [0, L.ank, 0]), al = add(P.fl, [0, L.ank, 0]), mx = (L.th + L.sh) * 0.992;
  for (let k = 0; k < 6; k++) for (const [h, a] of [[hr, ar], [hl, al]]) { // 다리가 모자라면 골반을 끌어내린다
    const q = add(pel, h), d = sub(a, q), D = len(d); if (D > mx) pel = add(pel, d, ((D - mx) / D) * (d[1] < 0 ? 0.8 : 0.3));
  }
  const s = nrm([Math.sin(P.lean), Math.cos(P.lean), P.side]);
  let cr = [-Math.sin(cy), 0, Math.cos(cy)]; cr = nrm(sub(cr, [s[0] * dot(cr, s), s[1] * dot(cr, s), s[2] * dot(cr, s)]));
  const cf = cross(s, cr); // 가슴이 보는 쪽
  J.pel = pel; J.chest = add(pel, s, 0.235); J.neck = add(pel, s, 0.335);
  const hd = nrm([Math.sin(P.lean * 0.55 + P.nod), Math.cos(P.lean * 0.55 + P.nod), P.side * 0.5]);
  J.head = add(J.neck, hd, 0.083); J.headUp = hd;
  const hy = lerp(cy, 0.55, 0.7) + P.look; let hf = [Math.cos(hy), 0, Math.sin(hy)]; hf = nrm(sub(hf, [hd[0] * dot(hf, hd), hd[1] * dot(hf, hd), hd[2] * dot(hf, hd)]));
  J.headF = hf;
  J.shr = add(add(pel, s, 0.292), cr, 0.112); J.shl = add(add(pel, s, 0.292), cr, -0.112);
  J.hpr = add(pel, hr); J.hpl = add(pel, hl);
  const b = nrm(P.blade); let h = add(J.chest, P.hand);
  let e = bend(J.shr, h, L.up, L.fo, add([-0.35, -1, 0], cr, 0.55)); J.elr = e[0]; J.har = e[1];
  const off = P.two ? add(J.har, b, -0.085) : add(J.chest, P.off);
  e = bend(J.shl, P.two ? off : off, L.up, L.fo, add([-0.2, -1, 0], cr, -0.6)); J.ell = e[0]; J.hal = e[1];
  J.blade = b;
  e = bend(J.hpr, ar, L.th, L.sh, add([1, 0.1, 0], r, 0.35)); J.knr = e[0]; J.anr = e[1];
  e = bend(J.hpl, al, L.th, L.sh, add([1, 0.1, 0], r, -0.35)); J.knl = e[0]; J.anl = e[1];
  for (const [k, an, kn] of [["tor", J.anr, J.knr], ["tol", J.anl, J.knl]]) { // 발끝: 뒤꿈치가 뜨면 아래로
    const sh = nrm(sub(an, kn)), up = clamp((-sh[0] - 0.45) * 1.6, 0, 0.9) + clamp((an[1] - L.ank) * 4, 0, 0.8); // 뒤로 뻗은 다리
    const d = nrm([Math.cos(yaw * 0.6), -up, Math.sin(yaw * 0.6)]); J[k] = add(an, d, 0.075); J[k][1] = Math.max(J[k][1], 0.014);
  }
  J.up = s; J.right = cr; J.fwd = cf; J.hipR = r; J.hipF = f;
  const c = Math.cos(P.spin), n = Math.sin(P.spin);
  for (const k in J) { const q = J[k], x = q[0], z = q[2], u = k === "blade" || k === "up" || k === "right" || k === "fwd" || k === "headUp" || k === "headF" || k === "hipR" || k === "hipF" ? 1 : S; J[k] = [(x * c - z * n) * dir * u, q[1] * u, (x * n + z * c) * u]; }
  return J;
}

const slerp = (a, b, t) => { const d = clamp(dot(a, b), -1, 1), w = Math.acos(d); if (w < 0.01) return b; const s = Math.sin(w); if (s < 0.01) return nrm(v3.mix(a, b, t)); const p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s; return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q]; };
/** 두 자세 사이. 발은 땅에서 떼어 옮긴다(움직인 만큼 든다) */
export function blend(A, B, t, step = 0) {
  const o = {};
  for (const k of ["yaw", "lean", "side", "twist", "nod", "look", "spin"]) o[k] = lerp(A[k], B[k], t);
  o.p = v3.mix(A.p, B.p, t); o.hand = v3.mix(A.hand, B.hand, t); o.off = v3.mix(A.off, B.off, t); o.two = t < 0.5 ? A.two : B.two;
  o.blade = slerp(nrm(A.blade), nrm(B.blade), t);
  for (const k of ["fr", "fl"]) { o[k] = v3.mix(A[k], B[k], t); const d = Math.abs(B[k][0] - A[k][0] + step) + Math.abs(A[k][2] - B[k][2]); if (d > 0.04) o[k][1] += Math.sin(Math.PI * t) * Math.min(0.14, d * 0.28); }
  return o;
}
export const pose = (o, base = REST) => ({ ...base, ...o });
