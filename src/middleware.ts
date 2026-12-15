import { defineMiddleware } from "astro:middleware";
import { MAINTENANCE } from "@/data/maintenance";

// 글 영역 리뉴얼 안내 — 설정은 src/data/maintenance.ts.
// 글·목록 페이지를 만들 때 /maintenance 안내 페이지 내용으로 바꿔 낸다(주소는 그대로).
export const onRequest = defineMiddleware((context, next) => {
  if (!MAINTENANCE.on) return next();
  const path = context.url.pathname;
  const isFile = /\.[a-z0-9]+$/i.test(path); // index.png, rss.xml 같은 파일은 그대로
  const hit = MAINTENANCE.prefixes.some(
    p => path === p || path.startsWith(`${p}/`)
  );
  if (hit && !isFile) return next("/maintenance");
  return next();
});
