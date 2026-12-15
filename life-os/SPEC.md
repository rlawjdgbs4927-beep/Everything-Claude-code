# Life OS 공통 규칙 (SPEC)

> 이 문서는 Life OS의 모든 앱이 따르는 **단일 기준**이다.
> 각 앱 세션은 작업 시작 전에 이 문서 전체를 읽고, 여기 적힌 규칙을 바꾸지 않는다.
> 규칙 변경이 필요하면 직접 고치지 말고 사용자에게 제안한다 (변경은 공통 규칙 세션에서만).

---

## 1. 목표

한 사람(아래 프로필)의 몸·지식·시간·돈·컨디션·외모·마음·진로를 **매일 기록하고 점수화해서 극한까지 끌어올리는** 개인용 웹앱 세트.
강도는 **하드코어**: 기준이 빡빡하고, 매일 점수가 매겨지고, 연속 기록이 끊기면 티가 난다.

### 사용자 프로필 (기본값, 앱에서 수정 가능)

| 항목 | 값 |
|------|----|
| 성별 | 남성 |
| 출생 연도 | 2007 |
| 키 | 182 cm |
| 시작 체중 | 71.5 kg (BMI 약 21.6) |
| 언어 / 시간대 | 한국어 / Asia/Seoul |

나이는 `출생 연도`로 계산한다 (하드코딩 금지). 체중의 최신 값은 몸 앱의 기록이 기준이고, 프로필의 `startWeightKg`는 시작점이다.

---

## 2. 앱 목록

| appId | 이름 | 역할 (한 줄) | 색 토큰 |
|-------|------|-------------|---------|
| `body` | 몸 | 운동 루틴, 점진적 과부하, 식단·단백질, 체중/체성분 | `--app-body` |
| `knowledge` | 지식 | 독서, 학습 시간, 간격반복 카드, 오늘 배운 것, **자격증(입력·저장)** | `--app-knowledge` |
| `planner` | 일정 | 일정, 할 일, 우선순위, 주간 계획 | `--app-planner` |
| `money` | 돈 | 수입·지출, 예산, 저축 목표, 고정비/구독 | `--app-money` |
| `condition` | 컨디션·외모 | 수면, 수분, 컨디션 점수 + 스킨케어/그루밍 루틴, 자세, 진행 사진 | `--app-condition` |
| `journal` | 회고 | 하루 3줄 회고(잘한 것·못한 것·내일 고칠 것), 감정 점수 | `--app-journal` |
| `career` | 진로 | 1년·3년·5년 목표 → 분기 → 이번 달 할 일, 포트폴리오. 자격증은 knowledge 데이터를 **읽어서** 목표와 연결 | `--app-career` |
| `hub` | 허브 | 모든 앱의 일일 점수 통합, 레벨·연속 기록·칭호·경고·주간 리포트, 전체 백업 | `--app-hub` |

`appId`는 고정이다. 폴더 이름, 저장 키, URL 경로에 그대로 쓴다.

**자격증 데이터**는 knowledge가 소유한다: `lifeos:knowledge:certs`, 필드 `name, subject, issuer, status('preparing'|'acquired'), examDate, acquiredDate, expiresDate, grade, targetHours`. career는 `readItems('knowledge', 'certs')`로 읽기만 하고, 자격증 입력 화면을 따로 만들지 않는다 (입력은 지식 앱으로 링크).

---

## 3. 기술 스택

- **빌드 없는 정적 웹앱**: HTML + CSS + 바닐라 JavaScript(ES 모듈). 프레임워크·번들러·npm 런타임 의존성 없음.
  - 이유: 8개 세션이 같은 방식으로 만들고, 어디서든 그대로 호스팅되며, 오래 방치해도 깨지지 않게.
  - 차트가 꼭 필요하면 직접 SVG로 그린다. 외부 라이브러리가 정말 필요하면 사용자에게 먼저 묻는다.
- **PWA**: 각 앱은 `manifest.webmanifest` + `sw.js`(오프라인 캐시)를 가진다. 폰 홈 화면에 추가해 앱처럼 쓴다.
- **서버 없음**: 데이터는 전부 폰(브라우저)에 저장. 외부로 전송하지 않는다.
- 타입은 JSDoc으로 적는다 (공개 함수에 `@param`, `@returns`).

### 폴더 구조

```
life-os/
├── SPEC.md                 ← 이 문서
├── package.json            ← npm test (node --test)
├── index.html              ← 허브로 리다이렉트 (허브 세션이 작성)
├── shared/                 ← 공통 코드. 앱 세션은 수정 금지
│   ├── tokens.css          ← 디자인 토큰 + 기본 스타일
│   ├── store.js            ← 저장/조회/백업 헬퍼
│   ├── dom.js              ← 화면 헬퍼 h·s·mount·progressBar·showMessage·guard·downloadJson·confirmButton·appLinks
│   ├── format.js           ← 숫자 표기 formatWon(만원)·parseManInput·formatKg·formatMinutes
│   └── *.test.js
└── apps/
    └── <appId>/
        ├── index.html
        ├── app.js          ← 진입점 (화면 연결만)
        ├── logic/          ← 순수 함수 (점수 계산 등). DOM 접근 금지
        │   └── *.test.js
        ├── ui/             ← 화면 렌더링
        ├── style.css
        ├── manifest.webmanifest
        ├── sw.js
        └── icon.svg
```

- 각 앱 세션은 **자기 `apps/<appId>/` 폴더만** 만들고 수정한다.
- 공통 파일은 상대 경로로 불러온다: `../../shared/store.js`, `../../shared/dom.js`, `../../shared/format.js`, `../../shared/tokens.css`.
- **새 앱은 화면 헬퍼와 숫자 표기를 직접 만들지 말고 `shared/dom.js`·`shared/format.js`를 쓴다.** 이미 완성된 앱(planner·journal·money)의 자체 헬퍼는 그대로 둬도 된다.
- 파일 하나는 400줄 안팎, 최대 800줄. 함수는 50줄 이하.

---

## 4. 배포 규칙 (중요)

**모든 앱은 같은 origin(도메인) 아래 경로만 다르게 배포한다.**

```
https://<도메인>/life-os/apps/body/
https://<도메인>/life-os/apps/money/
...
```

같은 origin이어야 브라우저 저장소(localStorage, IndexedDB)를 공유하고, 허브가 다른 앱의 점수를 읽을 수 있다.
앱마다 다른 도메인에 올리면 허브가 동작하지 않는다. 호스팅은 GitHub Pages / Cloudflare Pages / Netlify 중 하나로 `life-os/` 폴더를 그대로 올린다.

- 서비스 워커 `scope`는 자기 앱 폴더(`./`)로 한정한다. 다른 앱 경로를 가로채지 않는다.
- 캐시 이름: `lifeos-<appId>-v<번호>`. 배포할 때마다 번호를 올리고, 오래된 자기 캐시만 지운다.

---

## 5. 데이터 규칙

### 5.1 반드시 `shared/store.js`를 통해 저장한다

```js
import { addItem, readItems, updateItem, removeItem, writeDaily, readDaily,
         readProfile, todayKey, exportData, importData,
         removeDaily, clearApp } from '../../shared/store.js';

addItem('body', 'workouts', { exercise: '스쿼트', sets: [{ kg: 80, reps: 5 }] });
const workouts = readItems('body', 'workouts');
```

- localStorage를 직접 만지지 않는다.
- 하루 기록을 전부 지웠으면 `removeDaily(appId, date)`로 그날 요약도 지운다 (0점으로 덮어쓰지 않는다).
- 설정의 "데이터 초기화"는 `clearApp(appId)`를 쓴다 (그 앱의 모든 키와 일일 요약 삭제, 프로필·다른 앱은 유지).
- 키 형식: `lifeos:<appId>:<collection>` (collection은 소문자 kebab-case, 예: `workouts`, `sleep-logs`).
- 모든 레코드에 자동으로 `id`, `date`(YYYY-MM-DD), `createdAt`, `updatedAt`이 붙는다. 날짜를 직접 지정하려면 `date`를 넘긴다.
- **불변성**: 기존 배열·객체를 수정하지 않는다. `store.js` 함수는 항상 새 배열을 돌려준다.
- **날짜**: 날짜 키는 항상 `todayKey()`로 만든다. `toISOString().slice(0,10)`은 한국 시간 오전 9시 전에 하루 전 날짜가 되므로 금지.
- 금액은 **원 단위 정수**, 무게는 kg(소수 1자리), 시간은 **분 단위 정수**로 저장한다. (화면 표기는 7.3, 저장 단위와 다를 수 있다.)

### 5.2 데이터 소유권

- 각 앱은 **자기 appId 키에만 쓴다**.
- 다른 앱 데이터는 **읽기만** 한다 (예: 회고 앱이 오늘의 운동/공부 요약을 보여주기, 일정 앱이 진로 앱의 이번 달 할 일을 보여주기).
- 허브는 모든 앱을 읽기만 하고, `hub` 키에 자기 상태(레벨, 칭호 등)만 쓴다.
- 프로필(`lifeos:profile`)은 `readProfile()` / `updateProfile()`로만 다룬다.

### 5.3 사진

localStorage는 약 5MB 한도라 사진을 넣으면 금방 찬다.

- 사진은 **IndexedDB** `lifeos-media` DB, object store 이름 `<appId>`에 Blob으로 저장한다.
- 저장 전에 긴 변 1080px, JPEG 품질 0.8로 줄인다.
- 레코드에는 사진의 IndexedDB 키만 넣는다 (`photoId`).
- 사진 백업은 별도 "사진 내보내기"(zip 또는 개별 파일)로 제공한다. JSON 백업에는 넣지 않는다.

### 5.4 스키마 변경

- 저장 구조를 바꿀 때는 기존 데이터를 읽어서 새 구조로 옮기는 마이그레이션 함수를 `logic/migrate.js`에 둔다.
- 사용자의 기존 기록을 절대 날리지 않는다.

---

## 6. 일일 점수 계약 (허브 연동)

허브가 모든 앱을 묶는 유일한 연결 고리다. **허브를 제외한 모든 앱은 반드시 지킨다.**

### 6.1 앱이 할 일

오늘 데이터가 바뀔 때마다 그날의 요약을 쓴다.

```js
writeDaily('body', todayKey(), {
  score: 82,                       // 0~100 정수 (범위 밖은 자동으로 잘림)
  metrics: { volumeKg: 12400, proteinG: 140, weightKg: 71.8 },  // 앱별 숫자
  note: '하체 데이, 스쿼트 PR',     // 선택. 허브에 한 줄로 표시
});
```

- 점수 계산은 `logic/score.js`의 순수 함수로 만들고 테스트한다.
- 과거 날짜를 수정하면 그 날짜의 요약도 다시 쓴다.
- 기록이 없는 날은 요약을 쓰지 않는다 → 허브에서 그 앱은 **0점**. 기록을 전부 지운 날은 `removeDaily`로 요약을 지운다.

### 6.2 앱별 점수 가이드 (초기값, 각 앱 세션이 세부 설계)

| 앱 | 가중치 | 100점의 기준 (예시) |
|----|-------:|--------------------|
| body | 25 | 계획된 운동 완료 + 단백질 목표(체중×1.6~2.2g) 달성 + 체중 기록. 계획된 휴식일은 회복 항목 완료 시 만점 가능 |
| knowledge | 25 | 일일 학습 목표 시간 + 복습 카드 0장 남김 + 오늘 배운 것 1개 이상 기록 |
| planner | 15 | 오늘 할 일 완료율 + 최우선 과제(MIT) 완료 여부 |
| condition | 15 | 수면 시간·취침 시각 목표 + 수분 + 아침/저녁 그루밍 루틴 완료 |
| money | 10 | 지출 기록 완료 + 일일 예산 이내 |
| journal | 5 | 3줄 회고 작성 |
| career | 5 | 이번 달 할 일 중 오늘 하나 이상 진척 |

가중치 합계 = 100. **가중치와 아래 하드코어 규칙은 허브가 적용하며, 앱은 자기 점수(0~100)만 책임진다.**

### 6.3 하드코어 규칙 (허브가 구현)

- **일일 총점** = Σ(앱 점수 × 가중치) / 100.
- **통과 기준 70점.** 70점 이상이면 연속 기록(스트릭) +1, 미만이면 스트릭 0으로 초기화.
- **경고**: 2일 연속 미달 → 노란 경고, 3일 연속 → 빨간 "경고 모드"(허브 첫 화면 전체가 경고 상태, 가장 점수가 낮은 앱을 지목).
- **XP·레벨**: 하루 XP = 일일 총점. 레벨 n에 필요한 누적 XP = `500 × n × (n + 1) / 2`. 
- **칭호**: 스트릭 7·30·100·365일, 앱별 만점 연속 등. 세부는 허브 세션이 설계.
- **하루 마감은 모든 앱 공통 23:59 (Asia/Seoul).** 23:59:59까지 기록하면 그날, 00:00부터는 다음 날로 친다. "마감 지남/지각" 판정도 이 시각 하나만 쓴다. 날짜는 항상 `todayKey()`로 계산한다.
- 이와 별개로, 21:00에 오늘 총점이 70 미만이면 알림(지원되는 경우).

---

## 7. 디자인 규칙

### 7.1 방향

**"다크 계기판 / 퍼포먼스 트래커"**. 운동 기록 장비나 계측기처럼 숫자가 주인공인 화면.
- 큰 숫자(점수, 무게, 시간)는 `--fs-2xl` + `.num`(고정폭 숫자)으로 강하게, 설명 문구는 작고 흐리게.
- 앱 고유색은 **포인트에만** 쓴다 (진행 바, 아이콘, 중요한 숫자). 배경을 칠하지 않는다.
- 상태 색은 의미대로만: 성공 `--success`, 주의 `--warning`, 실패·경고 `--danger`.
- 균일한 카드 격자 대신, 오늘의 핵심 지표 하나를 크게 두고 나머지를 위계 있게 배치한다.

### 7.2 공통 규칙

- 모든 앱은 `shared/tokens.css`를 **가장 먼저** 링크하고, 색·글꼴·간격·모서리는 토큰 변수만 쓴다 (헥스 코드 직접 사용 금지).
- 다크 모드 기본 (라이트 테마는 만들지 않는다).
- **모바일 우선**: 기준 폭 375~430px, 최대 폭 480px 가운데 정렬. 터치 영역 최소 44px.
- 하단 탭 바(최대 5개)로 화면 이동. 높이 `--tabbar-h`, iPhone 홈 바 영역(`safe-area-inset-bottom`) 확보.
- 모든 화면의 첫 줄: 앱 이름 + 오늘 날짜 + 오늘 점수.
- 애니메이션은 `transform`/`opacity`만, 200ms 안팎. `prefers-reduced-motion` 존중.
- 아이콘: 앱마다 `icon.svg` 하나 (앱 고유색 + 단색 심볼). 이모지를 아이콘 대신 쓰지 않는다.

### 7.3 문구

- UI 문구는 한국어, 짧고 단정한 반말 명령형 코치 톤. 예: "오늘 세트 남았다", "단백질 32g 부족".
- 숫자 표기: `1.24만원`, `71.8kg`, `1시간 25분`, `82점`.
  - **금액은 모든 앱에서 만원 단위로 보여주고 입력받는다** (`formatWon`, `parseManInput`). 12,400원 → `1.24만원`, 300,000원 → `30만원`. 저장과 `writeDaily` metrics는 계속 원 단위 정수.
  - 무게는 `formatKg`, 시간은 `formatMinutes`.
- 실패를 숨기지 않되 비난하지 않는다: 무엇이 부족한지 + 지금 할 수 있는 한 가지.

### 7.4 접근성

- 의미 있는 HTML 태그(`header`, `nav`, `main`, `button`, `label`) 사용. `div` 버튼 금지.
- 모든 입력에 `label`. 색만으로 상태를 전달하지 않는다 (텍스트/아이콘 병기).
- 키보드 포커스 표시 유지 (`:focus-visible`).

---

## 8. 모든 앱에 있어야 하는 것

1. **첫 실행 온보딩**: 프로필 확인(`readProfile`) + 이 앱의 목표 설정 (예: 몸 앱은 목표 체중·주당 운동 횟수).
2. **오늘 화면**: 오늘 해야 할 것, 오늘 점수, 빠른 기록 버튼 (기록 1건은 3탭 이내).
3. **기록/통계 화면**: 최근 7일·30일 추이 (SVG 차트).
4. **설정 화면**: 목표 수정, **이 앱 데이터 내보내기/가져오기**(`exportData(appId)` / `importData`), 데이터 초기화(2단계 확인: `confirmButton` + `clearApp`).
5. 다른 앱으로 가는 링크: 설정 화면 하단에 "Life OS 앱 목록" (허브 포함, `appLinks(appId)`).

---

## 9. 보안·개인정보

- 서버·분석 도구·광고·외부 API 없음. 기록은 기기 밖으로 나가지 않는다 (백업 파일은 사용자가 직접 저장).
- **예외 (planner만)**: 사용자가 설정에서 직접 연결한 경우에만 Google Calendar API와 통신한다.
  - 허용 주소: `https://www.googleapis.com`(API 호출), `https://accounts.google.com`(로그인 리디렉션). 그 밖의 외부 API는 planner도 금지.
  - planner의 CSP에만 `connect-src 'self' https://www.googleapis.com`을 추가한다. 다른 앱 CSP는 그대로.
  - 접근 토큰 같은 단기 자격 증명은 `sessionStorage`에만 둔다 (localStorage·백업 파일에 넣지 않는다). 연결 해제 시 즉시 삭제.
  - OAuth 클라이언트 ID는 공개값이라 코드에 둬도 되지만, 클라이언트 시크릿은 절대 넣지 않는다.
  - 새 외부 연동이 필요하면 이 예외처럼 SPEC에 먼저 추가한 뒤 구현한다.
- 외부 리소스는 Pretendard 웹폰트(CDN) 하나만 허용. 그 밖의 CDN 스크립트 금지.
- 사용자가 입력한 텍스트는 `textContent`로 넣는다. `innerHTML`에 사용자 입력을 넣지 않는다.
- **CSP에 `style-src 'unsafe-inline'`이 없으므로 HTML의 `style="..."` 속성과 `setAttribute('style', ...)`은 무시된다.** 막대 길이·위치처럼 값이 바뀌는 스타일은 `el.style.transform = ...`처럼 CSSOM으로 넣는다 (`progressBar`가 이 방식). 고정 스타일은 CSS 클래스로.
- `replaceChildren(null)`은 "null" 글자를 찍는다. 화면을 다시 그릴 때는 `mount()`를 쓴다.
- 각 `index.html`에 CSP meta 태그:
  ```html
  <meta http-equiv="Content-Security-Policy"
        content="default-src 'self'; style-src 'self' https://cdn.jsdelivr.net; font-src https://cdn.jsdelivr.net; img-src 'self' blob: data:; script-src 'self'; object-src 'none'; base-uri 'self'">
  ```
- 가져오기(import) 파일은 형식을 검사한 뒤에만 반영한다 (`importData`가 검사함). 앱 고유 데이터도 필드 타입을 검증한다.

---

## 10. 품질 기준

- `logic/`의 순수 함수(점수 계산, 통계, 마이그레이션, 입력 검증)는 **테스트 먼저 작성**, `node:test` 사용, 커버리지 80% 이상.
- 루트에서 `npm test` (= `node --test`)가 전부 통과해야 커밋한다.
- 브라우저 확인: Playwright로 390×844(iPhone) 화면에서 첫 실행 → 기록 1건 → 점수 반영까지 스모크 테스트를 돌리고 스크린샷을 확인한다.
- `console.log` 남기지 않는다 (오류는 `console.error` + 사용자에게 보이는 메시지).
- 저장 실패(용량 초과 등)는 반드시 화면에 알린다. 조용히 무시 금지.

---

## 11. 작업 방식 (세션 공통)

- 각 앱 세션은 자기 작업 브랜치에서 `life-os/apps/<appId>/`만 추가·수정한다. `shared/`, `SPEC.md`, 다른 앱 폴더는 건드리지 않는다.
- `shared/`에 기능이 더 필요하면 앱 폴더 안에 임시로 만들고, 사용자에게 "공통으로 올릴 후보"라고 알린다.
- 커밋 메시지: `feat(body): 운동 기록 화면 추가` 형식 (`feat|fix|refactor|docs|test|chore`).
- 기능 범위는 사용자와 대화로 정한다. 이 문서는 **어떻게 만들지**를 정하고, **무엇을 만들지**는 정하지 않는다.

### 새 앱 세션 시작 문구 (복사해서 사용)

```
life-os/SPEC.md를 먼저 끝까지 읽고 그 규칙을 그대로 따라.
너는 appId "<appId>" (<이름> 앱)을 만든다. 작업 범위는 life-os/apps/<appId>/ 폴더뿐이다.
shared/와 SPEC.md는 수정하지 마.
먼저 이 앱에 넣을 기능 후보를 제안하고, 나와 기능을 정한 다음에 만들어.
```

---

## 12. 변경 이력

| 날짜 | 내용 |
|------|------|
| 2026-12-15 | 자격증 소유권 knowledge, career는 읽기 전용(2), `confirmButton`·`appLinks` 추가(8) |
| 2026-12-13 | `shared/dom.js`·`shared/format.js` 추가, 금액 표기 만원 단위로 통일(7.3), CSP 인라인 스타일 주의(9), tokens.css에 `.progress`·`.message` |
| 2026-12-12 | 하루 마감 23:59 통일(6.3), planner Google Calendar 예외(9), `removeDaily`·`clearApp` 추가(5.1) |
| 2026-12-11 | 최초 작성: 8개 앱 구성, 데이터·점수·디자인·배포 규칙, `shared/store.js`, `shared/tokens.css` |
