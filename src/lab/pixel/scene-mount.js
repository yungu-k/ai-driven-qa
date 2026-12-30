// 장면 띄우기 — 척준경·화산처럼 createScene(W, H, { onEvent }) 를 쓰는 작품이 같이 쓴다. 계약은 docs/lab-pixel-brief.md 「작품 모듈 계약」.
/** still: 움직임 줄이기일 때 멈춰 둘 순간(장면 시각, 초) */
export function mountScene(createScene, still, host, opts = {}) {
  const reduce = opts.reduce ?? (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const cv = document.createElement("canvas"); cv.style.cssText = "position:absolute;left:0;bottom:0;image-rendering:pixelated;touch-action:none";
  host.appendChild(cv); const ctx = cv.getContext("2d", { alpha: false });
  let s, img, w0 = 0, h0 = 0, raf = 0, last = 0, acc = 0, ema = 16, skip = 0, quiet = false, frames = 0, rt = 0;

  const draw = () => { s.render(); ctx.putImageData(img, 0, 0); frames++; };
  function layout() {
    w0 = innerWidth; h0 = innerHeight; const PX = Math.min(4, Math.max(2, Math.round(w0 / 640))), W = Math.ceil(w0 / PX), H = Math.ceil(h0 / PX);
    s = createScene(W, H, { onEvent: reduce ? undefined : opts.onEvent }); cv.width = W; cv.height = H; cv.style.width = W * PX + "px"; cv.style.height = H * PX + "px";
    img = new ImageData(new Uint8ClampedArray(s.px.buffer), W, H); acc = 0;
    if (reduce) while (s.drama < still) s.step();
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
