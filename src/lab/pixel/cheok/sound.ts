// 「척준경」 소리 — 장면(scene.js)이 보내는 신호(onEvent)를 받아 그 자리에서 낸다. 그래서 멈칫·느린 화면에서도 그림과 안 어긋난다.
//  녹음(CC0, sound-map.ts): 칼 부딪침·철퇴·갑옷·칼바람·나팔·군중.  합성(파일 없음): 북·징·눈바람·눈 밟는 소리·베는 소리·화살.
//  북: 싸움 동안 「덩 덩 쿵덕쿵」 여덟 칸, 우두머리 앞에선 한 번씩 무겁게, 마지막 한 칼 앞에선 멎는다.
// 녹음을 아직 못 받았어도 합성 소리만으로 돈다. 검사·들어 보기: tmp/lab-pixel/cheok/sound/render.mjs
import { clamp, createKit } from "./kit";

export { clipShift } from "./kit";

export type CheokEvent = {
  k: "start" | "draw" | "shout" | "step" | "swing" | "hit" | "clash" | "whiz" | "arrow" | "jump" | "slam" | "fall" | "drop" | "beat" | "duel" | "slow" | "still" | "flick" | "cheer" | "gust";
  /** 화면 가로 자리 0–1 */
  x: number;
  /** 시간 빠르기(느린 화면이면 1 보다 작다) */
  s: number;
  kind?: string;
  last?: boolean;
  thin?: boolean;
  long?: boolean;
  w?: string;
  /** beat: 여덟 칸 가운데 몇째 · duel 북이면 slow */
  n?: number;
  heavy?: boolean;
};

export function createCheokSound(ctx: BaseAudioContext, samples: AudioBuffer | null = null) {
  const kit = createKit(ctx, samples, 1108), { rnd, pick, clip, hiss, thump, drum, gong, crunch, duck, blow } = kit;
  let duel = false;

  function onEvent(e: CheokEvent, when = ctx.currentTime) {
    if (kit.isDead()) return;
    const t = when, pan = (e.x - 0.5) * 1.2, r = 0.62 + 0.38 * clamp(e.s, 0, 1);
    switch (e.k) {
      case "start":
        duel = false;
        blow(t, 0.46, 0.9);
        break;
      case "draw":
        clip("draw", t, { gain: 0.2, pan, send: 0.25 });
        break;
      case "shout":
        gong(t, 0.75, 4.5);
        drum(t, "deong", 1, { send: 0.55 });
        clip("horn", t + 0.03, { gain: 0.42, rate: 0.9, send: 0.5 });
        clip("crowd", t + 0.4, { gain: 0.2, rate: 0.88, pan: 0.45, send: 0.5, lp: 1500 });
        break;
      case "beat":
        if (e.heavy) drum(t, "deong", 0.5, { send: 0.5, band: true });
        else if (e.n === 0) drum(t, "deong", 0.4, { band: true });
        else if (e.n === 2) drum(t, "deong", 0.34, { band: true });
        else if (e.n === 4 || e.n === 6) drum(t, "kung", 0.32, { band: true });
        else if (e.n === 5) drum(t, "deok", 0.34, { band: true });
        break;
      case "step":
        crunch(t, 0.16, pan);
        break;
      case "swing": {
        const g = e.thin ? 0.55 : 1;
        clip(pick(["whooshA", "whooshC", "whooshD", "whooshB"]), t, { gain: 0.22 * g, rate: r, pan, send: 0.12 });
        clip(pick(["swishB", "swishA", "swishC"]), t + 0.02, { gain: 0.3 * g, rate: 0.85 * r, pan });
        if (e.long) clip("whooshC", t + 0.2, { gain: 0.24, rate: 0.9, pan: -pan, send: 0.12 });
        break;
      }
      case "hit": {
        const v = e.last ? 1.45 : 1.25;
        duck(t, 0.3, 0.2);
        thump(t, 150, 46, 0.2, { gain: 0.85 * v, pan, send: 0.2 });
        hiss(t, 0.004, 0.15, 5200, 1100, 1.1, { gain: 0.55 * v, pan, send: 0.25 });
        hiss(t + 0.012, 0.01, 0.13, 900, 280, 0.7, { gain: 0.6 * v, pan }, "lowpass");
        if (e.kind !== "light") {
          clip(pick(["mailA", "mailB"]), t, { gain: 0.42, rate: r, pan, send: 0.2 });
          clip(pick(["haftA", "maceB"]), t, { gain: 0.34, rate: 0.9, pan, send: 0.2 });
        }
        if (e.last) {
          drum(t, "deong", 1.1, { send: 0.8 });
          gong(t + 0.02, 0.8, 6);
          clip("ringB", t, { gain: 0.32, rate: 0.72, send: 0.6 });
        }
        break;
      }
      case "clash":
        duck(t, 0.35, 0.18);
        clip(duel ? pick(["maceA", "maceB"]) : pick(["clashA", "clashC", "clashB"]), t, { gain: 1.05, pan, send: 0.35, rate: duel ? 0.86 : 1 });
        clip(pick(["ringA", "ringB", "ringC"]), t, { gain: duel ? 0.5 : 0.4, rate: duel ? 0.74 : 0.94, pan, send: 0.45 });
        thump(t, duel ? 120 : 170, duel ? 42 : 80, duel ? 0.32 : 0.12, { gain: duel ? 0.8 : 0.35, pan, send: 0.25 });
        break;
      case "whiz":
        hiss(t, 0.27, 0.36, 3400, 1700, 5, { gain: 0.34, pan: 0.45, send: 0.1 });
        break;
      case "arrow":
        duck(t, 0.45, 0.12);
        clip(pick(["clashB", "clashA", "clashC"]), t, { gain: 0.6, rate: 1.5, pan, send: 0.4 });
        clip("wood", t, { gain: 0.3, rate: 1.25, pan });
        break;
      case "jump":
        crunch(t, 0.28, pan);
        clip("swishC", t + 0.03, { gain: 0.35, rate: 0.7, pan });
        break;
      case "slam":
        duck(t, 0.3, 0.3);
        thump(t, 105, 34, 0.5, { gain: 1, pan, send: 0.4 });
        hiss(t, 0.012, 0.5, 2400, 420, 0.6, { gain: 0.5, pan, send: 0.2 }, "lowpass");
        break;
      case "fall":
        thump(t, 100, 48, 0.17, { gain: 0.34, pan });
        hiss(t, 0.012, 0.24, 2000, 600, 0.6, { gain: 0.22, pan }, "lowpass");
        if (e.kind !== "light") clip("mailB", t, { gain: 0.16, rate: 0.85 * r, pan });
        break;
      case "drop":
        clip(e.w === "spear" || e.w === "bow" ? "wood" : e.w === "mace" ? "dropB" : "dropA", t, { gain: e.w === "arrow" ? 0 : 0.2, rate: (0.8 + rnd() * 0.25) * r, pan, send: 0.2 });
        break;
      case "duel":
        duel = true;
        blow(t, 0.36, 0.4);
        break;
      case "slow": // 숨을 멈춘다: 바람이 잦아들고 낮은 울림이 차오른다
        blow(t, 0.12, 0.12);
        hiss(t, 0.7, 0.8, 90, 420, 1.2, { gain: 0.5, send: 0.2 }, "lowpass");
        break;
      case "still":
        blow(t, 0.42, 1.2);
        break;
      case "flick":
        clip("whooshB", t, { gain: 0.3, rate: 1.1, pan, send: 0.15 });
        break;
      case "cheer":
        for (const [dt, g] of [[0, 0.7], [0.5, 0.6], [1, 0.55], [1.25, 0.55], [1.5, 0.8]]) drum(t + dt, "deong", g, { send: 0.5 });
        clip("crowd", t + 0.1, { gain: 0.36, rate: 0.94, pan: 0.35, send: 0.4, lp: 3200 });
        clip("crowd", t + 0.55, { gain: 0.26, rate: 0.83, pan: 0.1, send: 0.5, lp: 2600 });
        clip("horn", t + 1.5, { gain: 0.34, rate: 1, send: 0.6 });
        break;
      case "gust":
        blow(t, 1.5, 0.7);
        break;
    }
  }
  blow(ctx.currentTime, 0.46, 0.6);
  return { onEvent, setSamples: kit.setSamples, stop: kit.stop };
}
