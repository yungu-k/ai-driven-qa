// 소리 도구 — 척준경·화산 두 작품이 같이 쓴다: 녹음 조각 틀기, 잡음·북·징 합성, 골짜기 울림, 바람.
import { MAP, MARK, type Clip } from "./sound-map";

export type Opt = { gain?: number; rate?: number; pan?: number; send?: number; lp?: number; band?: boolean };
const LEVEL = 0.8;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** 녹음 파일의 앞 밀림: 0.1 초에 찍어 둔 「딱」을 찾아 그 차이를 돌려준다 */
export function clipShift(buf: AudioBuffer): number {
  const d = buf.getChannelData(0), n = Math.min(d.length, Math.floor(buf.sampleRate * 0.35));
  let p = 0, pi = 0;
  for (let i = 0; i < n; i++) if (Math.abs(d[i]) > p) (p = Math.abs(d[i])), (pi = i);
  return p > 0.2 ? pi / buf.sampleRate - MARK : 0;
}

/** seed: 잡음·미세한 흔들림의 씨앗(같은 씨앗 = 같은 소리) */
export function createKit(ctx: BaseAudioContext, samples: AudioBuffer | null, seed: number) {
  const sr = ctx.sampleRate;
  let buf = samples, shift = buf ? clipShift(buf) : 0, dead = false, turn = 0;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = <T,>(a: readonly T[]): T => a[turn++ % a.length];

  const noise = ctx.createBuffer(1, sr * 3, sr);
  for (let i = 0, d = noise.getChannelData(0); i < d.length; i++) d[i] = rnd() * 2 - 1;
  // 골짜기 울림: 어둡게 사그라드는 꼬리 + 산에 되튄 메아리 셋
  const ir = ctx.createBuffer(2, Math.floor(sr * 2.4), sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      lp += (0.1 + 0.22 * Math.exp(-t * 5)) * (rnd() * 2 - 1 - lp);
      let e = Math.exp(-t / 0.42) * Math.min(1, t / 0.012);
      for (const [at, a] of [[0.17, 0.5], [0.36, 0.32], [0.62, 0.2]]) if (t > at + ch * 0.019) e += a * Math.exp(-(t - at) / 0.05);
      d[i] = lp * e;
    }
  }
  const bus = ctx.createGain(), verb = ctx.createConvolver(), wet = ctx.createGain(), comp = ctx.createDynamicsCompressor(), out = ctx.createGain();
  verb.buffer = ir;
  wet.gain.value = 0.7;
  comp.threshold.value = -9;
  comp.knee.value = 8;
  comp.ratio.value = 7;
  comp.attack.value = 0.002;
  comp.release.value = 0.22;
  out.gain.value = LEVEL;
  // 북은 따로 모은다 — 칼이 닿는 순간 잠깐 눌러 타격이 앞으로 나오게
  const band = ctx.createGain();
  band.connect(bus);
  const duck = (t: number, to: number, back: number) => {
    band.gain.setTargetAtTime(to, t, 0.008);
    band.gain.setTargetAtTime(1, t + back, 0.12);
  };
  verb.connect(wet).connect(bus);
  bus.connect(comp).connect(out).connect(ctx.destination);

  // 눈바람: 잡음 두 갈래(낮은 웅웅 · 높은 쉬익)가 서로 다른 박자로 일렁인다
  const wind = ctx.createGain();
  wind.gain.value = 0;
  wind.connect(bus);
  const loops: AudioScheduledSourceNode[] = [];
  for (const [f, q, g, lfo, dep, pan] of [[330, 0.9, 0.5, 0.11, 0.28, -0.25], [1150, 1.6, 0.16, 0.23, 0.11, 0.35]]) {
    const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), v = ctx.createGain(), p = ctx.createStereoPanner(), o = ctx.createOscillator(), od = ctx.createGain(), of = ctx.createGain();
    s.buffer = noise;
    s.loop = true;
    bp.type = "bandpass";
    bp.frequency.value = f;
    bp.Q.value = q;
    v.gain.value = g;
    p.pan.value = pan;
    o.frequency.value = lfo;
    od.gain.value = dep;
    of.gain.value = f * 0.3;
    o.connect(od).connect(v.gain);
    o.connect(of).connect(bp.frequency);
    s.connect(bp).connect(v).connect(p).connect(wind);
    s.start(0, pan > 0 ? 1.3 : 0);
    o.start();
    loops.push(s, o);
  }
  const blow = (t: number, to: number, tc: number) => wind.gain.setTargetAtTime(to, t, tc);

  /** 소리 한 줄기의 끝: 크기 → 좌우 → 바로 + 울림 */
  function tail(o: Opt): GainNode {
    const g = ctx.createGain(), p = ctx.createStereoPanner();
    p.pan.value = clamp(o.pan ?? 0, -0.7, 0.7);
    g.connect(p).connect(o.band ? band : bus);
    if (o.send) {
      const s = ctx.createGain();
      s.gain.value = o.send;
      p.connect(s).connect(verb);
    }
    return g;
  }
  function clip(name: Clip, t: number, o: Opt) {
    if (!buf) return;
    const [at, d] = MAP[name], s = ctx.createBufferSource(), g = tail(o);
    s.buffer = buf;
    s.playbackRate.value = (o.rate ?? 1) * (0.97 + rnd() * 0.06);
    g.gain.value = o.gain ?? 1;
    if (o.lp) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = o.lp;
      s.connect(f).connect(g);
    } else s.connect(g);
    s.start(t, Math.max(0, at + shift), d);
  }
  /** 잡음 한 번: 걸러 낸 높이가 f0 → f1 로 움직이고 a 초에 가장 크고 d 초에 사라진다 */
  function hiss(t: number, a: number, d: number, f0: number, f1: number, q: number, o: Opt, type: BiquadFilterType = "bandpass") {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = tail(o), v = o.gain ?? 1;
    s.buffer = noise;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g);
    s.start(t, rnd() * 2, d + 0.02);
  }
  /** 음이 뚝 떨어지는 낮은 쿵 */
  function thump(t: number, f0: number, f1: number, d: number, o: Opt) {
    const s = ctx.createOscillator(), g = tail(o);
    s.frequency.setValueAtTime(f0, t);
    s.frequency.exponentialRampToValueAtTime(f1, t + d * 0.45);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain ?? 1, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(g);
    s.start(t);
    s.stop(t + d + 0.02);
  }
  /** 북: 덩(양쪽) · 쿵(낮은 쪽) · 덕(높은 쪽 채) */
  function drum(t: number, kind: "deong" | "kung" | "deok", gain: number, o: Opt = {}) {
    const p = { pan: o.pan ?? 0, send: o.send ?? 0.3, band: o.band };
    if (kind !== "deok") {
      thump(t, 128, 58, 0.62, { ...p, gain });
      thump(t, 204, 98, 0.26, { ...p, gain: gain * 0.42 });
      hiss(t, 0.003, 0.07, 900, 260, 0.6, { ...p, gain: gain * 0.7 }, "lowpass");
    }
    if (kind !== "kung") {
      thump(t, 390, 250, 0.11, { ...p, gain: gain * 0.34 });
      hiss(t, 0.002, 0.05, 2600, 1500, 0.9, { ...p, gain: gain * 0.62 });
    }
  }
  /** 징: 어긋난 배음 여섯이 맥놀이하며 길게, 치고 나서 살짝 올라간다 */
  function gong(t: number, gain: number, d = 5) {
    for (const [r, a, k] of [[1, 1, 1], [1.007, 0.7, 0.9], [1.52, 0.42, 0.6], [2.03, 0.5, 0.55], [2.74, 0.26, 0.35], [3.61, 0.16, 0.22]]) {
      const s = ctx.createOscillator(), g = tail({ send: 0.35, pan: (r - 1.8) * 0.12 });
      s.frequency.setValueAtTime(146 * r, t);
      s.frequency.linearRampToValueAtTime(152 * r, t + 0.9);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain * a * 0.3, t + 0.03 + 0.05 * k);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d * k);
      s.connect(g);
      s.start(t);
      s.stop(t + d * k + 0.05);
    }
    hiss(t, 0.003, 0.09, 1400, 500, 0.7, { gain: gain * 0.35, send: 0.3 });
  }
  const crunch = (t: number, gain: number, pan: number) => {
    for (const [dt, a] of [[0, 1], [0.045, 0.7], [0.08, 0.4]]) hiss(t + dt + rnd() * 0.01, 0.006, 0.05 + rnd() * 0.03, 2600 + rnd() * 900, 1300, 0.8, { gain: gain * a, pan });
    thump(t, 95, 60, 0.07, { gain: gain * 0.7, pan });
  };

  return {
    rnd, pick, tail, clip, hiss, thump, drum, gong, crunch, duck, blow,
    isDead: () => dead,
    /** 녹음이 늦게 오면 그때부터 낸다 */
    setSamples(b: AudioBuffer) {
      buf = b;
      shift = clipShift(b);
    },
    stop() {
      if (dead) return;
      dead = true;
      const t = ctx.currentTime;
      out.gain.setTargetAtTime(0, t, 0.05);
      loops.forEach(s => s.stop(t + 0.4));
      setTimeout(() => out.disconnect(), 450);
    },
  };
}
