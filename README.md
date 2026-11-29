# StoryVoice 웹 · M3.1 (녹음 → 받아쓰기 → 8장 그림책 → 짧은 영상 + 인트로·처음 안내)

휴대폰 브라우저용 정적 웹앱. 빌드 없이 이 폴더를 HTTPS로 올리면 동작합니다. 서버 없음, 운영자 키 없음.

## M1 · 녹음 + 받아쓰기
- 녹음: `getUserMedia` + `MediaRecorder`(3분 상한), 음량 막대, 다시 듣기, 음성 파일 올리기
- 무료: 기기 안 Whisper(transformers.js, `onnx-community/whisper-base|small`), Web Speech 실시간(앱에서는 꺼짐)
- 무료 내 키: Groq `whisper-large-v3-turbo` / `whisper-large-v3` (verbose_json, 구간 시간) — 무료 등급 하루 28,800초
- 유료 내 키: OpenAI `whisper-1`, xAI `grok-voice-transcribe-2.0`

## M2 · 그림책 (`story.js`, `imagegen.js`, `book.js`, `books.js`)
- 장면 나누기: Groq `openai/gpt-oss-120b`(JSON: 장면 글·영어 그림 설명·옷 변화·주인공 설명). 키가 없으면 규칙 기반(문장 분리 + 글자 수 균형 묶기, 동적 계획법). 부모가 장면 글·그림 설명·옷을 고칠 수 있음
- 그림: FLUX.2 [klein] 4B(Apache-2.0)를 Black Forest Labs의 Hugging Face 공개 데모(ZeroGPU)로 호출. 부모의 무료 HF 토큰을 `x-hf-authorization`으로 보내 그 계정의 무료 GPU 시간 사용. Gradio 큐 API(`/gradio_api/queue/join` + SSE)
  - 주인공 기준 그림 1장 → 부모 승인 → 8장 모두 기준 그림(512px)을 image 1로 넣어 같은 캐릭터 유지
  - 옷이 바뀌는 장면은 "같은 얼굴·털색, 이번엔 ○○만 입음, 기준 그림의 옷·장화는 그리지 않음"으로 프롬프트를 바꿈(잠옷 장면 등)
  - 사용량 초과면 75초 기다렸다 최대 3번 자동 재시도, 그래도 실패하면 그 장면만 ‘실패’ 표시 + 다시 시도. 자리 채움 그림이나 예전 그림으로 대신하지 않음
- 보기: 좌우로 넘기기, 쪽마다 그 장면의 낭독 구간 재생, 자동 넘기기. 구간은 받아쓰기 시간 정보로 계산(없으면 글자 수 비율)
- 저장: IndexedDB `storyvoice-books`(그림 webp + 낭독 WAV) → 인터넷 없이 다시 열림
- 아이 모드: 완성된 책 보기만, 나가려면 부모 PIN

## M3 · 짧은 영상 (`movie.js`, `mp4-muxer.mjs` MIT)
- 보기 화면의 ‘영상’ → 세로 720×1280, 30fps. 장면마다 천천히 확대·이동(켄 번스), 장면 사이 0.7초 교차 전환, 장면 글 자막(끄기 가능), 소리는 저장된 낭독 그대로라 장면 구간과 맞음
- 1순위: WebCodecs(H.264 + AAC, AAC가 없으면 Opus) + mp4-muxer → MP4. 실시간보다 빠름(데스크톱 Chrome에서 50초 영상 약 20초)
- 2순위: MediaRecorder(캔버스 + 오디오 실시간 녹화) → 브라우저가 되면 MP4, 아니면 WebM
- 만든 영상은 그 책과 함께 IndexedDB에 저장 → 아이 모드에서도 ‘영상 보기’로 볼 수 있음(만들기·공유는 부모만)
- 저장·공유: 웹은 공유 창(Web Share) 또는 내려받기, 앱(APK)은 `@capacitor/filesystem`으로 캐시에 쓰고 `@capacitor/share`로 안드로이드 공유 창

로컬 실행: `python3 -m http.server 8787` 후 `http://localhost:8787`. 반드시 최상위 창에서 열기(iframe 안에서는 마이크가 막힘).

## M3.1 · 첫인상 다듬기 (`intro.css`, `intro.js`, `welcome.js`, `sample.js`)
- 인트로(`intro.js` + `intro.css`, 첫 그림이 그려지기 전에 실행): 수채 번짐 → 책이 펼쳐짐 → 목소리 물결 → `StoryVoice`(글자를 그림 선으로 바꾼 로고, 외부 글꼴 없음) → 한 줄 소개. 낮/밤 두 가지. 첫 실행 ~2.9초, 이후 ~1.5초, 화면을 누르면 건너뜀, `prefers-reduced-motion`이면 정지 화면 0.9초. 소리 없음.
- 처음 안내(`welcome.js`, `localStorage sv-onb-v1`): 3장(읽어 주기 → 그림책·영상 → 누가 쓰나요: 부모/아이)을 옆으로 넘김, 건너뛰기 가능, 한 번만 보임. 부모 설정에서 ‘처음 안내/인트로 다시 보기’.
- 홈: 시간대별 인사말, 큰 ‘새 동화 읽어 주기’ 버튼, ‘내 책장’(책이 없으면 샘플 그림책을 크게), 은은한 배경 번짐·별빛, 눌림/전환 작은 움직임.
- 샘플 그림책(`sample.js`, `sample/`): 앱 안에 든 읽기 전용 책(저장소에는 글자 파일만 올릴 수 있어 그림·낭독을 base64 `.b64`로 둠). 그림은 앱이 무료 AI로 그린 것, 낭독은 합성 음성, 이야기는 직접 쓴 창작.
- 안드로이드: 시작 화면(아이콘 애니메이션, 낮/밤 색)과 이어지도록 웹이 첫 장면을 그리면 `SVNative.ready()`를 호출해 시작 화면을 걷음.

## M4 · 부모 전용 보상형 광고 (`ads.js`) — 앱(APK)에서만
- 웹(PWA)은 **광고도, 하루 한도도 없음**: 앱이 아니면 `ads-config.js`를 아예 요청하지 않고 `ads.js`는 아무 일도 안 함.
- 앱에서 ‘오늘의 무료 그림책’(기본 2권)을 다 쓰고 새 책의 주인공 그리기를 시작하려 하면, **부모 화면에서만** ‘광고 보고 한 권 더’ 안내가 뜸. 부모가 직접 눌러야 광고를 불러오며(미리 불러오지 않음), 끝까지 보면 오늘 1권이 늘어남(하루 최대 3번). 날짜가 바뀌면 카운터 초기화(`localStorage sv-ads-v1`).
- **아이 모드에서는 어떤 경우에도** 광고 UI·광고 요청 없음(`#dlgAd`, `#adStatus`는 `body.child`에서 숨김 + `ads.js`가 아이 모드면 거부).
- 새 책 한 권은 ‘주인공 그리기’를 처음 시작할 때 한 번만 셈. 한 장도 못 그리고 실패하면 돌려줌.
- 나중의 ‘광고 제거’ 구매용 훅: `localStorage sv-ads-removed="1"` 또는 `svAds.setAdsRemoved(true)` → 광고 안내·한도 모두 꺼짐(구매 기능 자체는 아직 없음).

## M5 · 세 단계 요금제 (`tiers.config.js`, `entitlement.js`, `billing.js`, `plans.js`, `pdf.js`)
- **한 곳에서 관리**: 가격·한도는 `tiers.config.js` 하나(무료 하루 2권·광고 +1권·하루 광고 3번, 광고 제거 월 2,900원/연 29,000원·하루 1권·월 15권·다시 그리기 책당 2번/하루 3번, Pro 월 6,900원/연 69,000원·하루 2권·월 30권·다시 그리기 책당 3번/하루 5번). 기준은 기획 페이지 7장.
- `entitlement.js`: `free / adfree / pro`, 하루·월·다시 그리기 카운터(이 기기 `localStorage`, 날짜·달이 바뀌면 자동 초기화). `ads.js`의 `adsRemoved()`는 유료 요금제이면 true → 광고 끝.
- 한도를 넘으면(광고 제거·Pro): Hugging Face 키가 연결돼 있으면 광고 없이 이어서 만들 수 있고(한도에는 안 셈), 없으면 ‘내 키 연결하기 / 요금제 보기’ 안내(내일·다음 달에 다시 채워짐). 광고는 절대 나오지 않음.
- 요금제 화면(`plans.js`)은 부모 PIN 뒤에서만 열림(그림책 카드의 ‘요금제’ 버튼, 부모 설정 안 링크). 아이 모드에서는 보이지도, 열리지도 않음.
- **결제는 아직 없음**: `billing.js`의 ‘테스트 결제’(앱) / ‘데모 결제’(웹) 스위치가 이 기기에서 요금제만 바꿈. `tiers.config.js`의 `testPurchase`를 false로 하면 스위치가 사라짐. Google Play 결제 어댑터는 자리만 있음(`playAdapter`, TODO 순서 적어 둠).
- **운영자가 대신 그려 주는 생성은 아직 없음**(서버 없음): 광고 제거·Pro도 지금은 저장된 내 키 또는 무료 Hugging Face 사용량으로 그림.
- 영상: 무료는 오른쪽 아래에 작은 ‘StoryVoice’ 표시, 광고 제거·Pro는 없음. Pro는 그림책 보기 화면에서 PDF 저장(표지+장면 그림·글, `pdf.js` + jsPDF 4.2.1 MIT, `vendor/`).
- 클라우드 동기화·가족 공유는 ‘준비 중’ 표시만 있고 기능은 없음.
