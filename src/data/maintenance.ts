// 글 영역 리뉴얼 안내 (2026-12-15 Dean 결정).
// on 이 true 인 동안 글 목록·글 본문·태그·아카이브·검색·시리즈 페이지는
// src/middleware.ts 가 /maintenance 안내로 바꿔 보여 주고, 홈은 글 카드 대신 안내를 띄운다.
// 소개(/about)와 lab 은 그대로 둔다. 리뉴얼이 끝나면 on 을 false 로 바꾸면 원래대로 돌아간다.
export const MAINTENANCE = {
  on: false,
  period: "12/15 ~ 12/18",
  // 안내로 바꿀 경로의 앞부분. 이미지(.png)·피드(.xml) 같은 파일은 middleware 에서 뺀다.
  prefixes: ["/posts", "/tags", "/archives", "/search", "/series"],
} as const;
