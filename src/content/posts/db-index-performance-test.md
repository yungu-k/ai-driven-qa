---
author: 공윤구
pubDatetime: 2026-07-03T02:00:00.000Z
title: 1,300만 행에서 장애를 재현했어요
slug: db-index-performance-test
featured: false
draft: false
tags:
  - operations
description: 운영 장애의 원인으로 지목된 슬로우 쿼리를 1,300만 행 테스트 데이터로 재현하고, 인덱스 상태 세 가지를 숫자로 비교해 수정안을 권고한 기록.
---

> 운영에서 처리 지연 장애가 났을 때, 원인으로 지목된 슬로우 쿼리를 사무실 테스트 환경에서 재현하고 인덱스 수정안의 효과를 숫자로 비교했어요. 화면을 보는 UI 테스트가 아니라 DB 안에서 쿼리 성능을 잰 검증이에요.

<style>
  .dbchart { --bar-ok: #4f46e5; --bar-danger: #dc2626; }
  [data-theme="dark"] .dbchart { --bar-ok: #6366f1; --bar-danger: #ef4444; }
</style>

<div class="not-prose my-6 grid grid-cols-2 gap-3 text-center">
  <div class="rounded-xl border border-border bg-muted/40 px-4 py-3">
    <p class="text-xs text-muted-foreground">논리적 읽기</p>
    <p class="mt-1 text-lg font-bold text-foreground">189,016 <span class="text-muted-foreground font-normal">→</span> 4</p>
  </div>
  <div class="rounded-xl border border-border bg-muted/40 px-4 py-3">
    <p class="text-xs text-muted-foreground">응답 시간</p>
    <p class="mt-1 text-lg font-bold text-foreground">7,487ms <span class="text-muted-foreground font-normal">→</span> 1ms 미만</p>
  </div>
</div>

## 장애 원인으로 지목된 쿼리

현장에서 충전 거래 처리가 크게 지연되는 장애가 있었어요. 장애를 분석하다 보니 키오스크 로그 테이블을 읽는 쿼리가 느려지는 정황이 나왔는데, "느린 것 같다"와 "왜, 얼마나 느린가"는 다른 문제예요. 운영 DB를 건드릴 수는 없으니 저는 테스트 환경에 운영 규모(1,300만 행)의 테스트용 데이터를 대량으로 채워 넣고(시딩), 인덱스 상태만 바꿔가며 같은 쿼리를 계측하기로 했어요. DB는 MS SQL Server 2022예요.

대상은 단순한 쿼리예요. 특정 키오스크의 최신 로그 1건을 가져와요.

```sql
SELECT * FROM kiosk_log
WHERE kiosk_seq = @kiosk_seq
ORDER BY reg_dt DESC
OFFSET 0 ROWS FETCH NEXT 1 ROWS ONLY;
```

패턴으로 보면 **등호 필터(kiosk_seq)와 정렬(reg_dt)로 최신 1건을 가져오는** 쿼리예요.

## 테스트 설계

인덱스 상태를 아래 세 가지로 바꿔 가며, 다른 부하 없이 이 쿼리 하나만 돌려 쟀어요. 지표는 논리적 읽기(logical reads)와 응답 시간이에요. 논리적 읽기는 쿼리가 읽은 데이터 페이지 수예요.

| 구분 | 인덱스 상태 | 의미 |
| --- | --- | --- |
| A | 없음 | 배포 시 인덱스 누락 = 장애 당시 상태 재현 |
| B | 단일 2개: (kiosk_seq), (reg_dt) | 장애 후 재배포된 운영 적용본 |
| C | 복합: (kiosk_seq, reg_dt DESC) | 제안 수정안 |

## 결과 1: 장애의 직접 원인은 인덱스 누락이었어요

| 시나리오 | 논리적 읽기 | 응답 시간 |
| --- | --- | --- |
| A. 무인덱스 | 189,016 | 7,487 ms |
| B. 단일 | 10 | 1 ms |
| C. 복합 | 4 | 1 ms 미만 |

<figure class="dbchart not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="인덱스 상태별 응답 시간 가로 막대그래프. 무인덱스 7,487밀리초, 단일 인덱스 1밀리초, 복합 인덱스 1밀리초 미만">
  <figcaption class="text-xs font-semibold text-muted-foreground">응답 시간 (ms) · 선형 축 · 빨강 = 장애 상태 · 1ms급 값은 시각상 0에 가까운 최소 폭으로 표시</figcaption>
  <div class="mt-3 space-y-2.5">
    <div class="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-2" title="A. 무인덱스 — 7,487 ms / 189,016 읽기">
      <span class="text-xs text-foreground">A. 무인덱스</span>
      <div><div class="h-[18px] rounded-r-[4px]" style="width:100%; background:var(--bar-danger)"></div></div>
      <span class="text-xs text-muted-foreground text-right" style="font-variant-numeric: tabular-nums">7,487 ms</span>
    </div>
    <div class="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-2" title="B. 단일 인덱스 — 1 ms / 10 읽기">
      <span class="text-xs text-foreground">B. 단일</span>
      <div><div class="h-[18px] rounded-r-[4px]" style="width:2px; background:var(--bar-ok)"></div></div>
      <span class="text-xs text-muted-foreground text-right" style="font-variant-numeric: tabular-nums">1 ms</span>
    </div>
    <div class="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-2" title="C. 복합 인덱스 — 1 ms 미만 / 4 읽기">
      <span class="text-xs text-foreground">C. 복합</span>
      <div><div class="h-[18px] rounded-r-[4px]" style="width:2px; background:var(--bar-ok)"></div></div>
      <span class="text-xs text-muted-foreground text-right" style="font-variant-numeric: tabular-nums">&lt;1 ms</span>
    </div>
  </div>
</figure>

인덱스가 없으면 모든 조회가 1,300만 행 풀스캔(테이블 전체 훑기)이라, 어느 키오스크를 조회하든 똑같이 7.5초가 걸려요. 여기에 순간적으로 몰리는 동시 부하가 겹치면 커넥션 풀이 한꺼번에 고갈되어 장애로 이어져요. 커넥션 풀은 미리 열어두고 돌려 쓰는 DB 연결 묶음이고, 연결은 최대 10개예요. 인덱스만 넣으면 어느 쪽이든 읽기가 10 이하로 떨어져요.

## 결과 2: 단일 인덱스도 극단 조건에서는 107초가 걸렸어요

그럼 운영에 적용된 단일 인덱스(B)로 충분할까요? 약점을 드러내려고 **worst-case(최악 조건)를 일부러 만들었어요.** 특정 키오스크의 로그 130만 행 전체를 200일 과거로 옮겨, 그 키오스크의 최신 로그가 다른 모든 키오스크보다 오래되게 조작했어요(분포 쏠림).

| 시나리오 | 대상 | 논리적 읽기 | 응답 시간 |
| --- | --- | --- | --- |
| B. 단일 | 활성 키오스크 | 10 | 1 ms |
| B. 단일 | 비활성 키오스크 (극단) | **11,784,233** | **107,176 ms** |
| C. 복합 | 비활성 키오스크 (극단) | **4** | **1 ms 미만** |

<figure class="dbchart not-prose my-6 rounded-xl border border-border bg-muted/40 p-4" role="img" aria-label="같은 단일 인덱스에서 대상별 응답 시간 가로 막대그래프. 단일 인덱스 활성 키오스크 1밀리초, 단일 인덱스 극단 비활성 키오스크 107,176밀리초, 복합 인덱스 극단 비활성 키오스크 1밀리초 미만">
  <figcaption class="text-xs font-semibold text-muted-foreground">응답 시간 (ms) · 선형 축 · 위 두 막대는 같은 B(단일) 인덱스, 대상만 다름 · 빨강 = 절벽 구간 · 1ms급 값은 시각상 0에 가까운 최소 폭으로 표시</figcaption>
  <div class="mt-3 space-y-2.5">
    <div class="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-2" title="B. 단일 인덱스, 활성 키오스크 — 1 ms / 10 읽기">
      <span class="text-xs text-foreground">B 단일 (활성)</span>
      <div><div class="h-[18px] rounded-r-[4px]" style="width:2px; background:var(--bar-ok)"></div></div>
      <span class="text-xs text-muted-foreground text-right" style="font-variant-numeric: tabular-nums">1 ms</span>
    </div>
    <div class="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-2" title="B. 단일 인덱스, 비활성 키오스크(극단) — 107,176 ms / 11,784,233 읽기">
      <span class="text-xs text-foreground">B 단일 (극단)</span>
      <div><div class="h-[18px] rounded-r-[4px]" style="width:100%; background:var(--bar-danger)"></div></div>
      <span class="text-xs text-muted-foreground text-right" style="font-variant-numeric: tabular-nums">107,176 ms</span>
    </div>
    <div class="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-2" title="C. 복합 인덱스, 비활성 키오스크(극단) — 1 ms 미만 / 4 읽기">
      <span class="text-xs text-foreground">C 복합 (극단)</span>
      <div><div class="h-[18px] rounded-r-[4px]" style="width:2px; background:var(--bar-ok)"></div></div>
      <span class="text-xs text-muted-foreground text-right" style="font-variant-numeric: tabular-nums">&lt;1 ms</span>
    </div>
  </div>
</figure>

같은 인덱스인데 대상만 바꾸면 10 읽기가 1,178만 읽기로 폭증해요.

11,784,233 페이지 × 8KB면 쿼리 한 건이 약 90GB를 훑어요.

단일 인덱스 2개는 등호 필터와 정렬이 **서로 다른 인덱스로 분리**되어, 'kiosk_seq로 필터링한 뒤 reg_dt로 정렬'을 하나의 인덱스가 만족하지 못해요. 복합 인덱스는 둘을 한 번에 만족해서 데이터가 어떻게 쏠려 있든 4 읽기예요.

```sql
-- Before: 등호와 정렬이 분리된 단일 인덱스 2개
CREATE INDEX IX_kiosk_log_kiosk_seq ON kiosk_log (kiosk_seq);
CREATE INDEX IX_kiosk_log_reg_dt   ON kiosk_log (reg_dt);

-- After: 등호 + 정렬을 한 인덱스가 함께 만족
CREATE NONCLUSTERED INDEX IX_kiosk_log_kiosk_seq_reg_dt
ON kiosk_log (kiosk_seq ASC, reg_dt DESC);
```

## 쿼리 성능과 시스템 장애는 달라요

숫자만 보면 "107초가 제일 심각하네"가 되기 쉬워요. 하지만 쿼리 한 건이 느린 것과 시스템이 장애로 멈추는 것은 따로 봐야 해서, 보고서에도 둘을 나눠 적었어요.

| 상태 | 쿼리 거동 | 시스템 결과 |
| --- | --- | --- |
| A. 무인덱스 | **모든** 조회가 균일하게 7.5초 | 부하 시 느린 쿼리가 일제히 쌓여 풀 고갈로 **장애 발생 (= 실제 장애)** |
| B. 단일 | 대부분(활성) 1ms, 극단 케이스만 느림 | 풀이 마르지 않아 장애 재발 없음, 간헐적 느림만 |
| C. 복합 | 분포 무관 전건 빠름 | 간헐적 느림까지 제거 |

**시스템 장애 위험은 A가 가장 커요.** 모든 조회가 똑같이 느려서 부하가 오면 반드시 풀이 고갈돼요. B의 107초는 최악 구간을 보여주는 것이지 B가 A보다 위험하다는 뜻이 아니에요. 실제 운영에서도 단일 인덱스를 재배포하자 '장애'가 '간헐적 느림'으로 잦아들었어요.

## 범위와 한계

이 테스트가 증명한 건 "대상 쿼리 1개의 인덱스·분포별 성능"까지예요. 그래서 저는 보고서에 증명하지 않은 것도 따로 적었어요.

- 동시 부하에서 커넥션 풀(구현체는 HikariPool)이 고갈되는 장면은 직접 재현하지 않았어요. 풀 고갈로 이어지는 '느린 쿼리' 쪽만 증명했어요.
- 장애 분석이 지목한 다른 쿼리, 필터 없이 집계하는 쿼리는 이 테스트 대상이 아니에요. 그 쿼리의 지연(약 100초)과 이 테스트의 107초는 자릿수만 비슷할 뿐 다른 현상이에요.
- 애플리케이션을 거쳐 HTTP로 들어오는 전체 경로(엔드투엔드)는 재지 않았어요.

이 구분이 없으면 "107초 재현했다 = 그 장애를 재현했다"로 읽혀요. 숫자가 우연히 비슷할수록 경계를 그어야 해요.

복합 인덱스에도 비용은 있어요. 인덱스는 INSERT마다 갱신 비용이 붙어요. 다만 이 경우엔 **단일 인덱스 2개를 복합 1개로 대체**하므로 인덱스 개수 자체가 줄어, 읽기를 살리면서 쓰기 부담은 오히려 가벼워져요.

## 배운 것

> 재현한 숫자만큼 중요한 게, 그 숫자가 증명하지 않는 것의 목록이에요.

- 등호 필터와 정렬을 함께 쓰는 쿼리에는 복합 인덱스 하나가 맞아요. 단일 인덱스 2개는 하나씩 보면 멀쩡해 보여도, 필터와 정렬을 한 번에 만족하지 못해요.
- 최악 조건은 기다리지 말고 만들어야 해요. 평소처럼 재서는 단일 인덱스가 극단 조건에서 느려지는 게 안 보이고, 분포를 일부러 쏠리게 해야 드러나요.
- 재현 스크립트는 산출물로 남겼어요. 시딩·인덱스 비교·쏠림 재현 SQL을 첨부해, 누구든 같은 테스트를 다시 돌릴 수 있게 했어요.

이 글을 쓸 때 다음 목표는 이 테스트가 증명하지 않은 것, 곧 동시 부하에서 커넥션 풀(HikariPool)이 실제로 고갈되는 순간을 직접 재현하는 거였어요. 그 재현까지는 하지 않았어요. 대신 같은 식으로 풀이 고갈될 수 있는 곳이 더 있는지 살펴보고, 미리 손을 써 두었어요.
