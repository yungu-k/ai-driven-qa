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
    // 리뉴얼(12-11~12-17)로 합친 글 — 옛 주소를 합친 글(의 절)로 보낸다
    "/posts/design-change-detection":
      "/posts/tc-design-automation/#%EA%B8%B0%ED%9A%8D%EC%84%9C%EA%B0%80-%EC%97%85%EB%8D%B0%EC%9D%B4%ED%8A%B8%EB%90%98%EB%A9%B4",
    "/posts/regression-and-status-sync":
      "/posts/bug-report-automation/#%EB%B2%84%EA%B7%B8%EA%B0%80-close%EB%90%98%EB%A9%B4",
    "/posts/kiosk-screen-automation-renewal":
      "/posts/kiosk-automation-infra/",
    "/posts/ai-teammate-web-e2e":
      "/posts/kiosk-automation-infra/#%EC%83%88%EB%A1%9C-%EC%93%B4-%ED%85%8C%EC%8A%A4%ED%8A%B8%EB%A5%BC-%EC%9D%BC%EB%B6%80%EB%9F%AC-%EC%8B%A4%ED%8C%A8%EC%8B%9C%EC%BC%9C-%EB%B4%A4%EC%96%B4%EC%9A%94",
    "/posts/kiosk-mutation-testing":
      "/posts/kiosk-automation-infra/#%EB%B2%84%ED%8A%BC-%ED%95%98%EB%82%98%EB%A5%BC-%EC%9D%BC%EB%B6%80%EB%9F%AC-%EB%A7%9D%EA%B0%80%EB%9C%A8%EB%A0%B8%EC%96%B4%EC%9A%94",
    "/posts/ai-qa-engineer-teammate":
      "/posts/ai-planner-teammate/#%EC%97%AD%ED%95%A0-%EB%AC%B8%EC%84%9C%EC%9D%98-%EB%84%A4-%EC%B8%B5",
    "/posts/ai-developer-teammate":
      "/posts/ai-planner-teammate/#%EA%B5%90%EC%B0%A8-%EA%B2%80%EC%A6%9D",
    "/posts/ai-technical-writer-teammate":
      "/posts/ai-planner-teammate/",
    "/posts/ai-designer-teammate":
      "/posts/ai-planner-teammate/#%EC%97%AD%ED%95%A0%EC%9D%98-%EA%B2%BD%EA%B3%84",
    "/posts/ai-teammate-cross-session-messaging":
      "/posts/ai-planner-teammate/#%EC%84%B8%EC%85%98-%EA%B0%84-%EB%8C%80%ED%99%94",
    "/posts/ai-team-comms-digest":
      "/posts/ai-planner-teammate/#%EB%8C%80%ED%99%94-%EB%8B%A4%EC%9D%B4%EC%A0%9C%EC%8A%A4%ED%8A%B8",
    "/posts/confirmation-bias-subagent-recipe":
      "/posts/ai-confirmation-bias-subagents/#%EB%B0%98%EC%A6%9D-%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8%EC%97%90%EA%B2%8C-%EB%A7%A1%EA%B8%B0%EB%8A%94-%EC%88%9C%EC%84%9C",
    "/posts/repo-record-system":
      "/posts/harness-engineering-we-were-already/#%EC%A7%80%EC%8B%9D%EC%9D%80-%EC%A0%80%EC%9E%A5%EC%86%8C%EC%97%90-%EB%AA%A8%EC%9C%BC%EA%B3%A0-%EC%95%88%EB%82%B4-%EB%AC%B8%EC%84%9C%EB%8A%94-%EC%A7%80%EB%8F%84%EB%A1%9C-%EC%8D%A8%EC%9A%94",
    "/posts/release-train-jira":
      "/posts/release-train-scrum/#jira%EC%97%90%EC%84%9C-%EB%B0%94%EB%A1%9C%EC%9E%A1%EC%9D%80-%EA%B2%83%EB%93%A4",
    "/posts/diff-driven-tc":
      "/posts/tc-design-automation/#%EC%BD%94%EB%93%9C%EA%B0%80-%EB%B0%94%EB%80%8C%EB%A9%B4-release-tc%EB%8A%94-git-diff%EB%A1%9C-%EB%BD%91%EC%95%84%EC%9A%94",
    // 내림(draft: true). 다시 올릴 수 있는 글이라 302(임시)로 보낸다. 다시 올릴 때는
    // 이 줄과 public/posts/<slug>/index.html 을 같이 지운다(남기면 글 주소가 이동 페이지와 겹친다).
    "/posts/repetition-to-ai-judgment-to-human": { status: 302, destination: "/posts/qa-hub/" },
    "/posts/live-issue-triage": { status: 302, destination: "/" },
    "/posts/api-runner-web-ui": { status: 302, destination: "/" },
    "/posts/api-runner-renewal": { status: 302, destination: "/" },
    "/posts/getting-started-qa-automation-with-ai": { status: 302, destination: "/" },
    "/posts/global-incident-management": { status: 302, destination: "/" },
    "/series/ai-teammate": "/posts/ai-planner-teammate/",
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
