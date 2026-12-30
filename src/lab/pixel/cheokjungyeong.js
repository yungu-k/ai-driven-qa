// 작품 03 「척준경」 — 1108년 정월 해 질 녘, 가한촌 병목(甁項)의 좁은 길. 에워싸인 윤관을 구하러 홀로 뛰어든 척준경(Dean 12-30).
// 바탕: 『고려사』 권96 윤관 열전 「크게 소리를 지르며 적진으로 돌진하여 10여 명을 때려 죽였다(乃大呼突陣 擊殺十餘人)」 · 「날이 저물자 영주성으로 들어왔다」 · 「윤관이 울면서 손을 잡고」.
// 그림 파일 없이 cheok/ 이 칸마다 그린다: raster(살 붙이기·석양빛) · rig(뼈대) · body(갑옷·천) · world(골짜기) · script(안무) · scene(물리·효과) · sound(소리, 장면 신호를 받아 낸다).
import { createScene } from "./cheok/scene.js";

export const paint = "#b98d9f"; // 눈보라 빛(scene.js 의 paint 와 같다)
const STILL = 11.02; // 움직임 줄이기일 때 멈춰 둘 순간 — 뛰어내리며 베는 장면

export function mount(host, opts = {}) {
  const reduce = opts.reduce ?? (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const cv = document.createElement("canvas"); cv.style.cssText = "position:absolute;left:0;bottom:0;image-rendering:pixelated;touch-action:none";
  host.appendChild(cv); const ctx = cv.getContext("2d", { alpha: false });
  let s, img, w0 = 0, h0 = 0, raf = 0, last = 0, acc = 0, ema = 16, skip = 0, quiet = false, frames = 0, rt = 0;

  const draw = () => { s.render(); ctx.putImageData(img, 0, 0); frames++; };
  function layout() {
    w0 = innerWidth; h0 = innerHeight; const PX = Math.min(4, Math.max(2, Math.round(w0 / 640))), W = Math.ceil(w0 / PX), H = Math.ceil(h0 / PX);
    s = createScene(W, H, { onEvent: reduce ? undefined : opts.onEvent }); cv.width = W; cv.height = H; cv.style.width = W * PX + "px"; cv.style.height = H * PX + "px";
    img = new ImageData(new Uint8ClampedArray(s.px.buffer), W, H); acc = 0;
    if (reduce) while (s.drama < STILL) s.step();
    draw();
  }
  function loop(now) {
    raf = requestAnimationFrame(loop); const d = Math.min(100, now - last); last = now; ema += (d - ema) * 0.05; acc += (d / 1000) * (quiet ? 0.5 : 1);
    let n = 0; while (acc >= 1 / 60 && n < 5) { s.step(); acc -= 1 / 60; n++; } if (n === 5) acc = 0; // 많이 밀리면 버린다(느려질 뿐 건너뛰지 않는다)
    if (!n || (ema > 26 && (skip ^= 1))) return; // 느린 기기: 두 번에 한 번만 그린다
    draw();
  }
  const play = () => { if (reduce || raf) return; last = performance.now(); raf = requestAnimationFrame(loop); }, pause = () => { cancelAnimationFrame(raf); raf = 0; };
  const onVis = () => (document.hidden ? pause() : play());
  const onResize = () => { // 폰 주소창이 접히는 정도(폭 그대로·높이 조금)는 다시 짓지 않는다
    if (innerWidth === w0 && Math.abs(innerHeight - h0) < 130) return; clearTimeout(rt); rt = setTimeout(layout, 180); };
  layout(); addEventListener("resize", onResize); document.addEventListener("visibilitychange", onVis); if (!document.hidden) play();
  return {
    stop() { pause(); clearTimeout(rt); removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVis); cv.remove(); },
    setQuiet(on) { quiet = !!on; },
    _probe: () => ({ ...s.probe(), W: s.W, H: s.H, frames, running: !!raf, ema }),
  };
}
