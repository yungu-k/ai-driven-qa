import {
  defineConfig,
  envField,
  fontProviders,
  svgoOptimizer,
} from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import vercel from "@astrojs/vercel";
import { unified } from "@astrojs/markdown-remark";
import remarkToc from "remark-toc";
import remarkCollapse from "remark-collapse";
import rehypeCallouts from "rehype-callouts";
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from "@shikijs/transformers";
import { transformerFileName } from "./src/utils/transformers/fileName";
import config from "./astro-paper.config";

export default defineConfig({
  site: config.site.url,
  // 사이트는 정적이다. prerender = false 인 길만 Vercel 함수가 된다(11-27 실험실 랭킹 API 를 지워 지금은 없다)
  adapter: vercel(),
  // 12-11 4편(design-change-detection)을 1편에, 5편(regression-and-status-sync)을 2편에 합쳤다.
  // 옛 주소로 들어오면 합친 글의 그 절로 보낸다.
  // 여기 규칙(301)은 끝에 / 가 없는 주소만 받는다(Vercel 어댑터가 ^…$ 로 만든다). / 가 붙은 주소는
  // public/posts/<옛 slug>/index.html 이 받는다. 둘 중 하나만 두면 한쪽 주소가 404 다.
  redirects: {
    "/posts/design-change-detection":
      "/posts/tc-design-automation/#%EA%B8%B0%ED%9A%8D%EC%84%9C%EA%B0%80-%EC%97%85%EB%8D%B0%EC%9D%B4%ED%8A%B8%EB%90%98%EB%A9%B4",
    "/posts/regression-and-status-sync":
      "/posts/bug-report-automation/#%EB%B2%84%EA%B7%B8%EA%B0%80-close%EB%90%98%EB%A9%B4",
    // 12-11 내림(draft: true). 다시 올릴 수 있는 글이라 302(임시)로 보낸다. 다시 올릴 때는
    // 이 줄과 public/posts/<slug>/index.html 을 같이 지운다(남기면 글 주소가 이동 페이지와 겹친다).
    "/posts/repetition-to-ai-judgment-to-human": {
      status: 302,
      destination: "/posts/qa-hub/",
    },
    "/posts/live-issue-triage": { status: 302, destination: "/" },
  },
  integrations: [
    mdx(),
    sitemap({
      filter: page =>
        // 실험실은 이스터에그로만 들어온다 — 사이트맵에 실으면 숨긴 의미가 없다(비교용 숨은 주소 /lab-proto/ 도)
        !new URL(page).pathname.startsWith("/lab/") &&
        !new URL(page).pathname.startsWith("/lab-proto/") &&
        (config.features?.showArchives !== false ||
          !page.endsWith("/archives/")),
    }),
  ],
  i18n: {
    locales: ["ko", "en"],
    defaultLocale: "ko",
    routing: {
      prefixDefaultLocale: false,
    },
  },
  markdown: {
    processor: unified({
      remarkPlugins: [
        [remarkToc, { heading: "목차|table of contents" }],
        [remarkCollapse, { test: /목차|table of contents/i, summary: () => "펼치기" }],
      ],
      rehypePlugins: [rehypeCallouts],
    }),
    shikiConfig: {
      themes: { light: "min-light", dark: "night-owl" },
      defaultColor: false,
      wrap: false,
      transformers: [
        transformerFileName({ style: "v2", hideDot: false }),
        transformerNotationHighlight(),
        transformerNotationWordHighlight(),
        transformerNotationDiff({ matchAlgorithm: "v3" }),
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  fonts: [
    {
      name: "Google Sans Code",
      cssVariable: "--font-google-sans-code",
      provider: fontProviders.google(),
      fallbacks: ["monospace"],
      weights: [300, 400, 500, 600, 700],
      styles: ["normal", "italic"],
      formats: ["woff", "ttf"],
    },
  ],
  env: {
    schema: {
      PUBLIC_GOOGLE_SITE_VERIFICATION: envField.string({
        access: "public",
        context: "client",
        optional: true,
      }),
    },
  },
  experimental: {
    svgOptimizer: svgoOptimizer(),
  },
});
