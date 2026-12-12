# 일정 (planner)

할 일, MIT(최우선 과제), 우선순위, 주간 계획, 구글 캘린더 일정.

## 기능

| 화면 | 내용 |
|------|------|
| 오늘 | 점수, 코치 한 줄, MIT, 빠른 추가(입력 후 Enter), 할 일 목록, 구글 캘린더 일정(보기·추가·삭제), 진로 앱 이번 달 할 일 |
| 주간 | 월요일 시작. 주간 목표 3~5개, 요일별 할 일·일정, 반복 할 일 관리 |
| 통계 | 7일/30일 평균 점수, 통과한 날, MIT 달성률·연속 달성, 미룬 횟수, SVG 차트 |
| 설정 | MIT 개수, 구글 캘린더 연결, 내보내기·가져오기·초기화(2단계), Life OS 앱 목록 |

- **미룬 횟수 추적 (B1)**: 미룰 때마다 횟수가 쌓이고, 3번부터 경고를 표시한다.
- **반복 할 일 (B2)**: 매일, 평일, 요일 지정. 해당 날에 처음 열 때 생성된다. 생성된 할 일을 삭제하면 그날은 다시 만들지 않는다.
- **진로 연동 (B3)**: `career` 앱 데이터를 읽기만 한다. 컬렉션 `monthly-tasks` → `month-tasks` → `tasks` 순서로 찾는다. 각 항목은 `id`(문자열), `title`·`text`·`name` 중 하나, 그리고 `month`(YYYY-MM) 또는 `date`가 있어야 한다.
- **하루 마감 (B6)**: 지난 날짜에 남은 할 일을 오늘로 옮기거나 버린다. 21시 이후에는 오늘 남은 할 일을 내일로 넘기거나 버린다.

## 점수 (`logic/score.js`)

```
score = 60 × 완료 / max(계획, 3)  +  40 × MIT 완료 / MIT 수   (MIT 미지정 = 0)
```

미루거나 버린 할 일은 원래 날짜에 미완료로 남는다. 할 일이 없는 날은 요약을 쓰지 않는다.

## 저장 (`lifeos:planner:*`)

| 컬렉션 | 내용 |
|--------|------|
| `tasks` | title, priority(high/mid/low), date, done, doneAt, mit, dropped, postponeCount, postponedFrom[{date, mit}], recurringId?, originDate?, careerId? |
| `recurring` | title, priority, type(daily/weekdays/weekly), days[], startDate, active, skipDates[] |
| `week-goals` | weekStart, title, done |
| `settings` | onboarded, mitLimit, gcalClientId |
| `gcal-cache` | weekStart, events[], fetchedAt. 오프라인 보기용으로 최근 12주만 보관 |
| `daily` | 허브 계약 (`writeDaily`) |

## 구글 캘린더 연동

- OAuth 2.0 토큰 리디렉션 방식이라 구글 스크립트를 불러오지 않는다. 브라우저에서 `www.googleapis.com`으로 `fetch`만 한다.
- 범위: `calendar.events` (기본 캘린더 읽기·추가·삭제).
- 액세스 토큰은 `sessionStorage`에만 둔다. 1시간 뒤 만료되고, localStorage나 백업에는 들어가지 않는다.
- 기본 클라이언트 ID는 `logic/settings.js`의 `DEFAULT_GCAL_CLIENT_ID`. 등록된 리디렉션 URI: `https://rlawjdgbs4927-beep.github.io/Everything-Claude-code/life-os/apps/planner/`. 다른 곳에 배포하면 Google Cloud에 URI를 추가하거나 설정 화면에서 ID를 바꾼다.

### SPEC 변경 제안 (공통 규칙 세션에서 반영 필요)

현재 SPEC 9장("외부 API 없음")과 CSP는 이 연동을 허용하지 않는다. 사용자가 실시간 연동(B안)을 골랐으므로 아래 변경을 제안한다. 이 앱의 `index.html`에는 이미 반영돼 있다.

1. 9장에 예외 추가: "일정 앱(planner)은 사용자가 직접 연결한 경우에만 Google Calendar API(`https://www.googleapis.com`)와 통신한다. 다른 외부 API는 여전히 금지."
2. CSP에 `connect-src 'self' https://www.googleapis.com` 추가 (planner 한정, 또는 공통 CSP).
3. 인증 토큰 같은 단기 자격 증명은 `sessionStorage`에 둘 수 있다고 명시.

## 공통으로 올릴 후보 (`shared/`)

- `clearApp(appId)`: 앱 데이터 초기화. 지금은 `importData`로 빈 데이터를 덮어써서 처리한다.
- `ui/dom.js`의 `h()` 헬퍼, `ui/notify.js`의 토스트.
