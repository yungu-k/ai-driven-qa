// 실험실 도트 아트 목록 — 갤러리·작품 페이지·검사가 이 한 곳을 읽는다(2026-11-27 Dean: 게임 → 도트 아트, docs/lab-pixel-brief.md).
// 작품을 더하면: 여기 한 줄 + src/lab/pixel/<slug>.ts 또는 .js(mount 계약, design 시안을 글자 그대로 옮기면 .js) + src/pages/lab/<slug>.astro + public/lab/pixel/<slug>.webp(썸네일).
// 셋이 어긋나면 tests/lab/lab-hub.test.ts 가 빨강이다.

export type Art = {
  /** 주소 /lab/<slug>/ · 모듈 src/lab/pixel/<slug>.ts · 썸네일 /lab/pixel/<slug>.webp */
  slug: string;
  /** 우리끼리 부르는 이름 — 화면에는 안 나온다. 화면 제목은 titleOf 가 번호로 만든다(Dean 12-30 「kong's art 1,2,3」) */
  name: string;
  /** 무엇이 보이나 한 줄 — 썸네일 alt·페이지 설명(명판엔 안 쓴다, 명판은 제목·기법·연도) */
  caption: string;
  /** 만든 해 */
  year: number;
  /** 작품 페이지 첫 페인트 바탕색(캔버스가 뜨기 전). 없으면 밤하늘(--lab-night) — 불꽃놀이는 하늘이 같아야 페이드인이 안 보인다 */
  paint?: string;
  /**
   * 숨김 — 전시실에 안 걸고 주소도 없앤다(404). 그림·모듈·썸네일은 저장소에 남겨 되살릴 수 있게.
   * 숨긴 작품의 페이지는 src/pages/lab/_<slug>.astro(밑줄로 시작하면 Astro 가 길을 안 만든다).
   * 되살리기: 이 칸을 지우고 파일 이름에서 밑줄을 뗀다. 제목 번호는 걸린 작품끼리 다시 센다.
   */
  hidden?: boolean;
};

export const ARTS: Art[] = [
  {
    slug: "fireworks",
    name: "불꽃놀이",
    caption: "도시의 밤하늘에 열한 가지 불꽃이 끝없이 오른다",
    year: 2026,
  },
  {
    slug: "snowglobe",
    name: "스노우볼",
    caption: "눈이 펑펑 내리는 유리구슬 속 작은 집",
    year: 2026,
    paint: "#0c0910", // 방 벽 꼭대기 색 = snowglobe.js 의 export paint(검사가 맞댄다)
  },
  {
    // Dean 11-27: 집 푸들 코코 사진 1 구도(메밀꽃 들판·그루터기). 사진은 참고만 — 저장소엔 그림만 있다
    slug: "coco",
    name: "코코",
    caption: "메밀꽃 들판, 그루터기 위에 앉은 살구색 푸들",
    year: 2026,
    paint: "#8f9aab",
    hidden: true, // Dean 12-30: 「숨김처리해줘… 너무 망한 작품」
  },
  {
    // Dean 12-30: 「고려시대 배경에서 적군들을 베어 넘기는 모습」. 근거는 『고려사』 권96 윤관 열전(cheokjungyeong.js 머리)
    slug: "cheokjungyeong",
    name: "척준경",
    caption: "1108년 정월 해 질 녘, 눈 덮인 골짜기에서 겹겹의 포위를 홀로 베어 뚫는 고려 무장 척준경",
    year: 2026,
    paint: "#b98d9f", // 눈보라 빛 = cheokjungyeong.js 의 export paint(검사가 맞댄다)
  },
  {
    // Dean 12-30: 「화산파의 검수들이 매화검법으로 마교와 싸우는」. 무엇이 전하는 설정이고 무엇이 새로 지은 것인지는 hwasan.js 머리
    slug: "hwasan",
    name: "화산",
    caption: "보름달 뜬 화산 꼭대기, 화산파 검수 셋이 매화검법으로 마교의 무리를 벤다",
    year: 2026,
    paint: "#f3b6c6", // 꽃잎 장막 빛 = hwasan.js 의 export paint(검사가 맞댄다)
  },
];

/** 전시실에 걸린 작품(숨김 뺀 것) — 전시실·제목 번호는 이것만 본다 */
export const SHOWN: Art[] = ARTS.filter(a => !a.hidden);

/** 미술관 이름(Dean 11-27: 「실험실」 빼고 「Kong의 도트 아트 미술관」, 미술관은 영어로) — 탭 제목·전시 제목이 이 하나를 쓴다 */
export const MUSEUM = "Kong's Pixel Art Museum";

export const thumbOf = (slug: string) => `/lab/pixel/${slug}.webp`;
/** 화면 제목 Kong's Art 1, 2 … (걸린 작품 목록 순서 — 숨긴 작품은 번호를 안 차지한다). 번호가 제목에 있어 명판의 01·02 줄은 뺐다 */
export const titleOf = (slug: string) => `Kong's Art ${SHOWN.findIndex(a => a.slug === slug) + 1}`;
/** 명판 둘째 줄(기법 · 연도) — design 규격 2절 */
export const metaOf = (a: Art) => `도트 애니메이션 · ${a.year}`;
export const artOf = (slug: string): Art => {
  const a = ARTS.find(x => x.slug === slug);
  if (!a) throw new Error(`arts.ts 에 없는 작품: ${slug}`);
  return a;
};
