---
author: 공윤구
pubDatetime: 2026-04-10T09:16:00.000Z
title: Test Case 설계 자동화
subtitle: 기획서에서 만들고, 기획서가 바뀌면 업데이트한다
slug: tc-design-automation
featured: false
draft: false
tags:
  - test-design
description: TC 설계 표준을 규격 문서로 정의하고, AI가 Figma 기획서를 분석해 Google Sheets에 TC를 서식까지 자동 생성하는 Workflow. 기획서가 업데이트되면 바뀐 화면만 골라 TC와 대조한다. 3개 이상 프로젝트에서 600개 이상의 TC를 이 방식으로 작성했다.
---

> Figma 기획서를 분석해 지정한 Google Sheets에 Test Case를 자동으로 생성하는 핵심 Workflow. 규격 문서(정책을 정의한 md file) 하나만 있으면 어떤 프로젝트에서든 같은 품질의 Test Case를 뽑아낼 수 있다. 기획서가 업데이트되면 바뀐 화면만 골라 TC와 대조한다.

## 기획서를 리뷰했는데, TC화하는 게 일이다

새 화면 기획서가 나오면 QA는 그걸 테스트 케이스로 변환한다. 화면 하나에 약 10행(체감상) 이상 정상 경로, 예외, 경계, 상태 전이를 뽑아서 작성한다. 이 글은 지금까지의 반복 작업을 규격 문서(md file) 하나로 재정의한 과정을 다룬다. 기획서가 업데이트됐을 때 바뀐 화면을 찾아 TC와 대조하는 방법도 다룬다. 무엇을 자동화했고 어디까지가 사람의 역할인지도 함께 적는다.

기획서에서 보여주는 기본적인 E2E 시나리오를 TC로 작성하는 일은 그렇게 창의적인 일이 아니라고 생각한다. (물론 예외 케이스를 설계하는 능력은 여전히 창의적인 활동이 맞다고 생각하고 있다.) 기획서의 구조는 이미 Figma 안에 데이터로 다 있다. Test Case Template의 서식 규칙도 달라지지 않는다. 사람이 반복해서 작업하고 있을 뿐이었다.

## 표준이 될 규격 만들기

가장 먼저 표준이 될 규격(md)을 만들었다. 여기서 핵심은 "AI에게 TC를 잘 짜달라고 부탁하지 않는다"였다. 대신 업계에서 보편적으로 사용하는 **TC 설계 표준을 규격 문서로 정의**하고, AI는 그 규격을 기획서에 적용해 시트에 TC를 직접 쓰는 실행기로 뒀다. 규격 문서에는 컬럼 구성, Priority 정책, 서식 순서까지 정했다. 품질의 원천은 잘 작성한 프롬프트가 아니라 변하지 않는 상세한 규격이다. 규격이 정밀하면 산출물이 정밀하고, 규격이 모호하면 AI도 모호하게 쓴다.

Figma 분석은 2단계로 잡았다. 메타데이터(노드 트리)만 읽으면 UI 텍스트가 `title`, `description` 같은 제네릭 이름으로 나와 실용성 있는 TC를 못 쓴다. 반대로 스크린샷만 보면 hidden 노드 필터링이나 디테일한 구조 파악이 어렵다. 그래서 메타데이터로 구조·순서를 확보하고, 스크린샷으로 실용성을 더한다.

<figure class="not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="2단계 Figma 분석 도식. 1단계는 메타데이터(노드 트리)로 화면 구조와 순서, hidden 노드 필터링을 확보한다. 2단계는 텍스트가 제네릭 이름으로 나오는 핵심 화면만 골라 스크린샷으로 실제 문구를 보완한다. 두 단계를 합쳐 구조·순서와 구체적 문구를 동시에 얻는다.">
  <figcaption class="text-xs font-semibold text-muted-foreground">2단계 분석: 구조는 메타데이터로, 문구는 스크린샷으로</figcaption>
  <div class="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
    <span class="rounded-lg border border-accent/60 bg-accent/5 px-3 py-2 text-foreground">① 메타데이터<span class="block text-[10px] text-muted-foreground">구조·순서 · hidden 필터</span></span>
    <span aria-hidden="true" class="text-muted-foreground">+</span>
    <span class="rounded-lg border border-accent/60 bg-accent/5 px-3 py-2 text-foreground">② 스크린샷<span class="block text-[10px] text-muted-foreground">제네릭 화면만 문구 보완</span></span>
    <span aria-hidden="true" class="text-muted-foreground">→</span>
    <span class="rounded-lg border border-border bg-background/60 px-3 py-2 text-muted-foreground">구조·순서 + 구체 문구</span>
  </div>
</figure>

## 구현 순서

**①** 위에 설명한 2단계 Figma 분석(메타데이터로 화면 구조를 잡고 hidden 노드와 메모·설명 같은 비-UI 프레임을 필터링)에 규칙 하나를 더 넣었다. 화면 옆의 `Description` 주석 프레임에 적힌 **비즈니스 분기를 개별 TC로 분할할 것을 의무화**했다. 분기는 예외 조건, 진입 케이스, 상태 전이별 메시지를 말한다. 이 규칙이 없을 땐 "비-UI 프레임 필터링"에 분기 로직까지 같이 제외돼 필수 TC가 누락됐다.

**② Full TC + Smoke TC 2시트 자동 생성.** 전수 검증용 Full과 빠른 확인용 Smoke를 한 번에 만든다.

**③ 서식은 9단계 체크리스트로 고정.** 서식이 매번 빠지거나 순서가 꼬여 깨지는 걸 막으려고, 적용 순서를 규격에 명시했다. 요지만 옮기면:

```
데이터 입력 → 폰트(IBM Plex Sans) → 병합 →
컬럼 너비(px 실값) → 드롭다운(Data Validation) →
Priority 조건부 서식 → 틀 고정(Freeze) → … →
Border는 반드시 맨 마지막, 그리고 채워진 영역에만
```

- **드롭다운 값**은 대소문자까지 고정한다(`Pass`/`Fail`/`N/A`/`N/T`만 쓰고 `PASS`는 불가). 
- **Border는 맨 마지막**에, 그것도 데이터가 채워진 영역에만 그린다. 전체 범위에 일괄로 그으면 빈 요약 영역·구분선까지 테두리가 생겨 산출물이 지저분해진다.

## 시행착오

**1. 서식이 매번 빠지거나 덮어써졌다.** 데이터만 넣고 서식을 빠뜨리거나, 적용 순서가 틀려 뒤 단계가 테두리를 덮어썼다. → 9단계 체크리스트로 순서를 고정. 특히 Border는 마지막 단계로 고정해 해결.

**2. 내가 생각하는 좋은 Test Case는 초등학생을 앉혀놔도 수행할 수 있는 TC다.** 하지만 초기에 작성해주는 TC를 보면 너무 어렵다. 스펙을 잘 알고 있는 나도 헷갈릴 정도다.

AI가 작성한 TC도 이 하나의 원칙은 절대 피해 가서는 안 된다고 생각했다. 그래서 작성된 TC를 반증하는 서브 에이전트를 두고 초안을 검토하게 했다.

- ⓐ Test Step은 스펙을 모르는 사람이 봐도 따라가기 쉽게 작성한다.
- ⓑ 반증 에이전트는 TC를 고치지 않고, 행마다 그대로 따라 할 수 있는지만 판정한다. 두 가지로 읽히거나 따라 할 수 없다고 나온 TC는 작성한 AI가 고치고, 새 반증 에이전트가 처음부터 다시 검토한다.
- ⓒ 그래도 남는 TC는 TC 표 맨 위에 따로 적어 두고, 사람이 하는 최종 리뷰에서 판단한다. 지금 환경에서 아예 수행할 수 없는 TC는 지우지 않고 `N/T`(Not Testable)로 두고 사유를 적는다.

"설계자가 아는 걸 수행자도 안다"고 가정하지 않는다는 점에서, 다른 글에서 반복해 다루는 [지식의 저주](/posts/ai-confirmation-bias-subagents)와 같은 교훈이다.

## 기획서가 업데이트되면

TC를 다 만들어도 기획서는 한 번으로 끝나지 않는다. 기획서가 업데이트되면 QA는 "어디가 바뀌었지?"부터 확인해야 한다. 그런데 Figma는 '바뀐 화면 기획'을 주지 않는다. 기획 화면이 30장이 있다면 하나씩 확인하며 "아, 여기 버튼 하나 늘었네"를 눈으로 찾는다. 놓치면 그 화면의 TC 갱신도 누락된다.

바뀐 화면만 골라주고, 그 화면에 대응하는 TC가 있는지까지 대조해주면 되는 일이었다. 변경점을 확인하는 부분을 자동화하고, 이 변경점과 TC를 대조하게 했다.

### 무엇을 만들었나

Figma REST API로 페이지별 노드 트리를 JSON 스냅샷으로 저장하고, 이전 스냅샷과 diff한다. 그렇게 추가/삭제/변경된 화면을 자동 식별한다. 비교 기준은 프레임의 **이름·숨김 여부·하위 요소 개수** 세 가지다.

- 스냅샷 저장/로드/비교 유틸리티 (약 230줄)
- 변경 감지 + TC 커버리지 갭 분석 슬래시 커맨드. AI가 바뀐 화면 이름을 TC 시트의 소분류(TC마다 확인할 시나리오를 한 줄로 적는 칸)와 맞춰 보고, 추가된 화면 중 TC가 없는 것, 변경된 화면 중 TC를 업데이트할 것, 삭제된 화면 중 TC를 지울 것을 Report한다.
- 대상 페이지는 프로젝트별로 설정 가능

<figure class="not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="스냅샷 diff 흐름 도식. 이전 스냅샷과 현재 스냅샷을 프레임의 이름, 숨김 여부, 하위 요소 개수 세 기준으로 비교해, 추가·삭제·변경된 화면만 추려낸다. 그다음 변경 화면에 대응하는 TC가 있는지 대조해 Report한다.">
  <figcaption class="text-xs font-semibold text-muted-foreground">스냅샷 diff: 시각(timestamp)이 아니라 노드 트리를 비교한다</figcaption>
  <div class="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
    <div class="flex flex-col gap-1">
      <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">이전 스냅샷</span>
      <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">현재 스냅샷</span>
    </div>
    <span aria-hidden="true" class="text-muted-foreground">→</span>
    <span class="rounded-lg border border-accent/60 bg-accent/5 px-3 py-2 text-center text-foreground">diff<br/><span class="text-[10px] text-muted-foreground">이름 · 숨김 · 하위개수</span></span>
    <span aria-hidden="true" class="text-muted-foreground">→</span>
    <span class="rounded-lg border border-border bg-background/60 px-3 py-2 text-foreground">추가·삭제·변경 화면만</span>
    <span aria-hidden="true" class="text-muted-foreground">→</span>
    <span class="rounded-lg border border-border bg-background/60 px-3 py-2 text-foreground">TC 갭 대조 → Report</span>
  </div>
</figure>

### 감지에서 겪은 문제

**1. 비-UI 노드의 오탐지.** 구성된 페이지에는 comment, MEMO, sticker 등 실제 UI가 아닌 기획자의 메모가 프레임으로 존재한다. 이 메모 프레임들이 감지에 잡혀 가짜 변경 Report를 만들었다.

- 해결: 스킵 이름 + 스킵 접두사 목록으로 필터링하고 프로젝트별로 확장 가능한 구조를 만들었다.

**2. 되돌리기(Ctrl+Z)의 오탐지 가능성.** 기획자가 수정 후 되돌리면 수정 시각은 변경되지만 실제 노드 트리는 동일하다.

- 해결: 수정 시각(timestamp) 비교는 사용하지 않도록 했다. 되돌리면 시각은 변해도 실질적인 변화가 없어, 시각 기준으론 오탐을 못 막는다. 대신 노드 트리 diff를 채택해서 실질적 변경이 없으면 '변경 없음'으로 처리하게 했다.

**3. 섹션 안에 있는 프레임을 놓쳤다.** Figma에서 화면(프레임)을 섹션으로 묶어 두면, 페이지 바로 아래만 훑는 방식으로는 섹션 안의 프레임을 찾지 못했다. 섹션을 만나면 그 안의 프레임까지 꺼내도록 바꿔서 해결했다. 섹션 안에 섹션을 또 넣은 경우까지는 아직 보지 않는다.

**4. 스케줄링 vs 수동 실행.** 정기 스케줄링을 고려했으나 업데이트 빈도가 불규칙해 불필요한 실행이 많았다. 수동 커맨드로 진행하기로 결정했다.

### 이 감지가 보장하지 않는 것

- 스킵 목록에 올린 노드는 의도적으로 안 본다. 비-UI 노드 오탐을 필터링하는 대가로, 목록이 잘못되면 실제 UI 변화도 함께 필터링될 수 있다. 목록 관리가 곧 감지 품질이다.
- 화면 옆 `Description` 주석 프레임도 스킵 목록에 들어 있다. 그래서 기획자가 주석에 적힌 비즈니스 분기만 고치면 감지는 '변경 없음'으로 나온다. TC를 만들 때는 이 분기를 꼭 TC로 나누는데, 분기가 바뀐 것은 이 감지로 알 수 없다.
- 실행하지 않으면 감지도 없다. 수동 커맨드 방식이라, 실행 시점 사이의 변화는 다음 실행 때까지 모른다.
- 색상·폰트·문구 같은 내부 변경은 잡지 못한다. 비교 기준이 이름·숨김·하위 요소 개수라, 하위 요소 개수가 그대로면 '변경 없음'으로 나온다.
- TC를 수정할지는 사람이 정한다. 이 감지 Workflow는 바뀐 화면 중 TC가 없거나 고쳐야 하는 화면을 Report하는 것까지다. 그 화면을 TC에 반영할지는 사람이 판단하고, 반영하라고 하면 그때 AI가 TC를 작성한다.

## 결과

- 이 Workflow로 3개 이상 프로젝트에서 누적 600개 이상의 TC를 작성했다. 손으로 쓰면 하루 100건 남짓이니, 600개면 대략 6MD(Man-Day)의 리소스가 든다.
- 그 **6일이 이제 2~3시간으로** 줄었다. 물론 작성 완료된 TC의 리뷰 시간은 별도이고, 이 리뷰 시간은 사람의 경험치에 따라 약간 달라진다.
- 규격 문서만 있으면 프로젝트가 바뀌어도 동일한 TC의 품질이 나온다. TC 품질을 사람의 컨디션이 아니라 규격 문서로 보장하게 됐다.
- 기획서가 업데이트되면 바뀐 화면만 자동으로 추려진다. 전체를 다시 열어보지 않고, 변화가 생긴 기획과 TC 차이점만 확인한다.
- 감지가 무엇을 못 보는지가 명확하다(스킵 목록·`Description` 주석·내부 변경·섹션 안의 섹션). 한계를 알고 쓰니 오히려 감지를 신뢰할 수 있고, 나머지는 사람이 판단하기 쉽다.

| | 수동 | 자동화 |
| --- | --- | --- |
| TC 600개 작성 | 약 6일 | 2~3시간 (검토 별도) |
| 서식 | 손으로 입력 | 규격대로 자동 |
| 품질 편차 | 사람 컨디션 의존 | 프로젝트 무관 동일 |
| 바뀐 화면 찾기 | 화면 전체를 눈으로 확인 | 바뀐 것만 자동 추림 |
| TC 갭 | 사람이 따로 대조 | 감지 후 Report |

## 교훈

> 규격 문서의 품질이 곧 산출물의 품질이다. 규칙을 '체크리스트'로 단계화하면 AI가 빠뜨리지 않는다.

- TC 작성 기준은 "**처음 보는 사람이 바로 따라 할 수 있는 수준**"으로 명시해야 한다. 추상적으로 쓰면 AI도 추상적으로 쓴다.
- **AI가 작성한 TC를 검토하는 AI도 중요하다.** 꼭 지켜야 하는 원칙이 있다면, 작성하는 AI에게 지시하는 것만으로 끝내지 않는다. 검토하는 AI가 그 원칙으로 TC를 다시 보게 한다.
- **TC는 기획서를 따라 바뀌어야 한다.** 처음 만들 때만 자동화하면, 기획서가 업데이트될 때마다 바뀐 화면을 다시 눈으로 찾아야 한다.
- 변경 감지는 'timestamp 비교'보다 '실질적 diff'가 정확하다. 노드 트리 diff 방식은 되돌리기로 수정 시각만 바뀐 경우를 변경으로 잡지 않는다.
- 자동화의 실행 주기도 설계의 일부이며, 무조건 스케줄링이 아니라 사용 패턴에 맞는 트리거를 선택해야 한다.

이 글에서 쓴 TC 설계 규격은 [qa-spec-kit의 TC_DESIGN_GUIDE.md](https://github.com/yungu-k/qa-spec-kit/blob/main/TC_DESIGN_GUIDE.md)에 공개해 두었다. 회사와 고객사 정보만 지운 실제 규격이라, 그대로 가져가 팀에 맞게 고쳐 쓰면 된다.

---

→ 전체 여정에서 이 글의 위치: [QA 자동화 여정기](/posts/repetition-to-ai-judgment-to-human/) (Phase 1)
