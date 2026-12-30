// 녹음 조각 자리표 — public/lab/sound/cheokjungyeong.mp3 안의 [시작 초, 길이 초]. tmp/lab-pixel/cheok/sound/make.mjs 가 쓴다(손으로 고치지 않는다).
// 모두 CC0(출처 표시 의무 없음, 2026-12-30 각 페이지에서 확인). 고마운 분들:
//  clash* mace* haft*  실제 중세 무기 녹음 「Medieval sound effects - Weapon impacts」 Ben Jaszczak & Brian Nelson — https://opengameart.org/node/146863
//  ring* whoosh*       「20 Sword Sound Effects (Attacks and Clashes)」 StarNinjas — https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes
//  swish*              「Swishes Sound Pack」 artisticdude — https://opengameart.org/content/swishes-sound-pack
//  mail* drop* wood draw 「RPG Sound Pack」 artisticdude — https://opengameart.org/content/rpg-sound-pack
//  horn                「War Horns」 Eldritch Grim — https://opengameart.org/node/153572
//  crowd               「Crowd Commotion, Battle, Riot」 ShangusBurger — https://freesound.org/s/764265/
export const MARK = 0.1;
export const MAP = {
  clashA: [0.4, 0.5],
  clashB: [0.96, 0.4],
  clashC: [1.42, 0.5],
  ringA: [1.98, 0.7],
  ringB: [2.74, 0.9],
  ringC: [3.7, 0.6],
  maceA: [4.36, 0.42],
  maceB: [4.84, 0.5],
  haftA: [5.4, 0.35],
  haftB: [5.81, 0.36],
  whooshA: [6.23, 0.5],
  whooshB: [6.79, 0.42],
  whooshC: [7.27, 0.55],
  whooshD: [7.88, 0.5],
  swishA: [8.44, 0.145],
  swishB: [8.65, 0.187],
  swishC: [8.9, 0.196],
  mailA: [9.16, 0.45],
  mailB: [9.67, 0.55],
  dropA: [10.28, 0.5],
  dropB: [10.84, 0.75],
  wood: [11.65, 0.3],
  draw: [12.02, 0.6],
  horn: [12.68, 1.9],
  crowd: [14.64, 2.7],
} as const;
export type Clip = keyof typeof MAP;
