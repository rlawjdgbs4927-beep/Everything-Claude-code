# Claude Code를 팀 개발자처럼 쓰는 법
## ECC(Everything Claude Code) 한국어 실전 가이드 v1.0

> 이 문서는 오픈소스 플러그인 ECC(MIT 라이선스, 원작자 Affaan Mustafa, github.com/affaan-m/ECC)를 한국어로 정리한 **비공식** 가이드입니다. ECC 프로젝트나 Anthropic과 관계가 없습니다. 기준 버전은 ECC 2.2.3입니다.

---

## 0. 이 가이드가 해결하는 문제

Claude Code를 처음 쓰면 보통 이런 일이 생깁니다.

- 테스트 없이 코드를 잔뜩 만들어 놓고, 나중에 어디가 깨졌는지 모른다.
- 매번 "보안 신경 써줘", "함수 작게 나눠줘"를 다시 말해야 한다.
- 세션이 끝나면 맥락이 사라져서 처음부터 다시 설명한다.
- 기능이 수백 개라는 플러그인을 설치했는데 뭘 써야 할지 모른다.

ECC는 71개 에이전트, 314개 스킬, 98개 명령어, 규칙(rules), 훅(hooks)을 한 번에 넣어 주는 플러그인입니다. 문제는 양이 너무 많다는 것입니다. 이 가이드는 **실제로 매일 쓰게 되는 20%만** 골라서, 설치부터 하루 작업 흐름까지 한국어로 정리했습니다.

---

## 1. 5분 설치

### 준비물
- Claude Code (유료 요금제 필요)
- Node.js 18 이상

### 설치 순서

Claude Code 안에서 설정 마법사를 쓰는 것이 가장 쉽습니다. 플러그인을 마켓플레이스에서 설치한 뒤 다음을 실행합니다.

```bash
# 1) 현재 상태 확인 (아무것도 바꾸지 않음)
claude plugin list --json
claude plugin marketplace list --json

# 2) 미리보기 (dry-run): 범위와 훅 강도를 정해서 확인만
npx --yes --package ecc-universal ecc setup --mode claude-plugin \
  --scope user --hooks standard --dry-run --json

# 3) 확인되면 실제 적용
npx --yes --package ecc-universal ecc setup --mode claude-plugin \
  --scope user --hooks standard --yes --json

# 4) 검증: ecc@ecc 항목이 하나만 활성화돼 있어야 정상
claude plugin list --json
```

설치 후 Claude Code에서 `/reload-plugins`를 실행하거나 재시작합니다.

### 두 가지 선택지, 이렇게 고르세요

**설치 범위 (`--scope`)**

| 값 | 의미 | 추천 대상 |
|---|---|---|
| `user` | 내 모든 프로젝트에 적용 | 혼자 개발하는 사람 (기본 추천) |
| `project` | 저장소 설정으로 팀과 공유 | 팀 전체가 같은 규칙을 쓰고 싶을 때 |
| `local` | 이 프로젝트에서 나만 | 회사 저장소에서 조용히 시험해 볼 때 |

**훅 강도 (`--hooks`)**

| 값 | 의미 |
|---|---|
| `off` | 스킬·명령어만 쓰고 자동 검사는 끔 |
| `minimal` | 가장 가벼운 안전 장치만 |
| `standard` | 품질과 속도의 균형 (처음엔 이것) |
| `strict` | 가장 엄격한 검사와 알림 |

> 팁: 처음부터 `strict`로 시작하면 알림이 많아 지칩니다. `standard`로 2주 써 보고 올리세요.

### 설치가 실패할 때
- `agents: Invalid input` 같은 모호한 오류: plugin.json을 직접 수정했다면 되돌리세요. 플러그인 검증기는 `agents` 필드를 허용하지 않고, 구성 요소 필드는 배열이어야 하며, `version` 필드가 필요합니다.
- ECC가 여러 범위에 중복 설치됨: 아무거나 지우지 말고 `claude plugin list --json` 결과를 보고 하나만 남기세요.
- 사내 게이트웨이를 쓰는 경우: ECC는 전송 설정을 건드리지 않습니다. `ANTHROPIC_BASE_URL` 등 Claude Code 자체 설정으로 연결하면 그대로 동작합니다.

---

## 2. ECC의 구조를 1분 만에 이해하기

| 구성 요소 | 비유 | 하는 일 |
|---|---|---|
| **규칙 (rules)** | 회사 개발 규정집 | 항상 지켜야 할 기준. 예: 테스트 커버리지 80%, 비밀키 하드코딩 금지 |
| **스킬 (skills)** | 업무 매뉴얼 | 특정 작업의 상세한 방법. 예: TDD 진행법, 보안 체크리스트 |
| **에이전트 (agents)** | 전문가 동료 | 역할이 정해진 하위 AI. 예: 코드 리뷰어, 보안 검토자 |
| **명령어 (commands)** | 단축 버튼 | `/plan`, `/code-review`처럼 바로 부르는 진입점 |
| **훅 (hooks)** | 자동 감시 장치 | 도구 실행 전후에 자동으로 검사·포맷팅 |

핵심 한 줄: **규칙은 "무엇을", 스킬은 "어떻게"** 입니다. 언어별 규칙이 공통 규칙과 충돌하면 언어별 규칙이 이깁니다 (CSS 우선순위와 같은 원리).

---

## 3. 매일 쓰는 명령어 10개

| 명령어 | 언제 | 한 줄 설명 |
|---|---|---|
| `/plan` | 기능 시작 전 | 요구사항 정리, 위험 평가, 단계별 계획. **승인 전에는 코드를 건드리지 않음** |
| `/tdd-workflow` 스킬 | 구현할 때 | 실패하는 테스트 먼저 → 최소 구현 → 리팩터링 |
| `/code-review` | 커밋 전 | 커밋 안 한 변경사항이나 PR 번호를 넣으면 리뷰 |
| `/security-scan` | 주기적으로 | Claude Code 설정 자체의 보안 점검 |
| `/build-fix` | 빌드 깨졌을 때 | 빌드 시스템을 감지해서 오류를 최소 수정으로 해결 |
| `/test-coverage` | 기능 마무리 | 커버리지 분석, 빠진 테스트 찾기 |
| `/save-session` | 퇴근 전 | 현재 작업 상태를 `~/.claude/session-data/`에 저장 |
| `/resume-session` | 출근 후 | 마지막 세션 파일을 불러와 이어서 작업 |
| `/refactor-clean` | 정리할 때 | 안 쓰는 코드를 안전하게 찾아 제거 |
| `/ecc-guide` | 막힐 때 | ECC 자체에 대해 질문 (전체 에이전트 목록 포함) |

언어별 명령어도 있습니다: `/python-review`, `/go-test`, `/react-review`, `/rust-build`, `/kotlin-review` 등. 내 언어 이름 + review/test/build 조합을 기억하면 됩니다.

---

## 4. 하루 작업 흐름 (실전 시나리오)

예시: "회원가입 API에 이메일 인증 추가"

**① 계획 — `/plan 회원가입 시 이메일 인증 추가`**
Claude가 요구사항을 다시 정리하고 위험 요소(토큰 만료, 재전송 남용 등)와 단계를 제시합니다. 여기서 틀린 가정을 고치는 것이 나중에 코드를 고치는 것보다 10배 쌉니다. 확인 후 승인합니다.

**② 테스트 먼저**
"TDD로 진행해줘"라고 하면 tdd-guide 에이전트 방식대로 실패하는 테스트를 먼저 씁니다.
- 인증 토큰이 없으면 가입이 완료되지 않는다
- 만료된 토큰은 거부된다
- 같은 이메일로 재전송은 1분에 1회로 제한된다

테스트가 **실패하는 것을 먼저 확인**한 뒤 구현합니다.

**③ 구현 → 테스트 통과 → 리팩터링**

**④ 리뷰 — `/code-review`**
code-reviewer가 함수 길이(50줄 이하), 중첩 깊이(4단계 이하), 에러 처리, 하드코딩을 확인합니다. 인증 코드이므로 security-reviewer 검토도 요청하세요.

| 등급 | 의미 | 조치 |
|---|---|---|
| CRITICAL | 보안 취약점, 데이터 손실 위험 | 반드시 고치고 머지 |
| HIGH | 버그, 큰 품질 문제 | 머지 전 수정 권장 |
| MEDIUM | 유지보수 문제 | 가능하면 수정 |
| LOW | 스타일 | 선택 |

**⑤ 커밋**
ECC 규칙은 Conventional Commits 형식을 씁니다.
```
feat: 회원가입 이메일 인증 추가

- 인증 토큰 24시간 만료
- 재전송 1분 1회 제한
```
타입: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`

**⑥ 퇴근 — `/save-session`**, 다음 날 **`/resume-session`**

---

## 5. 꼭 알아야 할 규칙 5가지

ECC를 쓰면 Claude가 아래 기준을 기본으로 따릅니다. 알고 있으면 Claude의 행동이 이해됩니다.

1. **불변성**: 기존 객체를 고치지 않고 새 객체를 반환한다.
2. **작은 파일**: 보통 200~400줄, 800줄이 상한. 함수는 50줄 이하.
3. **테스트 커버리지 80%**: 단위·통합·E2E 테스트 모두.
4. **비밀키 하드코딩 금지**: 환경 변수나 시크릿 매니저를 쓰고, 시작할 때 필요한 키가 있는지 검사.
5. **입력은 경계에서 검증**: 사용자 입력, 외부 API 응답, 파일 내용을 믿지 않는다.

> 규칙이 내 프로젝트와 안 맞으면 지우지 말고 덮어쓰세요. 예를 들어 Go 프로젝트에서는 포인터 리시버로 구조체를 수정하는 것이 관용적이므로 `golang/` 규칙이 공통 불변성 규칙보다 우선합니다.

---

## 6. 언어별 규칙 설치

필요한 언어만 골라 넣습니다.

```bash
./install.sh typescript python
```

수동으로 넣을 때는 **폴더째 복사**해야 합니다. `/*`로 펼쳐서 복사하면 같은 이름의 파일(예: `coding-style.md`)이 서로 덮어써서 규칙이 망가집니다.

```bash
mkdir -p ~/.claude/rules/ecc
cp -r rules/common ~/.claude/rules/ecc/
cp -r rules/typescript ~/.claude/rules/ecc/
```

지원 언어: typescript, angular, vue, nuxt, python, golang, web, react-native, swift, php, ruby, arkts

---

## 7. 에이전트 활용 요령

자주 쓰는 에이전트만 기억하세요.

| 상황 | 에이전트 |
|---|---|
| 복잡한 기능, 큰 리팩터링 | planner |
| 설계 결정 | architect |
| 새 기능, 버그 수정 | tdd-guide |
| 코드 작성 직후 | code-reviewer |
| 인증·결제·사용자 데이터 | security-reviewer |
| 빌드 실패 | build-error-resolver (언어별: go-, rust-, kotlin- 등) |
| 느린 코드 | performance-optimizer |
| 처음 보는 코드베이스 | code-explorer |

**병렬로 맡기기**: 서로 독립적인 일은 한 번에 요청하세요.
> "보안 리뷰, 성능 리뷰, 타입 검사를 에이전트 3개로 병렬로 돌려줘"

**주의**: 하위 에이전트를 많이 쓸수록 토큰 비용이 늘어납니다. 작은 수정에는 에이전트 없이 직접 시키는 게 낫습니다.

---

## 8. 비용 아끼는 법

- 단순 반복 작업, 가벼운 하위 작업: 작은 모델
- 일반 개발: 중간 모델
- 아키텍처 결정, 깊은 분석: 가장 큰 모델
- `/model-route` 명령어로 작업별 추천 모델을 물어볼 수 있습니다.
- `/cost-report`로 사용량을 확인하세요.
- 컨텍스트 창의 마지막 20% 구간에서는 큰 리팩터링을 시작하지 마세요. 단일 파일 수정이나 문서 작업은 괜찮습니다.

---

## 9. 자주 묻는 질문

**Q. 314개 스킬을 다 알아야 하나요?**
아니요. 스킬은 상황에 맞으면 Claude가 알아서 불러옵니다. 이 가이드의 3장 명령어만 알아도 충분합니다.

**Q. 훅 때문에 너무 느리거나 시끄러워요.**
`--hooks minimal`로 다시 설정하거나 `off`로 끄세요. 스킬과 명령어는 그대로 쓸 수 있습니다.

**Q. 회사 저장소에 넣어도 되나요?**
ECC는 MIT 라이선스입니다. 다만 팀 규칙과 충돌할 수 있으니 `--scope local`로 먼저 혼자 시험해 보세요.

**Q. 커밋에 Co-Authored-By가 안 붙어요.**
ECC 설치 시 `includeCoAuthoredBy`가 false로 설정됩니다. 붙이고 싶으면 `~/.claude/settings.json`에서 true로 바꾸세요.

**Q. 예전 명령어(`commands/`)와 스킬(`skills/`)이 겹쳐요.**
ECC는 스킬 중심으로 옮겨가는 중이고, commands는 호환용으로 남아 있습니다. 같은 기능이면 스킬 쪽을 쓰세요.

---

## 부록 A. 한 장 요약 (모니터 옆에 붙여 두세요)

```
시작     /plan "기능 설명"         → 계획 승인 전엔 코드 X
구현     "TDD로 해줘"              → 실패 테스트 → 구현 → 리팩터
검토     /code-review             → CRITICAL은 무조건 수정
보안     인증/결제면 security-reviewer
빌드     /build-fix
마무리   /test-coverage            → 80% 이상
커밋     feat: / fix: / refactor:
퇴근     /save-session  ↔  출근 /resume-session
막힘     /ecc-guide
```

## 부록 B. CLAUDE.md 시작 템플릿

프로젝트 루트에 `CLAUDE.md`로 저장하고 내 상황에 맞게 고치세요.

```markdown
# 프로젝트 개요
- 무엇을 하는 서비스인지 한두 줄
- 기술 스택: (예: Next.js 15, PostgreSQL, Prisma)

# 명령어
- 개발 서버: npm run dev
- 테스트: npm test
- 린트: npm run lint

# 규칙
- 새 기능은 /plan으로 계획부터, 승인 후 구현
- 테스트 먼저 작성 (TDD)
- 커밋 전 /code-review
- 비밀키는 .env에만, 절대 커밋하지 않음

# 하지 말 것
- main 브랜치에 직접 푸시
- 마이그레이션 파일 수정 (새로 만들 것)
```

---

*v1.0 · ECC 2.2.3 기준 · 이 가이드는 ECC 공식 문서가 아닙니다. 구매자에게는 ECC 메이저 업데이트 시 개정판을 무료로 보내 드립니다.*
