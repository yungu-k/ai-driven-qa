// 작품 04 「화산」 — 보름달 밤 화산 꼭대기, 화산파 검수 셋이 매화검법으로 마교를 벤다(Dean 12-30).
// 바탕: 구파일방의 하나인 화산파와 이십사수매화검법은 무협 소설들이 함께 써 온 설정이다. 초식 이름(매화접무·매화점개·낙매분분·매화만개)도 거기서 전하는 것이고,
//       세 검수의 생김새·옷·장로·초식의 모양은 이 작품에서 새로 지었다(특정 소설의 인물이 아니다).
// 그림 파일 없이 hwasan/ 이 칸마다 그린다: palette(달빛 색) · body(도포·머리·두건) · portrait(얼굴 컷) · world(봉우리·매화나무) · fx(꽃잎·꽃송이·검은 물결) · script(안무) · scene · sound.
// 칸 그리개·뼈대·쓰러짐·소리 도구는 cheok/ 것을 같이 쓴다.
import { createScene } from "./hwasan/scene.js";
import { mountScene } from "./scene-mount.js";

export const paint = "#f3b6c6"; // 꽃잎 장막 빛(scene.js 의 paint 와 같다)
const STILL = 11; // 움직임 줄이기일 때 멈춰 둘 순간 — 매화접무 한가운데

export function mount(host, opts = {}) {
  return mountScene(createScene, STILL, host, opts);
}
