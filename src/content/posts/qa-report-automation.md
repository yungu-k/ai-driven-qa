---
author: 공윤구
pubDatetime: 2026-04-10T09:18:00.000Z
title: Raw Data에서 PDF까지, 사람은 확인만 한다
slug: qa-report-automation
featured: false
draft: false
tags:
  - qa-process
description: QA Reporting을 데이터 수집→집계→시트→PDF→메일 파이프라인으로 규격화하고, 사람은 판정(Verdict)과 승인만 하게 만든 이야기. 실제 Release에서 TC 38건 집계부터 PDF까지, 사람은 확인만 했다.
---

> QA Reporting을 AI로 바꾼다는 건 '메일을 대신 써주는 것'이 아니다. 데이터 수집 → 집계 → 문서 생성 → 배포까지의 파이프라인을 규격으로 박고, 사람은 **판정과 승인**만 하게 만드는 것이다.

## QA 결과를 메일 본문에 쓰던 시절

예전엔 QA가 끝나면 결과를 메일 본문에 서술해서 보냈다. "TC 몇 건 중 몇 건 Pass, 결함은 몇 건…"을 매번 손으로 타이핑했다. 이력이 안 남는 건 아니다. 메일함엔 남는다. 진짜 함정은 다른 데 있었다.

- **메일 한 통 쓰는 데 반나절**이 걸렸다. (내용이 많이 없다면 1시간)
- Report가 문서 형태로 저장되지 않고 메일 본문으로만 남는다.
- 손으로 작성하다 보니 Release마다 Report 형태가 조금씩 달랐다.

내용은 이미 데이터에 다 있었다. TC 시트에는 Pass/Fail이, Jira에는 결함이 있었다. 그런데 사람이 그걸 세어서 문장으로 옮기고 있었다. 세고, 계산하고, 서식 입히는 건 전부 규칙이다. 규칙이 있다면 이 또한 자동화 파이프라인으로 만들 수 있다.

## 배경 - AX(AI Transformation)로서의 QA Reporting

이건 개인적인 업무 효율화가 아니라 사내 AX 과제의 일부였다. 방향을 유관 부서에 공식적으로 선언했다. (유관 부서 입장에서는 갑자기 달라진 방식이 당황스러울 수 있으므로..) QA 산출물을 표준화된 PDF Report로 발행하고, 공식 보관처를 Google Drive로 일원화한다는 내용이다. Report 작성은 AI가 대체하고, QA 엔지니어는 검수·최종 승인(Sign-off)을 담당한다. "AI가 쓰되 품질 보증 책임은 사람의 서명에 남긴다"가 설계의 뼈대였고, 한 정기 Release에 처음 적용했다.

## 접근

핵심 발상은 이거다. **파이프라인의 각 단계에 문서화된 규격을 붙이고, 그 규격을 AI의 작업 지시서로 쓴다.** AI에게 "Report 잘 써줘"가 아니라 "이 규격대로 이 데이터를 조립하라"고 시킨다. 그러면 어떤 세션이 돌려도 같은 Report가 나온다.

산출물 체인은 이렇게 생겼다. 파란 두 칸이 사람이 개입하는 유일한 지점이고, 나머지는 규격을 따라 자동으로 진행된다:

<figure class="not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="QA Report 파이프라인. 티켓 분석, QA Plan, TC 설계까지 자동으로 진행된 뒤 사람이 실장비에서 실행해 결과를 기입한다. 이어 QA Result 집계, PDF 생성, Drive 업로드, 알림 메일이 자동으로 진행되고, 마지막에 사람이 Verdict를 판정하고 서명한다. 사람 개입은 결과 기입과 판정·서명 두 지점뿐이다.">
  <figcaption class="text-xs font-semibold text-muted-foreground">산출물 체인: 파란 칸(사람) 2곳 외에는 규격을 따라 자동 진행</figcaption>
  <div class="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-xs">
    <span class="rounded-md border border-border bg-background/60 px-2 py-1 text-muted-foreground">티켓 분석</span>
    <span aria-hidden="true" class="text-muted-foreground">→</span>
    <span class="rounded-md border border-border bg-background/60 px-2 py-1 text-muted-foreground">QA Plan</span>
    <span aria-hidden="true" class="text-muted-foreground">→</span>
    <span class="rounded-md border border-border bg-background/60 px-2 py-1 text-muted-foreground">TC 설계</span>
    <span aria-hidden="true" class="text-accent">→</span>
    <span class="rounded-md border-2 border-accent bg-accent/10 px-2 py-1 font-semibold text-accent">🧑 실장비 실행·결과 기입</span>
    <span aria-hidden="true" class="text-accent">→</span>
    <span class="rounded-md border border-border bg-background/60 px-2 py-1 text-muted-foreground">QA Result 집계</span>
    <span aria-hidden="true" class="text-muted-foreground">→</span>
    <span class="rounded-md border border-border bg-background/60 px-2 py-1 text-muted-foreground">PDF</span>
    <span aria-hidden="true" class="text-muted-foreground">→</span>
    <span class="rounded-md border border-border bg-background/60 px-2 py-1 text-muted-foreground">Drive</span>
    <span aria-hidden="true" class="text-muted-foreground">→</span>
    <span class="rounded-md border border-border bg-background/60 px-2 py-1 text-muted-foreground">알림 메일</span>
    <span aria-hidden="true" class="text-accent">→</span>
    <span class="rounded-md border-2 border-accent bg-accent/10 px-2 py-1 font-semibold text-accent">🧑 판정·서명</span>
  </div>
</figure>

## 구현

**① QA Result 시트.** 색상·폰트·머지·행 높이까지 픽셀 단위로 규격화해, 어떤 세션이 만들어도 같은 Report가 나온다. 결함 집계는 JQL로 자동화했다. 대상 버전(affectedVersion)과 리포터 기준으로 긁어오되, 페이지네이션 확인은 필수로 둔다(한 번 50건에서 잘려 결함 수가 어긋난 사고가 났다).

- Test Summary: Total / Pass / Fail / N/A / N/T + Success Rate = `PASS / (PASS + FAIL)` (N/A·N/T는 분모 제외)
- Defect Summary, QA Opinion(Raw Data 기반, 유추 절대 금지, 반드시 검토), Verification Details

**② PDF.** 처음엔 QA Result 시트를 그대로 export했는데 결과물이 썩 마음에 들지 않아서 폐기하고, HTML 템플릿 + headless 브라우저 인쇄를 표준으로 잡았다. 네이밍도 규칙으로 고정했다(`{차수}_QA_Report_{날짜}.pdf`).

## 리뷰

가장 잘 작동한 구조는 **사람의 피드백을 그때그때 규격에 추가**하는 것이었다. 리뷰 과정에서 한 번 지적된 표기 규칙이 규격의 한 줄이 되어, 다음부터는 자동으로 지켜진다.

- "테스트 환경이 여러 개라면 이를 명확하게 구분해 표기하라" → 규격에 반영
- 커뮤니케이션 용어 통일, `PASS` 대문자 통일, 수정되지 않은 Known Issue는 운영 리스크로 프레이밍

서식 쪽 시행착오도 같은 방식으로 규칙을 만들었다. 첫 생성 때 머지 충돌·헤더 덮어쓰기·수식 오류가 한꺼번에 터졌고(서식 필수 규칙을 추가), 행 참조가 한 줄씩 밀리는 off-by-one이 반복됐고(참조 범위 규칙을 추가), 섹션 사이 빈 행은 매번 직접 삭제해야 했다(빈 행 제거). 실패 하나가 규격 한 줄로 남으면 같은 실패는 두 번 다시 겪지 않는다.

## 결과

실제 Release에서 이렇게 나왔다.

- **통합 Report:** TC 38건 중 Pass 37 / N/A 1, Success Rate 100%. Verdict PASS, 결함 1건(기존 잠복). AI가 TC 시트 + Jira를 집계해 시트·PDF를 만들고, 사람은 Verdict 판정과 발행 승인만.
- **현장(UAT) Sign-off:** 현장 결과 27건 전건 PASS + RFID 리딩 성능(실칩 **2,040개 인식 100%**)을 별도 시트로 통합.
- 반나절짜리 메일 서술이 규격을 따라 계산돼 나오는 PDF Report + 5분짜리 알림 메일로 바뀌었다. 이력은 Drive에 표준 파일명으로 쌓인다.

| | 예전 (메일 서술) | 지금 (규격 파이프라인) |
| --- | --- | --- |
| 메일 작성 시간 | 한 통에 반나절 | 5분짜리 알림 메일 |
| 보관처 | 메일함 여기저기 | Drive 표준 파일명 일원화 |
| 형태 | Release마다 조금씩 다름 | 규격 고정, 세션 무관 동일 |

## 교훈 - AI가 시간을 줄여주는 대신, 사람은 결과물을 책임진다

> Report 자동화의 어려움은 '데이터 수집'이 아니라 '서식 일관성'과 '판정의 소재'다. 데이터는 규격으로 조립하되, **판정(Verdict)과 의사결정은 절대 AI에 위임하지 않는다.**

- **규격 = AI의 작업 지시서.** 파이프라인 각 단계를 문서로 명시하면, 누가 돌려도 같은 산출물이 나온다.
- **사람 피드백 1회를 규격 1줄로 작성**하면, 리뷰가 쌓일수록 자동화가 똑똑해진다.
- AI는 Raw Data 기반으로만 작성(시트·Jira 실존 값, 유추 금지)하고, 최종 결과는 사람의 판단이 들어간다. AI-Native를 지향해도 최종적인 의사 결정까지 맡길 수는 없다.

이 글에서 쓴 Report 규격과 PDF Report HTML 템플릿은 [qa-spec-kit의 QA_REPORT.md](https://github.com/yungu-k/qa-spec-kit/blob/main/QA_REPORT.md)에 공개해 두었다. 템플릿(§11.4)은 실제로 발행한 Sign-off Report에서 데이터와 고객사 정보만 걷어 낸 뼈대이고, Hotfix·현장 Report도 같은 뼈대를 쓴다.

---

→ 전체 여정에서 이 글의 위치: [QA 자동화 여정기](/posts/repetition-to-ai-judgment-to-human/) (Phase 3)
