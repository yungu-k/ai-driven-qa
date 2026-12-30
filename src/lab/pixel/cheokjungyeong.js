// 작품 03 「척준경」 — 1108년 정월 해 질 녘, 가한촌 병목(甁項)의 좁은 길. 에워싸인 윤관을 구하러 홀로 뛰어든 척준경(Dean 12-30).
// 바탕: 『고려사』 권96 윤관 열전 「크게 소리를 지르며 적진으로 돌진하여 10여 명을 때려 죽였다(乃大呼突陣 擊殺十餘人)」 · 「날이 저물자 영주성으로 들어왔다」 · 「윤관이 울면서 손을 잡고」.
// 그림 파일 없이 cheok/ 이 칸마다 그린다: raster(살 붙이기·석양빛) · rig(뼈대) · body(갑옷·천) · world(골짜기) · script(안무) · scene(물리·효과) · sound(소리, 장면 신호를 받아 낸다).
import { createScene } from "./cheok/scene.js";
import { mountScene } from "./scene-mount.js";

export const paint = "#b98d9f"; // 눈보라 빛(scene.js 의 paint 와 같다)
const STILL = 11.02; // 움직임 줄이기일 때 멈춰 둘 순간 — 뛰어내리며 베는 장면

export function mount(host, opts = {}) {
  return mountScene(createScene, STILL, host, opts);
}
