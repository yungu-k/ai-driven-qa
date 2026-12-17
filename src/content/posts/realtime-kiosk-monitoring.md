---
author: 공윤구
pubDatetime: 2026-07-02T02:00:00.000Z
title: 실시간 관제 시스템 구축기
subtitle: 텔레그램 알림방을 한눈에 보는 관제 화면으로 바꾸기까지
slug: realtime-kiosk-monitoring
featured: false
draft: false
tags:
  - operations
description: 텔레그램 알람을 실시간 관제 화면으로 옮긴 기록. SSE를 고른 이유와 구조, status.claude.com을 참고해 만든 장비별 90일 Uptime 화면까지 다뤄요.
---

> 현장 상황을 한눈에 보는 실시간 관제 시스템.

## 배경

현장에서 장비가 멈추는 그 순간의 알림은 텔레그램으로 발송돼요. 하지만 결국 메신저로 주는 알림이다 보니 메신저를 읽지 않으면 대응이 늦어질 수 밖에 없어요. '지금 몇 번 장비가 어떤 상태인가'를 상시 보여주는 살아있는 화면이 필요했어요.

이 글은 그 화면을 어떤 구조로 만들었는지, 실시간을 위해 어떤 기술을 왜 골랐는지, 그리고 최근 더한 장비별 Uptime 화면을 다뤄요.

## 알림이 화면에 닿기까지

알림은 네 단계를 거쳐 화면에 닿아요.

<figure class="not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="실시간 경로 도식. 텔레그램 알림방의 새 메시지를 수집기가 받아 SQLite DB에 저장한다. 웹 서버는 DB를 읽기 전용으로 열고 0.7초마다 새 행이 있는지 확인해, 새 행이 있으면 SSE로 열려 있는 모든 브라우저에 알린다. 브라우저는 알림을 받으면 상황판 영역을 서버에 다시 요청해 바꿔 끼운다.">
  <figcaption class="text-xs font-semibold text-muted-foreground">실시간 경로: 수집기와 웹 서버는 DB 하나만 함께 써요</figcaption>
  <div class="mt-4 flex flex-col items-center gap-2 text-xs">
    <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">텔레그램 알림방</span>
    <span aria-hidden="true" class="text-muted-foreground">↓ 새 메시지 이벤트</span>
    <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">수집기 (유일하게 DB에 쓰는 쪽)</span>
    <span aria-hidden="true" class="text-muted-foreground">↓ 저장</span>
    <span class="rounded-lg border-2 border-accent bg-accent/10 px-4 py-2 font-bold text-accent">SQLite DB</span>
    <span aria-hidden="true" class="text-muted-foreground">↓ 읽기 전용, 0.7초마다 새 행 확인</span>
    <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">웹 서버 (FastAPI)</span>
    <span aria-hidden="true" class="text-muted-foreground">↓ SSE로 "새 알림 있음"</span>
    <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">브라우저 (HTMX가 상황판 영역만 다시 받아 교체)</span>
  </div>
</figure>

수집기는 텔레그램 알림방에 새 메시지가 올라오면 바로 받아서 SQLite DB에 저장해요. 연결이 끊겼다가 다시 붙으면 그사이 놓친 메시지를 거슬러 받아 빈틈을 메워요.

웹 서버는 이 DB를 읽기 전용으로만 열어요. 백그라운드 작업 하나가 0.7초마다 마지막으로 본 행 번호 뒤에 새 행이 있는지 확인하고, 있으면 SSE(Server-Sent Events) 연결로 열려 있는 모든 브라우저에 보내요. 브라우저는 그 신호를 받으면 상황판 영역을 서버에 다시 요청해 통째로 바꿔 끼워요.

## 실시간을 SSE로 만든 이유

이 화면에서 데이터는 서버에서 브라우저 쪽으로만 흘러요. 브라우저가 서버에 계속 말을 걸 일이 없으니 양방향인 WebSocket까지 갈 이유가 없었어요. 계획 문서에도 SSE를 고른 이유를 세 가지로 적어 두었어요. 단방향 서버 푸시라 구조에 맞고, 끊기면 브라우저가 스스로 다시 연결하고, 평범한 HTTP 응답이라 중간 장비(프록시)를 잘 통과해요. 담당자가 상태를 바꾸는 것처럼 서버에 쓰는 동작은 보통의 POST 요청으로 따로 보내요.

새 행을 알아내는 방법은 DB를 짧은 주기로 확인하는 방식으로 정했어요. 수집기가 웹 서버에 직접 알려 주게 만들 수도 있었지만, 그러면 이미 잘 돌고 있는 수집기 코드를 고쳐야 했어요. 수집기는 서버에 로그인한 사용자 세션에서 도는 작업이라 다시 띄우는 일 자체가 번거로웠어요. 그래서 계획 문서에 「collector 를 한 줄도 안 건드리는 게 핵심」이라고 적고, 두 프로그램이 DB 하나만 함께 쓰게 했어요. 계획 문서는 0.7초 주기로 생기는 지연을 텔레그램 메시지 자체의 지연(1초 안팎)과 같은 수준으로 봤어요. 따로 재지는 않았지만, 써 보면서 느낀 지연은 길어야 2초 안팎이었던 것으로 기억해요. 이전 대시보드는 20초마다 페이지 전체를 새로 그렸어요.

SSE를 쓰면서 따라온 장치도 있어요.

- **놓친 알림 보충**: 서버는 메시지마다 DB 행 번호를 이벤트 번호로 붙여요. 연결이 끊겼다 붙으면 브라우저가 마지막으로 받은 번호(Last-Event-ID)를 보내고, 서버는 그 뒤의 행을 먼저 보내 줘요.
- **연결 유지 신호**: 15초 동안 보낼 알림이 없으면 빈 신호를 보내 연결이 유휴 상태로 끊기지 않게 해요.
- **15초 폴백**: SSE가 어떤 이유로 멈춰도 상황판은 15초마다 한 번씩 다시 요청해요.
- **워커 1개 고정**: 구독자 목록과 "마지막으로 본 행 번호"가 프로세스 메모리에 있어서, 웹 서버 워커를 여러 개 띄우면 같은 알림이 두 번 나가거나 확인 위치가 엇갈려요.

브라우저가 SSE로 받은 데이터를 직접 그리지 않고 상황판 영역을 다시 요청하는 데도 이유가 있어요. 색을 정하는 판정 로직이 서버 한 곳에만 있으면 되거든요. 화면 쪽은 HTMX와 Jinja2 템플릿으로 만들었고, 빌드 단계가 없어요. 이 앱은 처음부터 AI가 코드를 짜고 고친다는 전제로 시작했는데, 계획 문서는 HTMX를 고른 이유로 이 전제에서의 유지보수성을 첫째로 꼽았어요. 언어가 Python 하나라 화면을 조각 단위로 안전하게 고칠 수 있다는 점이에요. 사용자가 사내 20명 안쪽이고 화면이 상황판과 분석 두 개였던 시작 규모에 React는 과하다고 판단했어요. HTMX, ECharts 같은 화면 라이브러리는 사내망에서 외부 CDN이 막혀도 돌도록 파일째 서버에 넣어 두었어요.

## 화면 구성

**룩앤필(화면의 전체적인 생김새)은 Grafana를 따랐어요**. 이 방향은 프로젝트 초기에 TW(테크니컬 라이터)가 정했어요. Grafana의 생김새를 관제 화면에서 흔히 쓰는 관례로 보고, 다크 배경 위 색상 패널·KPI 카드·시계열 차트라면 처음 보는 운영자도 설명 없이 읽을 거라고 판단했어요. 도구는 직접 만들되 생김새는 익숙한 쪽을 고른 셈이에요.

실시간으로 움직이는 화면은 상태 상황판 하나예요. 나머지는 지난 기록을 조건으로 걸러 보는 화면이에요.

- **상태 상황판(wallboard)**: 장비별 최신 이벤트로 색을 판정해요. 색은 정상(초록)·연결끊김(회색)·심각(빨강)·경고(노랑)이에요. 관제실 대형 모니터에 상시 띄우는 화면이고, 위에서 설명한 SSE로 바뀌어요. 패널을 누르면 상세가 열려요. 장비가 정상화되면 정상 알림이 오며 다시 초록색으로 변하지만, 정상 알림을 받을 수 없는 예외적인 상황에서는 담당자와 사유를 남기고 상태를 변경할 수 있어요. 그 뒤에 새 알림이 오면 다시 새 알림 기준으로 판정해요.
- **화면 알림**: 상황판에서 알림을 켜 두면 장비가 심각이나 경고로 바뀔 때 소리, 브라우저 알림, 화면 구석 토스트가 함께 떠요. 메신저를 보고 있지 않아도 모니터 앞에서는 알 수 있게 한 장치예요.
- **분석 뷰**: 기간·장비·상태로 필터링해 알람 추이를 차트와 표로 봐요. 어떤 유형이 자주 터지는지 한눈에 드러나요.
- **이슈(Issues) 뷰**: 배포 시점을 기준으로 어떤 에러가 늘고 줄었는지 추적해요. 에러별 랭킹과 추이 차트에 배포 시점이 함께 표시되어, '이번 배포가 무엇을 고쳤고 무엇이 새로 생겼나'를 데이터로 봐요.
- **가용성(Downtime) 뷰**: 장비별 가동률을 중심에 두고, 막대를 누르면 그 구간의 장애가 분해돼요. 보고용 PDF로 바로 내보내요.
- **Uptime 뷰**: 장비마다 하루 하나씩 막대를 그려 지난 90일을 한 줄로 보여 줘요. 다음 절에서 자세히 다뤄요.

![상태 상황판: 장비별 상태 카드가 색으로 판정되는 관제 화면](/images/monitor-status.png)

_상태 상황판. 장비별 카드가 최신 이벤트로 색을 판정하고, 하단 대형 시계와 함께 관제실 모니터에 상시 표시돼요._

![분석 뷰: KPI 카드, 알람 코드 랭킹, 장비별 분포, 일별 추이 차트](/images/monitor-analysis.png)

_분석 뷰. 좌측 필터로 기간·장비·유형을 걸고, Action Required(조치 필요) vs Guide Exists(가이드 존재) 비교와 일별 추이를 봐요._

![가용성 뷰: 평균 가용성 KPI와 장비별 가용성/다운타임 차트](/images/monitor-downtime.png)

_가용성 뷰. 장비별 가동률과 다운타임을 한눈에 봐요. 막대를 누르면 그 구간의 장애가 분해돼요._

## 지난 90일을 한 줄로 보는 Uptime

상황판은 지금을 보여 주지만 "이 장비가 요즘 자주 서나?"에는 답하지 못해요. 가용성 뷰는 기간 전체의 숫자를 주지만, 어느 날 몰려서 났는지는 막대를 눌러 들어가야 보였어요. 그래서 status.claude.com처럼 장비마다 90일치 막대를 나란히 놓는 화면을 만들었어요. status.claude.com은 Atlassian Statuspage로 만든 상태 페이지라, 막대 색을 정하는 규칙도 Statuspage 문서를 따랐어요.

![Uptime 뷰: 장비별로 하루 하나씩 90개의 막대가 이어지고, 막대마다 그날 다운 시간에 따라 초록부터 빨강까지 색이 다르다](/images/monitor-uptime.png)

_Uptime 뷰. 장비마다 90일치 하루 막대와 uptime %, 오른쪽에 지금 상태가 보여요. 맨 위 띠는 지금 심각 상태인 장비를 알려 줘요._

화면의 규칙은 이래요.

- **막대 하나 = 하루**: 기본은 오늘로 끝나는 90일이고, 기간을 골라 최대 366일까지 볼 수 있어요. 하루의 경계는 현장 시간 기준 00:00~24:00이에요.
- **색 = 그날 다운 시간의 합**: 0분이면 초록색이에요. 1초라도 다운이 있으면 초록색과 노랑색의 중간색부터 시작해서 20분 노랑색, 40분 주황색, 60분 이상 빨강색으로 짙어져요. 조금이라도 난 날이 초록색으로 보이면 안 되기 때문이에요.
- **다운 = 심각(빨강) 상태였던 시간**: Statuspage는 부분 장애를 0.3배로 계산하지만, 저는 심각 상태만 다운으로 넣었어요. 가용성 뷰와 같은 정의여야 두 화면의 숫자가 어긋나지 않아요. 실제로 두 화면은 같은 장애 구간 계산 함수를 함께 써요.
- **회색 = 계산에서 뺀 날**: 운영 시작 전, 그 장비의 첫 데이터 전, 테스트(Stage) 기간이에요. 이런 날을 초록으로 그리면 "다운 없음"이라는 거짓 0이 되므로 회색으로 칠하고 uptime % 분모에서도 빼요.
- **막대를 누르면**: 그날 어떤 장애가 몇 분씩 있었는지 분해 창이 열려요. 가용성 뷰와 같은 창이에요.

처음 띄워 보니 가장 짙은 색 막대가 많았어요. 다운이 있었던 날 161일 중 93일이 60분을 넘겼거든요. 눈금을 늘려 화면을 덜 심각해 보이게 할 수도 있었지만, 그게 우리 장비의 현실이라고 보고 Statuspage 눈금을 그대로 두었어요. 이 화면은 실시간으로 움직이지 않아요. 페이지를 열 때 DB에서 한 번 계산해 그려요.

## 분류 기준은 한 파일에

**분류 기준을 코드 한 곳에 모았어요.** 새 알람 유형이 생기면 그 한 파일만 고치면 상태 상황판부터 Uptime까지 모든 화면에 함께 반영돼요. '규칙은 한 곳에' 원칙이 여기서도 그대로 통했어요. 실시간 확인 주기와 Uptime 색 눈금 같은 숫자도 같은 파일에 있어요.

<figure class="not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="분류 기준 단일 출처 부챗살 도식. 가운데 config.py 한 파일에 알람 분류 기준이 모여 있고, 거기서 상태 상황판·분석 뷰·이슈 뷰·가용성 뷰·Uptime 뷰 다섯 화면으로 뻗는다. 기준을 바꾸면 한 파일만 고쳐도 다섯 화면에 동시 반영된다.">
  <figcaption class="text-xs font-semibold text-muted-foreground">단일 출처: config.py 한 곳을 고치면 다섯 화면이 함께 바뀌어요</figcaption>
  <div class="mt-4 flex flex-col items-center gap-2 text-xs">
    <span class="rounded-lg border-2 border-accent bg-accent/10 px-4 py-2 font-bold text-accent">config.py<span class="block text-[10px] font-normal text-muted-foreground">알람 분류 기준 (단일 출처)</span></span>
    <span aria-hidden="true" class="text-muted-foreground">┌───┬───┬───┬───┐</span>
    <div class="flex flex-wrap justify-center gap-2">
      <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">상태 상황판</span>
      <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">분석 뷰</span>
      <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">이슈 뷰</span>
      <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">가용성 뷰</span>
      <span class="rounded-md border border-border bg-background/60 px-2.5 py-1 text-muted-foreground">Uptime 뷰</span>
    </div>
  </div>
</figure>

```python
# app/config.py (발췌)

# Warning (키오스크 정상동작 유지 — 유저 시나리오 차단 안 함). 그 외 alarm = Critical.
WARNING_CODES = {
    # NFC/Card Reader 단독 장애 — 개별 발생 시 시나리오 미차단 (NFC+Card 동시 실패만 Error)
    "NFC-READER-0001",
    "CARD-READER-0001",
    # 영수증 프린터 — 유저 사용에 지장 없게 처리됨 (malfunction / 용지 소진). Warning.
    "RECEIPT-PRINTER-0001",
    "RECEIPT-PRINTER-0002",
    # ...
}

# 상태 판정에서 제외할 알림 (기존 에러를 덮으면 안 되는 것).
STATUS_IGNORE_MARKERS = ("Admin Card Tap",)

# SSE rowid 커서 폴링 주기(초)
POLL_INTERVAL = 0.7

UPTIME_STOPS_MIN = (20, 40, 60)  # 노랑 · 주황 · 빨강에 닿는 다운 분
```

## 시행착오

- **Streamlit에서 전용 웹앱으로 재구축**: 처음엔 Streamlit으로 빠르게 띄웠지만 결국 FastAPI 웹앱으로 다시 지었어요. 계획 문서에 적은 동기는 디자인 자유도의 한계였고, 기능이 더 붙기 전에 갈아타자고 판단했어요. 상태판이 20초마다 페이지를 통째로 새로 그리던 방식도 SSE로 바뀌었어요. 옮기는 동안 두 대시보드를 다른 포트에서 나란히 돌려, 언제든 이전 화면으로 돌아갈 수 있게 했어요.
- **심각도 경계 조정**: 어디까지 '경고'로 볼지 알람 분류 경계를 운영 피드백으로 여러 번 조정했어요. 잔량 부족 알림은 장비가 계속 동작하므로 상황판에서는 정상으로 보게 바꿨고, 완전히 비었을 때만 심각으로 올려요. 관리자 카드 태그 화면 알림은 에러 상황에서 반복해서 와 원래 에러를 덮었기 때문에 상태 판정에서 뺐어요.
- **상시 가동**: 상황판은 '꺼지지 않는 것'이 기능이에요. 수집기는 네트워크가 조용히 끊긴 채 멈춰 있을 때가 있어서 감시 작업을 따로 붙였어요. 10분마다 DB에 마지막으로 저장된 시각을 확인해 25분 넘게 새 행이 없으면 수집기를 다시 띄우고, 웹 서버가 응답하지 않아도 다시 띄워요. 다만 서버를 재부팅한 뒤 로그인 없이 저절로 살아나게 하는 설정은 아직 하지 않았어요.

## 이 화면이 보장하지 않는 것

- **알람이 오지 않는 문제는 안 보여요**: 이 대시보드는 알람 데이터를 읽는 구조라, 알람 자체가 발생하지 않는 형태의 문제는 화면에 잡히지 않아요.
- **연결이 끊겨 있던 시간은 Uptime 다운에 들어가지 않아요**: 끊김이 언제 끝났는지 알 수 없어서, 추적이 어려운 다운타임이 섞이지 않도록 뺐어요. 오래 끊긴 장비는 상황판의 회색 표시로 따로 봐야 해요.
- **새 알람 유형의 판정은 사람이 기준을 갱신해야 정확해져요**: 분류 기준은 코드 한 곳에 모여 있지만, 그 파일을 고치는 건 여전히 사람의 일이에요.
