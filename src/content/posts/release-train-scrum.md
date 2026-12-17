---
author: 공윤구
pubDatetime: 2026-07-23T00:30:00.000Z
title: Release 열차 도입기
subtitle: 고객 일정에서 배포를 떼어내는 설계부터 Jira 보드로 옮기기까지
slug: release-train-scrum
featured: false
draft: false
tags:
  - qa-process
description: 비정기 배포로 일정이 고객에 끌려다니던 팀에 2~3주 주기 내부 Release 체계와 품질 게이트를 설계하고, 그 설계를 Jira 보드로 옮기며 에픽·Sprint·버전·QA 상태를 바로잡은 기록이에요. 프로세스의 절반은 쌓인 것을 걷어내는 일이었어요.
---

> 고객 요구와 무관하게 내부적으로 안정된 열차를 굴리고, 고객에게는 검증된 버전을 골라 배포해요. QA가 테스트를 넘어 이 배포 체계를 설계하고 Jira 보드로 옮긴 기록이에요.

## 배경

우리 배포는 비정기였어요. 변경분을 백로그에 모아뒀다가, 고객이 원하는 시점이 오면 일괄로 내보냈어요. 그 구조에서 네 가지가 동시에 터졌어요.

- 검증까지 끝난 변경분이 배포를 못 하고 계속 쌓였어요
- 개발·QA 일정이 고객 요청에 휘둘려서 내부 품질 사이클을 돌릴 수가 없었어요
- 한 번에 다량을 배포하니 Regression 범위가 커지고, 장애가 나면 원인 격리가 어려웠어요
- 오래 묵은 검증분은 배포 시점에 재검증 부담으로 되돌아왔어요

이렇게 묵힌 변경분이 Release 대상 티켓 53건까지 쌓여, 어느 보드에도 제대로 모여 있지 않았어요.

## 방향

필요한 건 새 기능보다 고객 일정과 내부 일정을 떼어 놓는 일이었어요.

- **내부 트랙**: 고객과 무관하게 2~3주마다 항상 '배포 가능한' 검증 완료 버전을 만들어 둬요
- **고객 트랙**: 고객이 원할 때, 이미 검증된 버전 중 하나를 꺼내 배포해요

개발과 QA를 고객 일정의 예측 불가능성에서 떼어낸 거예요. 이때부터 열차 비유가 팀의 공용어가 됐어요. **열차는 정시에 출발하고, 못 탄 짐은 다음 열차에 실으며, 승객(고객)은 원하는 열차를 골라 타요.**

<figure class="not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="비정기 배포와 정주기 열차의 대조 도식. 전에는 배포가 불규칙해 고객 요청이 올 때마다 큰 묶음이 한꺼번에 나갔다. 후에는 2~3주 주기로 검증 완료 버전을 항상 만들어 두고, 고객은 그중 검증된 버전을 골라 배포한다.">
  <figcaption class="text-xs font-semibold text-muted-foreground">전: 고객 요청에 끌린 비정기 → 후: 정주기 열차 + 골라 태우기</figcaption>
  <div class="mt-4 space-y-2 text-xs">
    <div class="flex flex-wrap items-center gap-x-2"><span class="w-8 shrink-0 font-semibold text-muted-foreground">전</span><span class="text-muted-foreground">┈┈┈┈▮(큰 묶음)┈┈┈┈┈┈┈┈▮(큰 묶음)  — 불규칙, 고객 요청 시</span></div>
    <div class="flex flex-wrap items-center gap-x-2"><span class="w-8 shrink-0 font-semibold text-accent">후</span><span class="text-accent">▮─2~3주─▮─2~3주─▮─2~3주─▮  <span class="text-muted-foreground">— 정시 출발, 고객은 검증본 골라 탑승</span></span></div>
  </div>
</figure>

## 설계

**Sprint 길이는 고정해요** (매번 2주냐 3주냐 고르지 않아요). 일정한 리듬이 있어야 속도를 측정할 수 있고, 캘린더가 예측 가능해지고, QA 기간을 산정할 수 있어요.

작업일 배분은 이렇게 잡았어요:

| Sprint | 총 작업일 | 개발 | QA |
| --- | --- | --- | --- |
| 2주 | 10일 | 6일 | 4일 (신규·변경 3 + Regression 1) |
| 3주 | 15일 | 9일 | 6일 (신규·변경 4 + Regression 2) |

<style>
  .rtviz { --c-dev: #4f46e5; --c-new: #0d9488; --c-reg: #d97706; }
  [data-theme="dark"] .rtviz { --c-dev: #6366f1; --c-new: #0d9488; --c-reg: #d97706; }
</style>

<figure class="rtviz not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="Sprint 타임라인. 2주 Sprint는 총 10일 중 개발 6일, QA 4일이며 QA는 신규·변경 3일 뒤 Regression 1일 순서. 3주 Sprint는 총 15일 중 개발 9일, QA 6일이며 신규·변경 4일 뒤 Regression 2일. 개발과 QA의 경계가 Code Freeze 지점이다">
  <figcaption class="text-xs font-semibold text-muted-foreground">Sprint 타임라인: 폭 = 실제 작업일 비율 · Regression은 항상 마지막</figcaption>
  <div class="mt-4 space-y-5 text-xs">
    <div>
      <p class="mb-1 text-muted-foreground">2주 Sprint (10일)</p>
      <div class="relative flex h-[22px] gap-[2px]">
        <div class="flex items-center justify-center rounded-l-[4px] text-white" style="width:60%; background:var(--c-dev)">6일</div>
        <div class="flex items-center justify-center text-white" style="width:30%; background:var(--c-new)">3일</div>
        <div class="flex items-center justify-center rounded-r-[4px] text-white" style="width:10%; background:var(--c-reg)">1일</div>
        <div class="absolute -top-1 bottom-[-4px] border-l border-dashed border-foreground/60" style="left:60%"></div>
      </div>
      <p class="mt-1.5 text-muted-foreground" style="margin-left:60%">↑ Code Freeze = QA 착수일</p>
    </div>
    <div>
      <p class="mb-1 text-muted-foreground">3주 Sprint (15일)</p>
      <div class="relative flex h-[22px] gap-[2px]">
        <div class="flex items-center justify-center rounded-l-[4px] text-white" style="width:60%; background:var(--c-dev)">9일</div>
        <div class="flex items-center justify-center text-white" style="width:26.667%; background:var(--c-new)">4일</div>
        <div class="flex items-center justify-center rounded-r-[4px] text-white" style="width:13.333%; background:var(--c-reg)">2일</div>
        <div class="absolute -top-1 bottom-[-4px] border-l border-dashed border-foreground/60" style="left:60%"></div>
      </div>
    </div>
    <div class="pt-1 text-muted-foreground">막대 왼쪽부터 이 순서 —
      <span class="whitespace-nowrap">① <span class="mx-1 inline-block h-2.5 w-2.5 rounded-sm align-[-1px]" style="background:var(--c-dev)"></span>개발</span>
      <span class="whitespace-nowrap">② <span class="mx-1 inline-block h-2.5 w-2.5 rounded-sm align-[-1px]" style="background:var(--c-new)"></span>QA — 신규·변경</span>
      <span class="whitespace-nowrap">③ <span class="mx-1 inline-block h-2.5 w-2.5 rounded-sm align-[-1px]" style="background:var(--c-reg)"></span>QA — Regression</span>
    </div>
  </div>
</figure>

- **Code Freeze(신규 기능 머지 중단)는 곧 QA 착수일이에요.** 이후엔 버그 수정만 받아요.
- **QA는 신규/변경 테스트를 먼저 하고, Regression Test는 마지막에 해요.** 모든 수정이 들어온 상태에서 마지막 Regression을 돌려야 통합 영향도가 확인되기 때문이에요.
- **범위 잠금(Scope Lock)**: Sprint 시작 후 범위 추가는 금지해요. 고객 긴급 건은 다음 Sprint나 급행(Hotfix) 트랙으로 보내요.

이 설계에서 양보하지 않은 원칙이 두 개 있어요.

1. **품질 게이트를 못 통과한 변경분은 그 Sprint 범위에서 빼고(de-scope), 열차는 정시에 출발해요.** 열차를 세워서 기다리는 순간 비정기 배포로 되돌아가요.
2. **고객 배포의 승인 주체는 QA예요.** QA 승인 없이는 배포할 수 없어요. 게이트가 이름뿐이면 프로세스 전체가 이름뿐이 돼요.

## 버전을 둘로 나눈 이유

바로 부딪힌 문제는 버전이었어요. 모듈(웹, 서비스 등)마다 버전이 제각각이라, "이번 Release는 몇 버전인가"를 하나로 말할 수 없었어요.

그래서 제가 버전을 두 층으로 나눴어요. **열차 번호는 상자 겉에 붙는 이름표**(배포 단위)고, 매니페스트(구성 목록)는 상자 안 물건 목록이에요. 그 열차에 어느 모듈이 어느 버전으로 실렸는지를 적어요.

```
Train 14  =  이름표 (배포 단위)
   └ 매니페스트: { Web 2.3.0, Service 1.7.5, ... }
```

열차 번호는 의미를 담은 버전이 아니라 묶음을 가리키는 포인터예요. 모듈은 자기 버전 체계를 그대로 유지하고, 바뀐 모듈만 버전이 올라가요.

## 고객 배포용 버전은 따로 만들지 않아요

저도 처음엔 "고객에게 11\~14번 열차 변경분을 배포하려면 그걸 묶은 버전을 따로 만들어야 하나"라고 생각했어요. 아니었어요. 소프트웨어는 누적이라, 14번 열차의 빌드 안에는 11\~13번의 변경분이 이미 들어 있어요.

그래서 "11\~14를 배포한다"가 아니라 "**14를 배포하면 앞의 것이 자동으로 포함된다**"가 맞아요. 고객 배포는 새 버전을 만드는 일 대신 "어느 열차를 어느 고객에 적용했는지 기록"하는 일이 돼요. 고객마다 다른 열차가 운영 중일 수 있는데, 그게 이 구조의 정상 상태라 문제 될 게 없어요.

## 지난 버전을 다시 꺼내 쓰려면

최신 열차 하나만 배포하면 되지만, 지난 상태가 필요할 때도 있어요. 개발은 15번 열차까지 갔는데, 전시회에서는 11번 열차 상태만 보여주고 싶은 경우예요. 소프트웨어는 누적이라 **최신 코드로는 과거 상태를 만들 수 없어요.** 그래서 시점을 미리 고정해둬야 하고, 필요한 것은 세 가지예요.

1. **소스 시점 고정**: 모듈별 버전 태그
2. **그때의 버전 묶음 목록**: 매니페스트
3. **검증된 설치본 보관**: 같은 소스로 다시 빌드해도 그건 검증받지 않은 다른 물건이에요

이 세 가지가 갖춰져야 검증된 지난 버전을 실제로 다시 꺼내 쓸 수 있어요.

## 급행 트랙

운영에서 터진 심각 장애는 2~3주 주기를 기다릴 수 없어요. 그래서 급행(Hotfix) 경로를 따로 뒀어요:

1. 운영 중인 버전을 기준으로 분기해요.
2. 최소 변경만 해요.
3. 영향 범위를 한정한 Regression을 돌려요.
4. 긴급 배포한 뒤, **반드시 본류로 되돌려 병합해요.**

마지막 병합을 빼먹으면 급행으로 고친 것이 다음 열차에서 사라져요.

## Jira에서 바로잡은 것들

설계는 문서일 뿐이라, 실제로 굴러가려면 Jira로 옮겨야 했어요. 옮기는 순간 첫 오해가 드러났어요. 버전 항목이 80개 넘게 난립해 있었고, 전환 전에는 "Release 묶음"과 "QA"를 각각 에픽으로 만들어 관리했어요.

| 개념 | 잘못 쓰던 방식 | 바로잡음 |
| --- | --- | --- |
| 반복 주기 | (없음) | Sprint = 2~3주 실행 단위 |
| 기능 묶음 | Release 버킷으로 오용 | 에픽 = 여러 Sprint에 걸치는 기능 테마 |
| Release 버전 | 에픽으로 관리 | 버전 필드(Fix Version) = 배포 단위 |
| QA | Release마다 QA 전용 에픽 | 에픽 폐지 후 각 작업의 흐름 안으로 |

여기서 기준 두 개를 정했어요.

**"에픽은 Sprint를 담는 그릇이 아니다."** 에픽과 Sprint는 N:M 관계예요. 한 에픽이 여러 Sprint에 걸치고, 한 Sprint에 여러 에픽의 조각이 실려요. 1:1로 묶는 순간 에픽은 '이번에 할 일 폴더'가 돼 버려요.

**"QA는 별도 단계가 아니라 각 작업의 완료 조건이다."** QA를 옆 라인에 빼두면, Sprint 안에 미니 워터폴이 생겨요. 그래서 보드의 상태 흐름(개발 완료 → QA → 완료) 안에 넣었어요.

<figure class="not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="보드 상태 흐름 도식. 백로그, 진행 중, 개발 완료, QA, 완료 다섯 상태가 한 줄로 이어진다. QA는 옆 라인이 아니라 흐름 안에 있고, 완료만 강조되어 있으며 개발 완료는 아직 완료가 아니다">
  <figcaption class="text-xs font-semibold text-muted-foreground">보드 상태 흐름: QA는 흐름 안에 있고, '개발 완료'는 완료가 아니에요</figcaption>
  <div class="mt-4 flex flex-wrap items-center gap-y-3 text-xs">
    <span class="rounded-lg border border-border bg-background/60 px-3 py-2 text-muted-foreground">백로그</span>
    <span aria-hidden="true" class="px-1.5 text-muted-foreground">→</span>
    <span class="rounded-lg border border-border bg-background/60 px-3 py-2 text-muted-foreground">진행 중</span>
    <span aria-hidden="true" class="px-1.5 text-muted-foreground">→</span>
    <span class="rounded-lg border border-border bg-background/60 px-3 py-2 text-foreground">개발 완료<span class="mt-0.5 block text-[10px] leading-tight text-muted-foreground">아직 검증 전</span></span>
    <span aria-hidden="true" class="px-1.5 text-muted-foreground">→</span>
    <span class="rounded-lg border border-border bg-background/60 px-3 py-2 text-foreground">QA<span class="mt-0.5 block text-[10px] leading-tight text-muted-foreground">각 작업의 완료 조건</span></span>
    <span aria-hidden="true" class="px-1.5 text-muted-foreground">→</span>
    <span class="rounded-lg border-2 border-accent bg-accent/10 px-3 py-2 font-bold text-accent">완료<span class="mt-0.5 block text-[10px] font-normal leading-tight text-muted-foreground">검증까지 끝남</span></span>
  </div>
</figure>

- **버그는 독립 티켓**으로 만들고 원인 작업에 링크로 연결해요. 버그는 자체 우선순위, 수정이 실릴 버전, 재오픈 관리가 필요한데, 에픽 하위에 묻으면 백로그에서 안 보여요.
- **통합 보드 하나가 기준**이고, 팀별 보드는 자기 이슈만 보는 뷰로 남겨요. 규칙은 딱 하나, **"Sprint는 한 곳에서만 시작한다."** 티켓의 Sprint 정보는 프로젝트 전역 공유라, 두 보드가 각자 Sprint를 돌리면 같은 티켓이 이중 배정되어 꼬여요.
- **보드에 무엇을 올릴지는 라벨로 지정**했어요. 에픽 기준은 에픽이 계속 늘어 필터가 쉽게 깨지고, 다른 필드는 이미 엉뚱한 값이 섞여 있었거나 요금제 문제로 탈락했어요. 라벨의 약점도 그대로 적어 뒀어요. **라벨이 빠지면 티켓이 보드에서 사라져요.** 그래서 자동 부여 규칙과 '누락 색출 필터'를 같이 만들었어요.

실제 작업으로는 제가 통합 보드를 새로 만들고, Release 대상 티켓 **53건에 스코프 라벨을 한꺼번에 붙이고**, Sprint 이름 규칙을 정했어요. 주차 표기는 Sprint 길이(2주 또는 3주)에 따라 폭이 달라져 헷갈려서 폐기하고 순번 방식으로 갔어요. 처음 한 번만 규칙대로 바꾸면 다음 Sprint부터 이름이 자동 증가해요.

## 해 보니 틀렸던 생각들

처음엔 맞다고 여겼다가 해 보고 고친 생각이 네 개 더 있었어요.

1. **개발 완료면 상태가 완료라고 봤어요.** 하지만 개발 완료는 아직 검증 전이에요. 이 상태를 완료로 세면 완료 건수가 부풀려지는데, 실제로 그렇게 집계되고 있었어요.
2. **보류한 일이 완료인지 진행 중인지 헷갈렸어요.** 둘 다 아니에요. Sprint에서 빼서 백로그로 보내요. 완료로 두면 하지 않은 일이 한 것으로 집계돼요.
3. **보드 컬럼만 나누면 되는 줄 알았어요.** 컬럼은 상태를 보여 줄 뿐이라, 컬럼을 두 개로 나누려면 상태도 두 개 만들어야 해요.
4. **일단 다 정리하고 시작하려고 했어요.** 하지만 한 번에 뒤엎지 않았어요. 진행 중인 건은 기존 방식대로 마무리하고, 다음 주기부터 새 방식을 적용했어요.

정리하다 드러난 것들도 있어요. 모듈 버전이 Release 버전 자리에 들어와 있었어요. Release 버전을 고르는 드롭다운 하나에 몇 년치 이력이 뒤섞여 있던 셈이에요. 종결 사유엔 같은 이름이 중복으로 존재했고, 한 보드에 서로 다른 제품 라인이 섞여 있었어요. 프로세스를 세우는 일의 절반은 **쌓인 것을 걷어내는 일**이었어요.

## 그 뒤로

보드와 규칙을 세운 시점에는 라벨 하나가 빠지면 티켓이 보드에서 사라지는 구조였어요. 몇 바퀴를 정시에 돌려 봐야 이 원칙과 보드 규칙이 팀의 습관이 된다고 봤어요. 그 뒤로 Release 열차는 여러 바퀴를 성공적으로 돌았어요.
