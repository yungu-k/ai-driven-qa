// src/lab/pixel/cheokjungyeong.js 의 타입 — 계약은 docs/lab-pixel-brief.md 「작품 모듈 계약」
import type { CheokEvent } from "./cheok/sound";
/** 작품 페이지 첫 페인트 색 — src/lab/pixel/arts.ts 의 paint 와 같아야 한다(tests/lab/lab-hub.test.ts) */
export const paint: string;
export function mount(
  host: HTMLElement,
  opts?: { mode?: "loop" | "intro"; reduce?: boolean; onIntroEnd?: () => void; onEvent?: (e: CheokEvent) => void }
): {
  stop(): void;
  setQuiet(on: boolean): void;
  /** 검사용(계약 밖) */
  _probe(): Record<string, unknown>;
};
