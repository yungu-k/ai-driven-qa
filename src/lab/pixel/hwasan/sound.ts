// 「화산」 소리 — 장면(scene.js)이 보내는 신호를 받아 그 자리에서 낸다.
//  녹음(CC0, ../cheok/sound-map.ts): 칼 뽑기·부딪침·칼바람.  합성(파일 없음): 현 뜯기·피리·북·징·꽃잎 방울·검은 기운·심장 소리.
//  가락은 이 작품에 새로 지은 것(라·도·레·미·솔 다섯 음). 매화점개의 일곱 번 찌르기는 한 음씩 올라가고, 매화만개의 다섯 획은 다섯 음이다.
// 검사·들어 보기: tmp/lab-pixel/hwasan/render.mjs
import { clamp, createKit } from "../cheok/kit";

export type HwasanEvent = {
  k: "start" | "form" | "mist" | "eyes" | "draw" | "faces" | "step" | "swing" | "hit" | "fall" | "clash" | "hop" | "land" | "dot" | "dotburst" | "petals" | "beat" | "charge" | "wave" | "block" | "eye" | "gather" | "focus" | "stroke" | "last" | "bloom" | "burst" | "click" | "curtain";
  /** 화면 가로 자리 0–1 */
  x: number;
  /** 시간 빠르기 */
  s: number;
  /** form: 초식 이름 */
  f?: string;
  /** dot·stroke 몇째 */
  i?: number;
  id?: string;
  kind?: string;
  /** 지금의 주인공이 아닌 쪽 — 뒤에서 작게 */
  soft?: boolean;
  thin?: boolean;
  ring?: boolean;
  mass?: boolean;
  n?: number;
  heavy?: boolean;
};

const N: Record<string, number> = { D2: 73.42, A2: 110, C3: 130.81, D3: 146.83, E3: 164.81, G3: 196, A3: 220, C4: 261.63, D4: 293.66, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880 };
const UP = ["A3", "C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5", "G5", "A5"];
// 싸움 가락: 여덟 칸 × 넷
const RIFF = ["A3 - E4 A4 G4 E4 D4 E4", "C4 - G4 A4 C5 A4 G4 E4", "D4 - A4 C5 D5 C5 A4 G4", "E4 D4 C4 A3 G3 A3 C4 E4"].map(b => b.split(" "));

export function createHwasanSound(ctx: BaseAudioContext, samples: AudioBuffer | null = null) {
  const kit = createKit(ctx, samples, 24), { rnd, pick, tail, clip, hiss, thump, drum, gong, crunch, duck, blow } = kit, sr = ctx.sampleRate;

  // ---- 현: 짧은 잡음을 줄 길이만큼 돌려 뜯는 소리를 만든다(Karplus–Strong). 음마다 한 번 굽는다
  const strings = new Map<string, AudioBuffer>();
  function string(n: string) {
    const had = strings.get(n);
    if (had) return had;
    const f = N[n], len = Math.floor(sr * clamp(520 / f, 1.1, 3)), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), P = sr / f - 0.5, L = Math.floor(P), fr = P - L, damp = Math.pow(0.001, 1 / (f * clamp(620 / f, 1.2, 3.4)));
    let lp = 0;
    const line = new Float32Array(L + 1);
    for (let i = 0; i <= L; i++) (lp += 0.62 * (rnd() * 2 - 1 - lp)), (line[i] = lp);
    for (let i = L, m = Math.floor(L * 0.17); i >= m; i--) line[i] -= 0.85 * line[i - m]; // 줄 끝 가까이를 뜯은 음색
    let prev = 0, pk = 0;
    for (let i = 0; i < len; i++) {
      const j = i % (L + 1), a = line[j], y = a * (1 - fr) + line[(j + 1) % (L + 1)] * fr;
      d[i] = a;
      line[j] = damp * (0.5 * y + 0.5 * prev);
      prev = y;
      pk = Math.max(pk, Math.abs(a));
    }
    for (let i = 0; i < len; i++) d[i] *= (0.8 / (pk || 1)) * Math.min(1, (len - i) / (sr * 0.08));
    strings.set(n, b);
    return b;
  }
  /** 현 하나 뜯기. bend: 뜯은 뒤 미는 떨림 */
  function pluck(t: number, n: string, gain: number, o: { pan?: number; send?: number; bend?: boolean; band?: boolean } = {}) {
    if (!N[n]) return;
    const s = ctx.createBufferSource(), g = tail({ pan: o.pan ?? (N[n] - 330) / 900, send: o.send ?? 0.3, band: o.band });
    s.buffer = string(n);
    if (o.bend) for (let i = 0; i < 14; i++) s.playbackRate.setTargetAtTime(1 + 0.011 * Math.sin(i * 1.9) * Math.min(1, i / 4), t + 0.12 + i * 0.07, 0.03);
    g.gain.value = gain;
    s.connect(g);
    s.start(t);
  }
  /** 줄 훑기 */
  function sweep(t: number, from: number, to: number, dt: number, gain: number) {
    const dir = from < to ? 1 : -1;
    for (let i = from, k = 0; dir > 0 ? i <= to : i >= to; i += dir, k++) pluck(t + k * dt * (1 - k * 0.02), UP[i], gain * (0.6 + 0.4 * (k / Math.abs(to - from || 1))));
  }
  /** 피리: 둥근 음 + 숨소리, 뒤로 갈수록 떤다. 앞 음에서 미끄러져 들어온다 */
  function flute(t: number, n: string, d: number, gain0: number, from?: string) {
    const gain = gain0 * 0.68, f = N[n], g = tail({ send: 0.55, pan: -0.12 }), vib = ctx.createOscillator(), dep = ctx.createGain();
    vib.frequency.value = 5.1;
    dep.gain.setValueAtTime(0, t);
    dep.gain.linearRampToValueAtTime(f * 0.011, t + Math.min(d, 0.9));
    vib.connect(dep);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.09);
    g.gain.setTargetAtTime(gain * 0.78, t + 0.12, 0.2);
    g.gain.setTargetAtTime(0.0001, t + d - 0.12, 0.07);
    for (const [h, a] of [[1, 1], [2, 0.26], [3, 0.1], [4, 0.03]]) {
      const o = ctx.createOscillator(), v = ctx.createGain();
      o.frequency.setValueAtTime((from ? N[from] : f * 0.965) * h, t);
      o.frequency.exponentialRampToValueAtTime(f * h, t + (from ? 0.11 : 0.06));
      dep.connect(o.frequency);
      v.gain.value = a;
      o.connect(v).connect(g);
      o.start(t);
      o.stop(t + d + 0.4);
    }
    vib.start(t);
    vib.stop(t + d + 0.4);
    hiss(t, 0.05, Math.max(0.2, d * 0.9), f * 2.1, f * 2, 3.5, { gain: gain * 0.34, send: 0.4, pan: -0.12 });
  }
  /** 꽃잎 방울: 높은 다섯 음이 흩어진다 */
  function petals(t: number, n: number, gain: number, span: number, pan = 0) {
    for (let i = 0; i < n; i++) {
      const at = t + span * Math.pow(rnd(), 1.5), f = N[UP[5 + Math.floor(rnd() * 6)]] * (rnd() < 0.5 ? 2 : 4), g = tail({ pan: clamp(pan + (rnd() - 0.5) * 1.1, -0.7, 0.7), send: 0.5 }), o = ctx.createOscillator(), d = 0.25 + rnd() * 0.55;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain * (0.4 + rnd() * 0.6), at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g);
      o.start(at);
      o.stop(at + d + 0.02);
    }
  }
  /** 검은 기운: 어긋난 낮은 두 음이 으르렁댄다 */
  function dread(t: number, d: number, gain: number) {
    for (const [f, p] of [[55, -0.3], [58.3, 0.3], [82.4, 0]]) {
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = tail({ pan: p, send: 0.25 });
      o.type = "sawtooth";
      o.frequency.value = f;
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(90, t);
      lp.frequency.linearRampToValueAtTime(260, t + d * 0.7);
      lp.frequency.linearRampToValueAtTime(100, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + d * 0.45);
      g.gain.linearRampToValueAtTime(0.0001, t + d);
      o.connect(lp).connect(g);
      o.start(t);
      o.stop(t + d + 0.05);
    }
    hiss(t, d * 0.5, d, 500, 1400, 4, { gain: gain * 0.5, send: 0.6, pan: 0.4 }); // 속삭임 같은 바람
  }
  const shing = (t: number, gain: number, pan: number, rate = 1.25) => clip(pick(["ringB", "ringA"]), t, { gain, rate, pan, send: 0.5 });

  function onEvent(e: HwasanEvent, when = ctx.currentTime) {
    if (kit.isDead()) return;
    const t = when, pan = (e.x - 0.5) * 1.2, r = 0.66 + 0.34 * clamp(e.s, 0, 1), q = e.soft ? 0.36 : 1;
    switch (e.k) {
      case "start":
        blow(t, 0.34, 0.9);
        petals(t, 9, 0.02, 1.2);
        break;
      case "form":
        if (e.f === "open") {
          pluck(t + 0.1, "A2", 0.4, { bend: true, send: 0.5 });
          pluck(t + 0.16, "E4", 0.24, { send: 0.5 });
          flute(t + 0.3, "A4", 0.75, 0.15);
          flute(t + 1.02, "C5", 0.32, 0.14, "A4");
          flute(t + 1.32, "D5", 0.3, 0.14, "C5");
          flute(t + 1.6, "E5", 1.5, 0.16, "D5");
          pluck(t + 1.6, "A3", 0.26, { bend: true, send: 0.5 });
          pluck(t + 2.4, "G4", 0.18, { send: 0.5 });
        } else if (e.f === "dance") {
          sweep(t, 0, 10, 0.034, 0.3);
          flute(t + 0.36, "A5", 0.5, 0.09, "G5");
        } else if (e.f === "dots") pluck(t, "A3", 0.36, { bend: true });
        else if (e.f === "fall") {
          duck(t, 0.12, 1.4);
          pluck(t, "E3", 0.44, { bend: true, send: 0.6 });
          pluck(t + 0.04, "E4", 0.26, { send: 0.6 });
        } else {
          drum(t, "deong", 0.7, { send: 0.6 });
          sweep(t, 0, 7, 0.026, 0.3);
        }
        break;
      case "mist":
        dread(t, 5, 0.17);
        blow(t, 0.18, 0.8);
        break;
      case "eyes":
        gong(t, 0.42, 4.5);
        thump(t, 82, 36, 0.7, { gain: 0.7, send: 0.4 });
        break;
      case "draw":
        clip("draw", t, { gain: 0.3, rate: 1.16, pan, send: 0.3 });
        shing(t + 0.1, 0.2, pan, 1.3);
        break;
      case "faces": // 얼굴 컷 셋: 한 칸마다 쿵, 눈을 뜰 때 챙
        blow(t, 0.05, 0.1);
        [["A2", "A3", "E4"], ["C3", "C4", "G4"], ["D3", "D4", "A4"]].forEach((c, i) => {
          const at = t + i * 0.36, p = [0, -0.5, 0.5][i];
          drum(at, "deong", 0.8, { send: 0.5, pan: p * 0.5 });
          clip(pick(["whooshA", "whooshD"]), at - 0.02 < t ? t : at - 0.02, { gain: 0.4, rate: 0.8, pan: p, send: 0.2 });
          c.forEach((n, j) => pluck(at + j * 0.014, n, 0.34, { pan: p, send: 0.4 }));
          shing(at + 0.4, 0.15, p, 1.5 + i * 0.12);
        });
        break;
      case "step":
        crunch(t, 0.1 * q, pan);
        break;
      case "beat":
        if (e.heavy) {
          drum(t, "deong", 0.42, { send: 0.5, band: true });
          break;
        }
        {
          const n = (e.n ?? 0) % 32, s = RIFF[n >> 3][n & 7];
          if (s !== "-") pluck(t, s, n % 4 ? 0.15 : 0.22, { band: true, send: 0.16 });
          if (n % 8 === 0) pluck(t, ["A2", "C3", "D3", "E3"][n >> 3], 0.26, { band: true, pan: 0, send: 0.2 });
          if (n % 8 === 0 || n % 16 === 11) drum(t, "deong", 0.34, { band: true, send: 0.22 });
          else if (n % 8 === 4) drum(t, "kung", 0.28, { band: true, send: 0.2 });
          else if (n % 8 === 6 || n % 8 === 3) drum(t, "deok", 0.24, { band: true, send: 0.12 });
        }
        break;
      case "swing": {
        const g = (e.thin ? 0.5 : 1) * q;
        if (!e.soft) duck(t, 0.5, 0.14); // 가락을 잠깐 눌러 칼바람이 앞으로 나오게
        clip(pick(["whooshA", "whooshC", "whooshD", "whooshB"]), t, { gain: 0.38 * g, rate: 1.12 * r, pan, send: 0.16 });
        clip(pick(["swishB", "swishA", "swishC"]), t + 0.015, { gain: 0.55 * g, rate: 1.05 * r, pan });
        if (e.ring) {
          hiss(t, 0.24, 0.62, 700, 2600, 1.4, { gain: 0.34, pan, send: 0.3 });
          clip("whooshC", t + 0.2, { gain: 0.24, rate: 0.92, pan: -pan, send: 0.2 });
          petals(t + 0.1, 12, 0.026, 0.9, pan);
        }
        break;
      }
      case "hop":
        clip("swishC", t, { gain: 0.3, rate: 0.75, pan });
        break;
      case "land":
        crunch(t, 0.24, pan);
        petals(t, 7, 0.022, 0.6, pan);
        break;
      case "hit": {
        const v = q * (e.mass ? 0.5 : 1);
        if (!e.soft) duck(t, 0.4, 0.16);
        thump(t, 150, 48, 0.19, { gain: 0.85 * v, pan, send: 0.2 });
        hiss(t, 0.004, 0.14, 6000, 1300, 1.1, { gain: 0.6 * v, pan, send: 0.28 });
        hiss(t + 0.012, 0.01, 0.12, 900, 280, 0.7, { gain: 0.5 * v, pan }, "lowpass");
        hiss(t + 0.05, 0.06, 0.5, 2600, 5200, 0.8, { gain: 0.12 * v, pan, send: 0.3 }); // 꽃잎이 흩어지는 숨
        petals(t + 0.03, e.soft ? 2 : 5, 0.028 * v, 0.4, pan);
        break;
      }
      case "fall":
        thump(t, 100, 48, 0.16, { gain: 0.24 * q, pan });
        break;
      case "clash":
        if (!e.soft) duck(t, 0.4, 0.15);
        clip(pick(["clashA", "clashC", "clashB"]), t, { gain: 1.2 * q, rate: 1.12, pan, send: 0.35 });
        shing(t, 0.36 * q, pan, 1.05);
        break;
      case "dot": // 찌를 때마다 한 음씩 올라간다
        clip("swishB", t, { gain: 0.34, rate: 1.5, pan });
        pluck(t, UP[2 + (e.i ?? 0)], 0.42, { pan, send: 0.35 });
        petals(t, 2, 0.02, 0.1, pan);
        break;
      case "dotburst":
        duck(t, 0.2, 0.4);
        shing(t, 0.34, pan, 1.4);
        drum(t + 0.03, "deong", 0.9, { send: 0.5 });
        for (const n of ["A3", "E4", "A4", "D5", "A5"]) pluck(t + 0.02 + rnd() * 0.02, n, 0.3, { send: 0.4 });
        petals(t + 0.05, 22, 0.03, 1.1, pan);
        break;
      case "petals": // 돌아보지 않고 검끝을 떨친다
        shing(t, 0.3, pan, 1.1);
        sweep(t + 0.05, 9, 1, 0.05, 0.2);
        petals(t + 0.1, 16, 0.026, 1.2);
        break;
      case "charge":
        dread(t, 1.3, 0.3);
        hiss(t, 0.85, 0.95, 120, 900, 1.2, { gain: 0.6, send: 0.3, pan: 0.4 }, "lowpass");
        blow(t, 0.7, 0.4);
        break;
      case "wave":
        duck(t, 0.2, 0.5);
        thump(t, 92, 28, 1.1, { gain: 1.15, send: 0.5 });
        hiss(t, 0.05, 1.5, 2200, 160, 0.6, { gain: 0.95, pan: 0.2, send: 0.35 }, "lowpass");
        gong(t, 0.5, 3);
        break;
      case "block":
        clip(pick(["clashC", "clashA"]), t, { gain: 0.8, rate: 0.95, pan, send: 0.4 });
        clip("maceB", t, { gain: 0.4, rate: 0.9, pan, send: 0.3 });
        shing(t, 0.34, pan, 0.92);
        hiss(t + 0.05, 0.05, 0.7, 1500, 500, 0.8, { gain: 0.26, pan }); // 신발이 돌바닥에 끌린다
        break;
      case "focus":
        flute(t, "E4", 1.5, 0.1, "D4");
        break;
      case "eye": // 숨을 멈춘다 — 심장 두 번, 눈을 뜨는 순간 챙
        blow(t, 0.03, 0.12);
        for (const d of [0.05, 0.27, 0.85, 1.07]) thump(t + d, 64, 38, 0.24, { gain: d === 0.05 || d === 0.85 ? 0.95 : 0.6, send: 0.15 });
        shing(t + 0.62, 0.3, 0, 1.6);
        break;
      case "gather":
        hiss(t + 0.3, 1.35, 1.5, 900, 6500, 1.6, { gain: 0.3, send: 0.4 });
        for (let i = 0; i < 9; i++) petals(t + 0.4 + i * 0.15, 1 + (i >> 2), 0.012 + i * 0.002, 0.12);
        break;
      case "stroke": { // 다섯 획 = 다섯 음
        const i = e.i ?? 0, n = ["A3", "C4", "D4", "E4", "A4"][i], lo = ["A2", "C3", "D3", "E3", "A2"][i], w = i === 4 ? 1.35 : 1;
        clip(pick(["whooshA", "whooshD"]), t, { gain: 0.4 * w, rate: i === 4 ? 0.72 : 0.95 + i * 0.05, pan, send: 0.3 });
        shing(t, 0.24 * w, pan, 1 + i * 0.08);
        drum(t, "deong", 0.62 * w, { send: 0.5 });
        pluck(t, n, 0.46 * w, { send: 0.45, pan: 0 });
        pluck(t, lo, 0.34 * w, { send: 0.4, pan: 0 });
        petals(t, 5 + i * 2, 0.022, 0.4, pan);
        break;
      }
      case "last":
        blow(t, 0.05, 0.1);
        break;
      case "bloom": // 큰 매화가 열린다
        gong(t, 0.8, 6);
        thump(t, 110, 40, 0.9, { gain: 0.9, send: 0.5 });
        sweep(t, 0, 10, 0.03, 0.34);
        flute(t + 0.25, "A5", 1.7, 0.1, "E5");
        petals(t, 26, 0.024, 2);
        break;
      case "burst":
        duck(t, 0.2, 0.6);
        drum(t, "deong", 1.1, { send: 0.8 });
        thump(t, 96, 30, 0.9, { gain: 1, send: 0.5 });
        hiss(t, 0.05, 2.4, 6200, 1200, 0.7, { gain: 0.5, send: 0.45 });
        for (const n of ["A2", "E3", "A3", "C4", "E4", "A4"]) pluck(t + rnd() * 0.03, n, 0.32, { send: 0.5 });
        petals(t + 0.05, 46, 0.032, 2.6);
        blow(t + 0.3, 0.3, 1.2);
        // 꽃비 속의 가락
        [["E5", 1.5, 1.0], ["D5", 2.45, 0.4], ["C5", 2.83, 0.42], ["A4", 3.22, 1.5], ["G4", 4.75, 0.42], ["A4", 5.13, 0.42], ["C5", 5.52, 0.75], ["D5", 6.22, 0.42], ["A4", 6.62, 2.1]].forEach(([n, at, d], i, a) => flute(t + (at as number), n as string, d as number, 0.15, i ? (a[i - 1][0] as string) : undefined));
        [["A2", 1.5], ["E4", 1.82], ["A4", 2.14], ["C3", 2.85], ["G4", 3.2], ["A2", 3.55], ["E4", 3.9], ["C5", 4.25], ["D3", 4.8], ["A4", 5.15], ["C3", 5.55], ["G4", 5.9], ["A2", 6.65], ["E4", 7.0], ["A4", 7.35], ["E5", 7.7]].forEach(([n, at]) => pluck(t + (at as number), n as string, 0.2, { send: 0.5, bend: (at as number) > 6 }));
        break;
      case "click": // 검을 거두는 소리
        clip("draw", t - 0.32 < when ? t : t - 0.32, { gain: 0.1, rate: 1.5, pan, send: 0.2 });
        clip("clashB", t, { gain: 0.26, rate: 1.9, pan, send: 0.35 });
        thump(t, 240, 120, 0.06, { gain: 0.3, pan });
        if (e.id === "A") petals(t + 0.05, 6, 0.018, 0.8);
        break;
      case "curtain":
        hiss(t, 1.1, 1.9, 1200, 5200, 0.7, { gain: 0.3, send: 0.3 });
        petals(t, 18, 0.018, 1.6);
        break;
    }
  }
  blow(ctx.currentTime, 0.34, 0.6);
  return { onEvent, setSamples: kit.setSamples, stop: kit.stop };
}
