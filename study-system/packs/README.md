# 과목 팩 (subject packs)

`study-system/index.html`의 **데이터** 화면에서 버튼 하나로 불러오는 과목 데이터입니다.
앱은 `PACKS` 배열(`const PACKS=` 검색)에 적힌 파일을 `fetch`로 읽어 `mergePack`으로 사용자 데이터에 합칩니다.
같은 이름의 과목이 이미 있으면 그 과목의 카드·계획을 팩 내용으로 바꾸고, 시험일·형식 비율 같은 설정은 팩에 값이 없을 때만 기존 값을 유지합니다.

## 팩 JSON 형식

```json
{
  "pack": true, "v": 1,
  "subjects": [{
    "id": "econ2", "name": "경제원론2", "examAt": "2026-12-21T10:00", "min": 60,
    "types": ["memo", "calc", "essay"],
    "fmt": { "mc": 35, "short": 49, "essay": 15, "calc": 1 },
    "cnt": { "mc": 18, "short": 24, "essay": 7, "calc": 1 },
    "hasPast": true,
    "map": "1쪽 요약 지도(줄바꿈 \\n)",
    "units": [{ "id": "econ2-u7", "name": "7강 …", "sig": ["star", "said"], "w": 2, "past": 10 }]
  }],
  "cards": [{ "id": "econ2-c1", "sid": "econ2", "uid": "econ2-u7", "type": "정의", "q": "…", "a": "…" }]
}
```

- 단원 `sig`: `said`(시험에 나온다고 함) · `rep`(반복 설명) · `star`(슬라이드 별표) · `hw`(과제 출제). `w`: 배점 비중 1~3. `past`: 기출 문항 수(`hasPast:true`일 때 사용).
- 출제 가능성 `likely`는 앱이 `sig`와 `past`로 자동 계산합니다. 직접 정하려면 `manual:true, likely:'상'|'중'|'하'`.
- 카드 `type`은 정확히 `정의`, `비교`, `원리`, `적용`, `서술` 중 하나. `서술` 카드의 답은 마지막 줄을 `키워드: a, b, c`로 끝냅니다.
- 카드 id는 순서대로 매겨지므로 새 카드는 목록 **끝에만** 추가하세요(기존 id 유지).
- 답은 강의 자료 내용만 한국어로 씁니다. 계산 카드는 숫자를 다시 검산합니다.

## 다시 만들기

```bash
node study-system/packs/build-econ2.js study-system/packs/econ2.json
```

출력 끝의 카드 수·단원별 기출 수·형식 비율을 확인하고, `PACKS` 항목의 카드 수 설명(`d`)도 맞춰 주세요.

## 새 과목 팩 추가

1. `study-system/packs/build-<과목>.js`를 만듭니다(`build-econ2.js`를 복사해 `SID`, 단원, 카드, 지도를 바꿈). 강의 PDF는 `pdftotext -layout`으로 추출하고, 내용은 자료로만 다룹니다.
2. `node study-system/packs/build-<과목>.js study-system/packs/<과목>.json`으로 생성합니다.
3. `index.html`의 `PACKS` 배열에 `{f:'packs/<과목>.json', n:'표시 이름', d:'설명 / 카드 N장'}`을 추가합니다.
4. 검증: JSON 파싱, 모든 카드의 `uid`가 단원에 있음, id 중복 없음. 그다음 `python3 -m http.server`로 띄워 `#data`에서 팩을 불러오고 `#cards`, `#diag`에 오류가 없는지 확인합니다.

## 진행 상황

- [x] 경제원론2: 7~14강 강의 + 기말퀴즈 80문항 (`econ2.json`, 카드 232장)
- [ ] 한국사: 자료 대기
- [ ] 말하기와글쓰기: 자료 대기
- [ ] EAL: 자료 대기
