# Honk Town: 다음 세션 인수인계

사용자에게는 **한국어로** 설명합니다. 영상 속 대사와 메타데이터는 영어권 시청자용이라 영어로 씁니다.

## 지금까지 만든 것 (브랜치 `claude/sharp-lamport-ncuz6d`, `output/` 폴더)

| 파일 | 내용 |
|---|---|
| `honk-town-ep1-2m30s.mp4` | EP1 완성본 (1080×1920, 2:30, 4막 구성) |
| `honk-town-ep1.en.srt`, `honk-town-ep1-upload.md`, `honk-town-ep1-cover.jpg` | EP1 영어 자막, 업로드 키트(제목·설명·태그·설정), 썸네일 후보 |
| `honk-town-ep2-2m30s.mp4` | EP2 "Who Stole the Horns?" 완성본 (1080×1920, 2:30). 점수 Grandma 2 : Bob 1 |
| `honk-town-ep2.en.srt`, `honk-town-ep2-upload.md`, `honk-town-ep2-cover.jpg` | EP2 영어 자막, 업로드 키트, 썸네일 후보 |
| `honk-town-ep3-2m30s.mp4` | EP3 "The Snoring Ban" 완성본 (1080×1920, 2:30). 점수 Grandma 4 : Bob 2, 마지막에 TO BE CONTINUED |
| `honk-town-ep3.en.srt`, `honk-town-ep3-upload.md`, `honk-town-ep3-cover.jpg` | EP3 영어 자막, 업로드 키트, 썸네일 후보 |
| `honk-town-ep4-2m20s.mp4` | EP4 "The Great Escape" 완성본 (1080×1920, 2:20). 점수 Grandma 5 : Bob 3, TO BE CONTINUED |
| `honk-town-ep4.en.srt`, `honk-town-ep4-upload.md`, `honk-town-ep4-cover.jpg` | EP4 영어 자막, 업로드 키트, 썸네일 후보 |
| `honk-town-ep5-2m20s.mp4` | EP5 "The Birthday" 완성본 (1080×1920, 2:20). 점수 Grandma 6 : Bob 4, TO BE CONTINUED |
| `honk-town-ep5.en.srt`, `honk-town-ep5-upload.md`, `honk-town-ep5-cover.jpg` | EP5 영어 자막, 업로드 키트, 썸네일 후보 |
| `honk-town-30s.mp4`, `honk-town-upload.md`, `honk-town-30s.en.srt` | 이전 30초 버전과 업로드 키트 (참고용) |
| `channel/` | 채널 이름 "Honk Town", 800×800 프로필 사진, 채널 설명 |
| `honk-town-src/` | 영상 제작 코드 전체 |

## 사용자가 지금까지 요청한 것

1. 보내준 참고 영상(로블록스풍 블록 캐릭터 + 단어별 자막 + 내레이션 쇼츠)과 최대한 비슷하게 만들기
2. 더 로블록스처럼 만들기: R6 비율, 둥근 머리, 플라스틱 질감, 돌기 바닥 → 반영 완료
3. 팔이 몸에서 떨어지는 문제 → 어깨 관절을 몸통 가장자리로 옮겨 해결
4. 쇼츠용 제목·태그와 영어권 노출 설정 조사 → 업로드 키트에 정리
5. 2분 30초 분량, 채널 이름, 프로필 사진 → 완료
6. "roblox" 단어는 제목과 태그에 넣지 않음: 로블록스로 만든 영상이 아니라서 오해 소지 메타데이터 정책과 상표 문제가 있음
7. 실존 게임(로블록스 등)의 캐릭터, 로고, 이름은 그대로 복제하지 않고 오리지널 캐릭터만 사용

## 제작 파이프라인 (`output/honk-town-src/`)

- 3D 장면: three.js. `public/index.html`이 장면을 조립하고, `window.renderFrame(t)`가 t초의 프레임을 JPEG로 반환합니다.
  - `chars.js`: 캐릭터(R6 비율, 어깨 관절), 자전거, 나팔, 차, 그물, 덤불
  - `world.js`: 마을, 침실, 경찰서, 감옥, 하늘, 조명
  - `faces.js`: 표정 텍스처 (neutral, smug, sleep, shock, happy, calm, angry, confused, deadpan, determined)
  - `shotkit.js`: 카메라, 자전거 타기 등 공용 헬퍼
  - `shots_a.js`(1–2막), `shots_b.js`(3–4막): 장면 목록. 각 장면은 `{ to, sky, run(lt, d) }` 형태
  - `shots.js`는 30초 버전용 예전 장면 목록 (지금은 쓰지 않음)
  - 자막, 만화풍 텍스트, 딱지 카드, 점수판은 2D 오버레이로 그립니다
- 렌더: `render.mjs`가 Playwright 헤드리스 Chromium(swiftshader)으로 프레임을 뽑아 ffmpeg로 인코딩합니다. 1080×1920 기준 프레임당 약 0.65초 걸립니다.
- 음성: `tts.py`(edge-tts, 단어별 타이밍 포함) → `gen_tts.py` → `build_audio90.py`가 대사 배치, 효과음, 배경음악을 합쳐 `public/timeline.json`과 `audio/v90/mix.wav`를 만듭니다.
  - edge-tts는 프록시 CA를 쓰도록 `certifi.where`를 `/root/.ccr/ca-bundle.crt`로 바꿔 둡니다 (`tts.py`에 이미 반영).
- 대본: `audio/v90/script.json`. "N"은 내레이터(GuyNeural), "G"는 할머니(JennyNeural).

## 회차 구조 (EP2부터)

- 회차별 파일: 대본 `audio/epN/script.json`, 오디오 빌드 `build_audio_epN.py`(효과음·간격 설정, `build_audio90.py`의 합성 함수 재사용), 타임라인 `public/timeline_epN.json`, 장면 `public/shots_epNa.js`·`shots_epNb.js`(각각 `export default function(tl, A)`)
- `index.html?ep=N`으로 회차를 고릅니다. `render.mjs`는 환경변수 `EP=N`을 넘깁니다 (기본값 1 = EP1, 기존 파일 그대로). 렌더를 두 개 동시에 돌릴 때는 `PORT=8766`처럼 포트를 바꾸세요. 일부 구간만 다시 렌더하려면 `START=초 TOTAL=초`로 범위를 주고, ffmpeg `trim`+`concat`으로 끼워 넣습니다.
- EP2에서 추가된 것: 고무오리 `makeDuck()`, 경찰복 밥·할머니(`bobCop`, `grandmaCop`), 두 번째 나팔 `bHorn`, 밤 하늘 `night`. 소품을 손에 쥐게 할 때는 팔에 `add`하고, 매 프레임 `resetActors`가 장면으로 되돌립니다.
- EP3에서 추가된 것: 딱지 카드에 이름·사유 지정(`overlays.ticket = { name, why: [...] }`), `ride(..., rider)`로 밥 말고 다른 캐릭터도 자전거 타기, 코골이 대사는 TTS 대신 효과음(`build_audio_ep3.py`의 `SNORE_LINE`).
- EP4에서 추가된 것: 감옥 쇠창살을 통째로 넘어뜨릴 수 있게 그룹으로 묶음(`A.jail.userData.bars`, 아래쪽 모서리가 축), 여러 줄을 효과음으로 바꾸는 `SFX_LINES`. EP4는 길이가 140초라 렌더할 때 `TOTAL=140`.
- EP5에서 추가된 것: 케이크 `makeCake()`, 마을 사람용 나팔 6개 `A.townHorns`, 마을 사람 전체 배치 `makeCrowd()`(`shots_ep5a.js`), 나팔 멜로디(`build_audio_ep5.py`의 `SONG`, 음표 시각은 `timeline_ep5.json`의 `song`에 저장해 장면이 박자에 맞춰 나팔을 누름). EP5도 `TOTAL=140`.
- EP3~EP5는 아래 EP2 명령에서 숫자만 바꾸면 됩니다.
- EP2 다시 만들기:
  ```bash
  python3 gen_tts.py ep2 && python3 build_audio_ep2.py
  EP=2 PW_PATH=$PW node render.mjs stills stills_ep2 mid 0.4
  EP=2 TOTAL=150 PW_PATH=$PW node render.mjs video ep2_noaudio.mp4 30 1   # 약 30분
  ffmpeg -i ep2_noaudio.mp4 -i audio/ep2/mix.wav -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart ../honk-town-ep2-2m30s.mp4
  ```

## 다시 만드는 법

```bash
cd output/honk-town-src
npm install                      # three, 폰트
pip install edge-tts numpy pillow
python3 gen_tts.py               # 대사 음성 + 단어 타이밍 생성
python3 build_audio90.py         # timeline.json + audio/v90/mix.wav
PW=$(node -e "console.log(require.resolve('playwright'))")
PW_PATH=$PW node render.mjs stills stills mid 0.4                     # 장면별 미리보기
TOTAL=150 PW_PATH=$PW node render.mjs video video_noaudio.mp4 30 1    # 전체 렌더 (~50분, 백그라운드 실행)
ffmpeg -i video_noaudio.mp4 -i audio/v90/mix.wav -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out.mp4
PW_PATH=$PW node avatar.mjs avatar.png                                 # 프로필 사진
```

- 대본을 바꾸면 `build_audio90.py`의 `N_LINES`, `HONKS`, `GAPS`, `TOTAL`과 효과음 위치(`L(n)` 참조)도 함께 맞춰야 합니다.
- 장면은 대사 번호 `L(n)`, 단어 시각 `W(n, k)`, 대사 끝 `E(n)` 기준으로 잘립니다.

## 다음에 할 만한 일

- EP6 대본과 제작 (점수판 6–4에서 시작. 밥과 할머니는 감옥에서 케이크를 먹으며 화해한 분위기, 쇠창살은 쓰러진 채, 경관은 우체부)
- 30초 버전과 2:30 버전 업로드 후 성과 비교
- 채널 배너 이미지 (2560×1440, 안전 영역 1546×423)
