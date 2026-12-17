# 청약알리미 — AI Context Document

> **이 문서를 먼저 읽고, 코드베이스를 파악한 뒤 작업하세요.**
> 프로젝트 경로: `C:\dev\Vibe Coding\chungya-bot` (폴더 이름은 옛 이름 그대로다. 저장소 이름은 2026-12-11부터 Publicdata다)

---

## ① 목적 (Why)

**한 줄:** 내 조건 한번 입력하면, 전국 청약 중 나에게 맞는 것만 알아서 알려주는 서비스.

**이걸 왜 만드는가:**
- 청약 정보는 청약홈(applyhome.co.kr)에 다 있지만, **까먹고 / 매번 확인하기 귀찮고 / 내 조건에 맞는지 모름**
- 기존에 이걸 해주는 서비스가 토스 앱인토스에 없음
- 핵심 가치: **탐색/확인 노동을 없애는 것**. 유저는 조건만 한번 입력하면 끝.

---

## ② 현재 상태 (AS-IS)

### 2026-12-17 갱신: 화면 문구와 데이터에서 가운뎃점과 엠대시를 뺐고, 빌드가 이를 막는다 (브랜치 `claude/curation-261210`, 운영 반영 전)

- Shawn 지시(2026-12-17): "문체 원칙에 맞게 싹 다 고쳐. 앞으로 사이트를 만들 때도 저 원칙을 따라야해". 규칙의 정본은 claude-kit `0_원칙/문체_원칙_260930.md` 1절과 `0_원칙/디자인_원칙_261217.md`다.
- `npm run build` 앞에 `prebuild`로 `scripts/check-copy.mjs`가 돈다. 화면 코드나 `src/data/*.json`에 가운뎃점이나 엠대시가 들어가면 빌드가 실패한다. 공식 명칭과 정부24 원문 칸은 `copy-check.json`에서 뺀다. 목록 표시는 글자 "· " 대신 목록 요소로 만든다.
- 데이터를 다시 만드는 스크립트(`scripts/build-districts.py`, `scripts/build-gov24.py`)와 원천 조사표(personal-projects `1_프로젝트/공공_혜택/자료/지원제도_261210.json`)도 같이 고쳤다. 자세한 내용은 `CHANGELOG.md`의 2026-12-17 항목에 있다.

### 2026-12-16 갱신: 가장 중요한 것은 앱이 먼저 챙겨 주는 것이다 (브랜치 `claude/curation-261210`, 운영 반영 전)

- Shawn 지시(2026-12-16): "대부분의 사람들은 뭐가 있는지도 모르고, 그냥 알아서 해주길 바란다. 신청 시기가 오면 알려주고, 사전에 이런거 준비해야 한다고 알려주고, 이런 것들을 할 수 있는데 해보시겠어요?"가 가능해야 한다. 이것이 이 앱(AI 시스템)의 가장 중요한 기준이다.
- 만든 것: 제도의 일정과 준비물 데이터(`pastPeriods`, `nextNote`, `nextFrom`, `prepare`, 두 빌드 스크립트의 `SCHEDULE` 표), 챙길 일 목록(`src/lib/agenda.ts`), 첫 화면의 "지금 챙기면 좋은 것"(`src/components/AgendaSection.tsx`), 캘린더 파일(`src/lib/ics.ts`).
- 아직 없는 것: 사용자를 기억하는 서버, 알림 채널, 일정을 매일 갱신하는 예약 작업, 대부분 제도의 준비물. 앞의 둘은 Shawn의 답(Supabase 프로젝트, 채널, 처리방침 운영자 표기)이 있어야 만든다.
- 새 기능을 만들 때는 "사용자가 찾지 않아도 앱이 먼저 말하는가"로 판단한다.

### 2026-12-15 갱신: 대상을 대학생, 창업, 도전으로 좁히고 이름을 "청년 정책 큐레이터"로 바꿨다 (브랜치 `claude/curation-261210`, 운영 반영 전)

- Shawn 지시(2026-12-15): "더 샤프하게 깎아. 대학생들, 창업하는 애들, 도전하는 애들 대상으로 하는 걸로", 이름은 "청년 정책 큐레이터 정도로". 문서 맨 위의 "청약알리미"와 ①의 청약 설명은 옛 목적이다.
- 관심사 여섯 개는 없어졌고 갈래 셋(`student`, `startup`, `challenge`)이 그 자리를 맡는다. 갈래는 `src/lib/tracks.ts`가 분류(`need`)와 제도 id로 정한다. 프로필에는 `tracks`가 저장된다(옛 `interests`는 쓰지 않는다).
- 제도는 139개다(직접 조사 57, 정부24 44, 구청과 서울시 조사 38). 세 갈래에 드는 것은 대학생 20, 창업 26, 도전 26이고 나머지 73개는 "그 밖의 혜택"이다. 같은 날 밤에 서울시와 네 자치구의 청년 창업 제도 13건을 더했다(`scripts/build-districts.py`, 원문은 공공 혜택 단위의 `자료/aside_조사원문_261215_창업.md`).
- 정부24 44건 중 9건(창업기숙사, 해외와 일자리 3건, 대학생 4건, 햇살론유스)은 공식 누리집과 대조하지 못해 "확인 필요"까지만 판정한다. 창업 제도 11건은 2026-12-15 밤에 대조해 고쳤다.
- 아래 2026-12-14 갱신의 "제도는 107개"와 2026-12-11 갱신의 "관심사 여섯 개"는 이 항목으로 바뀌었다. 자세한 내용은 `CHANGELOG.md`의 2026-12-15 항목에 있다.

### 2026-12-14 갱신: 정부24 25건을 공식 누리집과 대조하고 강남·서초·송파 구청 제도 25개를 더했다 (브랜치 `claude/curation-261210`, 운영 반영 전)

- 제도는 107개다. 직접 조사 57개(`programs.json` 61개에서 관악구 3건과 `p60`을 화면에서 뺌), 정부24 25개(`programs-gov24.json`), 구청 조사 25개(`programs-districts.json`). 자치구는 31개(강남 12, 서초 10, 송파 7, 마포 2)다.
- 정부24 25건 중 24건은 공식 누리집과 대조해 고쳤고(`officialAt`), 직접 조사한 제도와 같이 판정한다. 대조하지 못한 1건(햇살론유스)만 "확인 필요"까지 판정한다.
- 구청 조사 제도는 `scripts/build-districts.py`가 만든다. 조사 원문은 personal-projects `1_프로젝트/공공_혜택/자료/aside_조사원문_261214_강남.md`, `_서초.md`, `_송파.md`다.
- 데이터를 다시 만드는 법: `python -X utf8 scripts/build-gov24.py`(정부24 API, 키는 `.env.local`), `python -X utf8 scripts/build-districts.py <자료 폴더>`, `python -X utf8 scripts/build-programs.py <지원제도_261210.json>`, `python -X utf8 scripts/check-stories.py`(사례 검사).
- 아래 2026-12-11 갱신 (2)의 "제도는 83개", "정부24 제도는 확인 필요까지만 판정"은 이 항목으로 바뀌었다. 자세한 내용은 `CHANGELOG.md`의 2026-12-14 항목에 있다.

### 2026-12-11 갱신 (2): 청약 중심에서 청년 혜택 큐레이션으로 바꿨다 (브랜치 `claude/curation-261210`, 운영 반영 전)

- Shawn 지시(2026-12-11): "청약 말고 청년에게 맞는 것들을 큐레이션 하는 식으로 앱을 바꿔줘." 첫 화면에서 다른 청년이 받는 혜택을 구체적으로 보여 주고, 관심사를 묻고, 그 관심사의 혜택을 보여 주고, 정보를 받으면서 맞는 데이터를 전하는 것이 목표다. 원문 전체는 `CHANGELOG.md`에 있다.
- 첫 화면 흐름: 사례 카드(예시) → 관심사 여섯 개 → 고른 관심사의 사례 → 조건 질문 하나씩 → 지금까지 고른 혜택. 열 단계 온보딩은 없앴다.
- 제도는 83개다. 공식 누리집을 직접 읽어 정리한 주거 제도 58개(`programs.json` 61개에서 관악구 3건을 화면에서 뺌)와 정부24 API에서 가져온 청년 제도 25개(`programs-gov24.json`)다.
- 답하지 않은 조건은 추측하지 않는다(판정 "미정"). 정부24 제도는 "확인 필요"까지만 판정한다.
- 사례 카드는 실제 인물이 아니라 제도 조건과 금액으로 만든 예시다. 실제 사례로 바꾸려면 출처가 있는 사례나 이용자 데이터가 필요하고, Shawn의 결정을 기다린다.
- 청약 목록(`/subscriptions`)은 남아 있고 하단 탭에서는 뺐다.
- 아래 ③~⑩과 "다음 작업"은 2026-03 청약 앱 때 쓴 내용이라 지금 방향과 다르다. 지금 구조는 이 항목과 `CHANGELOG.md`의 2026-12-11 항목을 따른다.
- 데이터를 다시 만드는 법: `python -X utf8 scripts/build-gov24.py`(정부24 API, 키는 `.env.local`), `python -X utf8 scripts/check-stories.py`(사례 검사).

### 2026-12-11 갱신: 프로젝트 이름을 Publicdata로 바꿨다

- Shawn 지시(2026-12-11): "Chungya-bot 이거 이름을 Publicdata 이거로 바꿔".
- GitHub 저장소는 `RoHumanist/Publicdata`다(옛 주소 `RoHumanist/chungya-bot`은 GitHub가 새 주소로 넘겨 준다). GitHub에 연결된 Vercel 프로젝트는 `publicdata`다(옛 이름 `chungya-bot-dgqy`). `package.json`의 name도 `publicdata`다.
- 바꾸지 않은 것: 운영 주소(https://chungya-bot-dgqy.vercel.app/), 화면에 보이는 서비스 이름 "청약알리미", 로컬 폴더 이름, `granite.config.ts`의 appName, 옛 Vercel 프로젝트 `chungya-bot`, claude-kit의 단위 ID `chungya-bot`. 이유는 `CHANGELOG.md`의 2026-12-11 항목에 있다.
- 아래 날짜별 기록에 나오는 `chungya-bot-dgqy`는 지금의 `publicdata` 프로젝트다.
- 대상 "청년"은 청년기본법 기준(19세 이상 34세 이하)이다. Shawn이 2026-12-11에 확인했다("청년 기본법 맞아 ㅇㅇ"). 제도마다 나이 기준이 다르면 그 제도의 기준을 따른다.

### 2026-12-09 갱신

- 고친 판을 main에 합쳐 운영에 배포했다. 운영 주소는 https://chungya-bot-dgqy.vercel.app/ 이고 실제 공고를 내보낸다(2026-12-09 확인, 23건).
- 예시 데이터가 나오던 원인은 Vercel 프로젝트가 두 개였기 때문이다. GitHub에 연결된 쪽은 `chungya-bot-dgqy`이고, 여기에 API 키가 없었다. 2026-12-09에 넣었다.
- `chungya-bot` 프로젝트(chungya-bot.vercel.app)는 옛 판이며 push를 받지 않는다. 이 PC의 `.vercel/project.json`이 이 프로젝트를 가리키니 주의한다.

### 2026-12-08 갱신 (2026-12-09에 main 반영)

아래 "2026-03-27 기준" 내용 중 실제와 달랐던 것과 이번에 고친 것이다. 자세한 내용은 `CHANGELOG.md`에 있다.

- **운영 사이트는 예시 데이터를 내보내고 있었다.** 2026-12-08에 `https://chungya-bot-dgqy.vercel.app/api/subscriptions`를 호출하니 예시 8건이 왔다. 로컬에서는 같은 코드가 실제 데이터를 받았다. 원인은 위 2026-12-09 갱신에 있다.
- **데이터 범위**: 수도권만 → 전국. 공고 5종과 주택형 5종을 최신순으로 한 번씩 받는다(호출 10회, 1시간 캐시).
- **목록에 남기는 기준**: 접수가 끝나지 않은 공고만 남긴다(한국 시간 기준). 2026-12-08에 23건이었다.
- **유형 분류를 실제 구분 코드로 고쳤다.** 이전에는 민영 아파트가 전부 "공공분양"으로, 무순위와 공공지원민간임대가 "민간분양"으로 분류되었다. 유형에 "무순위", "민간임대"를 추가했다.
- **분양가와 면적**: 주택형 API의 전용면적과 최고 공급금액을 쓴다. 특별공급 유형은 주택형별 세대수가 있는 것만 표시한다(추정하지 않는다).
- **상세 화면**: 예시 데이터가 아니라 실제 공고를 보여 준다. 아래 버튼은 청약홈의 해당 공고 페이지로 간다.
- **API 키가 없을 때**: 개발 환경에서만 예시 데이터를 보여 주고 "예시 데이터" 표시를 붙인다. 운영에서는 503을 돌려준다.
- **행복주택, 국민임대, 장기전세, 청년 주택은 이 API에 없다.** LH와 SH 공고를 따로 붙여야 한다(미착수).
- **자격 조건과 전략 문구는 공고문을 읽은 값이 아니다.** 유형별 기본값이고 출처를 확인하지 않았다. 화면에 "정확한 자격은 청약홈 공고문에서 확인하세요"를 붙였다.
- GitHub 저장소는 2026-11-18부터 보관 상태였고 2026-12-09에 Shawn이 해제했다.

### 2026-03-27 기준

### 완성된 기능
- **온보딩**: 토스 스타일 스텝별 UI (나이 → 혼인 → 주택 → 통장 → 소득 → 관심유형 → 지역)
- **조건 매칭 피드**: 유저 프로필 기반 필터링, 지원가능/불가능 판별
- **청약 상세 페이지**: 분양가, 일정(D-day + 상태뱃지), 자격조건, **유형별 전략 가이드** ("이렇게 넣으세요!"), **청약홈 신청 링크**
- **청약 목록**: 필터 칩 (전체/지원가능/민간/공공/청년/신혼/행복주택/오피스텔)
- **설정 페이지**: 조건 수정, 전국 지역 선택 (서울→구, 경기→시 자동 펼침)
- **DevTools**: 개발환경에서만 보이는 초기화/디버그 버튼 (빨간 D 버튼)

### 데이터 — 실데이터 연동 완료!
- **공공데이터포털 API 키 발급 완료** → `.env.local` + Vercel 환경변수에 설정됨
- API: 한국부동산원_청약홈 분양정보 조회 서비스 (전국 2,685건+)
- 5개 엔드포인트 병렬 호출: APT, 도시형, 잔여, 민간임대, 오피스텔
- 기간 지난 청약은 자동 필터링
- API 키 없으면 mock 데이터로 자동 폴백

### 배포
- **Vercel**: https://chungya-bot-dgqy.vercel.app/ (GitHub push 시 자동 배포)
- **GitHub**: https://github.com/RoHumanist/Publicdata (2026-12-11에 chungya-bot에서 이름을 바꿨다)

### 디버깅 완료
- UX 감사: 온보딩 깜빡임, 뒤로가기, 저장버튼 겹침 등 6개 크리티컬 수정
- 보안 감사: XSS/인젝션 없음 확인. rate limiting 미적용 (마이너)

### 블로커
- **사업자 등록**: 토스 SDK 접근에 필요 → 아직 미등록
- **토스 SDK** (`@apps-in-toss/web-framework`): 사업자 등록 후 접근 가능
- **푸시 알림**: 토스 SDK 필요

### 알려진 마이너 이슈
- 숫자 입력에 음수/0 허용 (클램핑 없음)
- 저장 안 하고 나가면 경고 없음
- 상세페이지가 mock ID 기반 — 실데이터 ID와 매칭 안 됨 (수정 필요)
- API rate limiting 없음

---

## ③ 목표 상태 (TO-BE)

**MVP (1차) — 거의 완성:**
> 유저가 조건 입력 → 맞는 청약 피드 → 상세 확인 → 청약홈에서 바로 신청

**남은 것:**
- 상세페이지 실데이터 연동 (현재 mock만 봄)
- 토스 SDK → `.ait` 번들 → 앱인토스 출시

**2차 (수요 확인 후):**
- 시세차익 계산 (국토부 실거래가 API)
- 경쟁률 표시 (청약접수 경쟁률 조회 API)
- 푸시 알림 (새 청약, 마감 임박, 발표일)
- 커뮤니티/분위기 정보

---

## ④ 구조 (Structure)

### 기술 스택
- **프론트**: Next.js 15 (App Router) + Tailwind CSS + SWR
- **배포**: Vercel (GitHub 연동, push 시 자동 배포)
- **데이터**: 공공데이터포털 API → Next.js API Route → SWR → 클라이언트
- **상태**: React Context (ProfileProvider) + localStorage
- **타겟**: 토스 앱인토스 WebView (현재는 웹으로 운영)

### 디렉토리 구조
```
src/
├── app/
│   ├── page.tsx              # 홈 (온보딩 or 매칭 피드)
│   ├── providers.tsx         # Context Provider 래퍼
│   ├── layout.tsx            # 루트 레이아웃 + DevTools
│   ├── globals.css           # Tailwind + 토스 컬러 변수
│   ├── subscriptions/
│   │   ├── page.tsx          # 전체 목록 (필터 칩)
│   │   └── [id]/page.tsx     # 상세 (일정, 조건, 전략, 신청버튼)
│   ├── settings/page.tsx     # 내 조건 수정
│   └── api/subscriptions/route.ts  # API Route (mock ↔ 실데이터 전환점)
├── components/
│   ├── Onboarding.tsx        # 스텝별 온보딩 (8스텝)
│   ├── MatchedFeed.tsx       # 조건 매칭된 피드
│   ├── SubscriptionCard.tsx  # 청약 카드 컴포넌트
│   ├── ProfileForm.tsx       # 조건 수정 폼 (전국 지역 선택 포함)
│   ├── BottomNav.tsx         # 하단 네비게이션 (홈/청약/내조건)
│   ├── LoadingFeed.tsx       # 스켈레톤 로딩
│   └── DevTools.tsx          # 개발용 도구 (production에서 숨김)
├── lib/
│   ├── filter-context.tsx    # ProfileProvider (전역 상태 + localStorage)
│   ├── match.ts              # 매칭 로직 (순수 함수)
│   ├── api-client.ts         # 공공데이터 API 호출 (5개 엔드포인트 병렬)
│   ├── transform.ts          # API 응답 → Subscription 타입 변환
│   ├── mock-data.ts          # 테스트용 mock 데이터 (4건)
│   ├── use-subscriptions.ts  # SWR 훅 (캐싱, 에러 처리)
│   └── format.ts             # 가격/면적/날짜/D-day 포맷
└── types/
    └── subscription.ts       # 타입 정의 + DEFAULT_PROFILE
```

### 데이터 흐름
```
[공공데이터 API 5개 엔드포인트]
    → api/subscriptions/route.ts (서버)
    → transform.ts (API 응답 → Subscription[])
    → 기간 만료 건 필터링
    → JSON 응답
        ↓
[SWR (use-subscriptions.ts)] → Subscription[] (클라이언트 캐싱)
        ↓
[ProfileProvider] → UserProfile (localStorage)
        ↓
[match.ts] → MatchResult[] { sub, eligible, reasons[] }
        ↓
MatchedFeed / 목록 / 상세 렌더링
```

### 핵심 타입 (`types/subscription.ts`)
- `SubscriptionType`: 8종 (민간분양, 공공분양, 신혼희망타운, 청년특별공급, 행복주택, 국민임대, 장기전세, 오피스텔)
- `Subscription`: 청약 정보 (이름, 유형, 지역, 주소, 세대수, units[], schedule, conditions, specialTypes[])
- `UserProfile`: 유저 조건 (나이, 혼인, 주택상태, 통장, 소득, 자산, 관심지역[], 관심유형[])
- `MatchResult`: { sub, eligible, reasons[] }

---

## ⑤ 규칙 (Rules)

### 매칭 로직 (`match.ts`)
- 지역: `["__ALL__"]` = 전국, `[]` = 미선택(전체와 동일), `["서울 강남구"]` = 특정 지역
- 유형: `[]` = 전체, `["민간분양"]` = 선택한 것만
- 자격: 무주택/세대주/나이/소득/자산/통장 조건 하나라도 안 맞으면 `reasons`에 추가
- `eligible = reasons.length === 0`

### 지역 선택
- 서울/경기/인천은 하위 지역(구/시) 선택 가능 — 클릭하면 자동 펼침
- 나머지 광역시도는 시·도 단위 토글
- "전국 전체" = `["__ALL__"]`, 해제하면 `[]`

### API 전환
- `PUBLIC_DATA_API_KEY` 환경변수 있으면 → 실데이터
- 없으면 → mock 데이터 자동 폴백
- 전환점: `src/app/api/subscriptions/route.ts`

### 개발 규칙
- `npm run dev`로 로컬 실행 (포트 3000 또는 3001)
- `git push`하면 Vercel 자동 배포
- DevTools (빨간 D 버튼)는 `NODE_ENV === "development"`에서만 표시
- 과도한 기능 추가 금지 — MVP 집중

---

## ⑥ 역할 분담

- **Shawn (사람)**: 제품 방향, 앱인토스 등록, API 키 관리, QA
- **AI**: 코드 작성/수정, 디버깅, 빌드/배포
- **같이**: UI/UX 판단, 기능 우선순위

---

## ⑦ 예시 (유저 플로우)

**신규:** 앱 진입 → 온보딩 8스텝 → "청약 보러가기" → 매칭 피드 → 카드 클릭 → 상세 (전략 가이드 + 일정) → "청약홈에서 신청하기"

**기존:** 앱 진입 → 바로 매칭 피드 → 상세 → 신청. 조건 바뀌면 "내 조건" 탭에서 수정.

---

## ⑧ 제약/주의사항

- 과도한 기능 추가 금지 — MVP는 "맞는 청약 필터링 + 전략 + 신청 연결"
- 사업자 등록 없으면 토스 출시 불가 — 웹 버전으로 먼저 운영
- TDS(토스 디자인 시스템) 적용 필수 — 앱인토스 검수 기준
- API 호출 제한 — 공공데이터포털 일 1,000건
- localStorage에 소득/자산 저장됨 — 암호화 없음, 현재 허용 범위
- `.env.local`에 API 키 있음 — 커밋하면 안 됨 (.gitignore에 포함)

---

## ⑨ 피드백 기준

- 유저가 3분 안에 온보딩 끝내고 피드를 볼 수 있는가?
- 내 조건에 안 맞는 청약이 피드에 뜨는가? → 버그
- 청약 상세에서 "넣어야겠다" 판단 가능한 정보가 충분한가?
- 청약홈까지 2탭 이내로 갈 수 있는가?

---

## ⑩ 우선순위 기준

1. **유저 가치 직결** → 매칭 정확도, 전략, 신청 연결
2. **블로커 해소** → 사업자 등록, 토스 SDK
3. **UX 개선** → 디자인, 로딩, 에러 처리
4. **추가 기능** → 시세차익, 경쟁률, 커뮤니티 (수요 확인 후)

원칙: **"지금 유저한테 가치 있는 것"** 먼저.

---

## 다음 작업 (Next Steps)

### 즉시 가능
1. **상세페이지 실데이터 연동** — 현재 `[id]/page.tsx`가 `MOCK_SUBSCRIPTIONS`에서 find 하므로 실데이터 ID와 안 맞음. SWR 캐시 또는 API에서 개별 조회하도록 수정 필요.
2. **숫자 입력 클램핑** — 나이(0~120), 소득/자산(0~), 통장기간(0~600) 등
3. **저장 안 하고 페이지 이동 시 경고** — `beforeunload` 또는 라우트 변경 감지

### 사업자 등록 후
4. **토스 SDK 설치** → `npm install @apps-in-toss/web-framework` → `npx ait init` → `granite.config.ts` 설정
5. **TDS 설치** → `npm install @toss/tds-mobile` (검수 필수)
6. **Next.js static export** → `output: 'export'` (`.ait` 번들에 필요할 수 있음)
7. **`.ait` 빌드** → `npx granite build` → 콘솔 업로드 → 검토 요청

### 2차 기능
8. 경쟁률 API 연동 (공공데이터포털 2번 API)
9. 푸시 알림 (토스 SDK Bedrock 메시지)
10. 시세차익 계산 (국토부 실거래가 API)
