@AGENTS.md

# MeePick

집에 있는 보드게임 소장 목록을 **인원별·테마별·카테고리별**로 훑고, 오늘 할 게임을 추천받는 태블릿 앱. 데이터 출처는 노션 데이터베이스이며 CSV로 내보내 임포트한다.

주 사용 환경은 **태블릿 가로**이며, 모바일에서도 레이아웃이 무너지지 않아야 한다.

카페 앱이 아니다 — 재고·대여·선반 위치 같은 운영 개념은 없다. 목록에 있는 게임은 전부 지금 집에 있다.

## 스택

- Expo SDK 57 / React Native 0.86 / React 19.2 / TypeScript 6.0
- expo-router (파일 기반 라우팅, 라우트 루트는 `src/app/`)
- Supabase (Postgres + RLS) — 설정은 [SUPABASE_SETUP.md](SUPABASE_SETUP.md)

## 실행

```bash
npm run web
```

Android 기기/에뮬레이터는 `npm run android`, 개발 서버만 띄우려면 `npm start`.

`.env`가 없으면 화면에 설정 안내 메시지가 뜬다. `SUPABASE_SETUP.md`를 따라 채우고 **개발 서버를 재시작**해야 반영된다.

## 폴더 규약

| 경로 | 용도 |
|------|------|
| `src/app/` | expo-router 라우트. **파일 경로가 곧 URL** (`src/app` 접두사와 `(group)`은 URL에서 제거됨) |
| `src/components/` | 공용 컴포넌트 |
| `src/constants/theme.ts` | 디자인 토큰 (`Colors`, `Spacing`, `Typography`, `Radius`, `TouchTarget`) |
| `src/hooks/` | 공용 훅. 파일명은 kebab-case (`use-breakpoint.ts`) |
| `src/features/games/` | `queries.ts`(조회) / `mappers.ts`(변환) / `recommend.ts`(필터·점수) / `hooks.ts`(화면 연결) |
| `src/features/plays/` | 플레이 세션 — 멤버·게임중·라운드 기록·통계(`stats.ts`). games와 같은 구조 |
| `src/features/community/` | 모임 — 회원(프로필·초대)·피드(글·좋아요·댓글)·일정. games와 같은 구조 |
| `src/app/+html.tsx`, `public/` | 웹 전용 HTML 셸과 PWA 매니페스트·아이콘·서비스 워커(`sw.js`). 네이티브 빌드와 무관 |
| `deploy/media-server.mjs` | 예전 NAS 사진 업로드 서버. 사진을 Supabase Storage로 옮긴 뒤로는 앱이 쓰지 않는다 |
| `scripts/migrate-nas-media.mjs` | NAS에 쌓인 사진을 Supabase Storage(`post-images/nas/`)로 옮긴다. `.env`의 `SUPABASE_SECRET_KEY` 필요 |
| `app.config.js`, `vercel.json` | Vercel 배포 — 짠허브 아래 `/meepick` 경로로 서빙한다(`MEEPICK_BASE_PATH`) |
| `src/lib/` | `supabase.ts`, `database.types.ts` |
| `supabase/migrations/` | SQL 마이그레이션 (누적. 기존 파일 수정 금지) |
| `supabase/seed.sql` | **자동 생성** — `node scripts/import-notion.mjs`로 다시 만든다. 직접 수정 금지 |
| `scripts/import-notion.mjs` | 노션 CSV → `seed.sql` + `setup_all.sql` 생성 (제목 기준 upsert) |
| `scripts/upload-images.mjs` | 표지 이미지 리사이즈 → Supabase Storage 업로드. `.env`의 `SUPABASE_SECRET_KEY` 필요 |
| `_workspace/` | 노션 원본과 하네스 산출물. 커밋하지 않으며 삭제하지도 않는다 |

`@/` 별칭은 `src/`를 가리킨다.

## 도메인 규칙

- **인원은 min/max가 아니라 집합이다.** 노션이 가능/추천/베스트 3단계로 관리하므로 그대로 보존한다. min/max로 압축하면 "4인 가능하지만 5인이 베스트"가 사라진다.
- `10인+`는 `10`으로 저장하고 `supports10Plus`로 상한 없음을 표현한다.
- **추천 점수 가중치는 스펙의 일부다.** `src/features/games/recommend.ts`의 숫자를 화면에서 임의로 바꾸지 않는다.
- **방치도(`lastPlayedAt`)가 추천의 핵심 가치**다. 소장 목록이 고정된 집에서는 "안 하던 것 발굴"이 조건 충족만큼 중요하다. 플레이 기록 동선이 없으면 이 점수가 무의미해진다.
- **`image_file`과 `image_path`는 다른 것이다.** 앞은 노션 원본 파일명(업로드 스크립트가 로컬 파일을 찾는 용도), 뒤는 Storage 객체 키(화면에 표시하는 용도). 한 칼럼으로 합치면 노션 재임포트가 업로드 경로를 덮어쓴다.
- **노션 임포트는 `title_ko` 기준 upsert다.** `last_played_at`·`image_path`·앱에서 추가한 게임은 갱신 대상에서 제외되어 보존된다.
- **플레이 세션 모델:** `members`(등록된 사람) + `plays`(한 판 — `ended_at` null이면 게임중). 라운드는 `plays.rounds` jsonb 배열 `{winnerIds, coop}` — 협동 승리는 전원이 winnerIds에, 협동 패배는 빈 배열. 종료는 반드시 `end_play` RPC로 — `last_played_at` 갱신까지 한 트랜잭션이다.
- **게임 화면 앞에 관문을 두지 않는다.** 들어오면 바로 게임 목록이 보이고, 인원은 '몇 명이서?' 숫자로 고른다. 함께하는 사람(오늘의 멤버)은 회원이 판을 시작할 때(게임 상세의 '사람 고르고 시작') 또는 '함께하는 사람' 버튼으로 고른다. 고른 인원수가 인원 필터 기본값이 되고, AsyncStorage로 새로고침을 넘긴다. 게임중이면 그 판의 멤버가 우선이다.
- **로그인 전에는 회원 전용 화면(피드·일정)을 탭에서 감춘다.** 모임 글·사진은 RLS로 회원만 읽으며, 이 잠금은 풀지 않는다. 로그인 전 폰 하단 바는 게임·위시·기록·전당·로그인, 회원은 게임·일정·피드·기록·프로필이다(`app-tabs.web.tsx`의 `TABS`). 예전 '목록'(`/explore`)은 게임 화면에 합쳐 리다이렉트만 남겼다.
- 자세한 필드·enum·알고리즘은 `boardgame-domain` 스킬과 [_workspace/01_spec_dataprofile.md](_workspace/01_spec_dataprofile.md) 참조.

## 제약

- **모킹 금지.** 하드코딩 배열로 화면을 통과시키지 않는다. 실제 노션 데이터를 Supabase에 넣고 쿼리로 읽는다.
- **데이터 접근은 `src/features/games/queries.ts`를 경유한다.** 화면에서 `supabase.from()`을 직접 호출하지 않는다.
- **snake_case(DB) ↔ camelCase(앱) 변환은 `mappers.ts` 한 곳에서만** 한다.
- **디자인 토큰만 사용한다.** 색·간격·폰트 크기를 화면 코드에 리터럴로 쓰지 않는다.
- **반응형 분기는 `useBreakpoint()`로만** 한다. 화면에서 `width > 900` 같은 숫자를 직접 쓰지 않는다.
- `any` / `@ts-ignore` / 강제 제네릭 캐스팅으로 타입 에러를 덮지 않는다.
- **조회는 공개, 쓰기는 로그인 뒤다.** 외부 공개(deploy/https.md)와 함께 anon 쓰기를 잠갔다(`20260821090000_auth_write_lock.sql`). 로그인은 **공용 계정 1개**(비밀번호 공유)이고 가입은 대시보드에서 꺼 뒀다 — 열면 anon 키로 누구나 authenticated가 되어 잠금이 무의미해진다. 쓰기 쿼리는 첫 줄에서 `requireAuth()`(src/lib/auth.ts)를 불러 조용한 실패(RLS에 막힌 update/delete는 에러 없이 0행 매칭)를 친절한 메시지로 바꾼다. 새 쓰기 쿼리를 만들면 반드시 같은 가드를 넣는다.
- **앱에서 올린 사진은 Supabase Storage의 `post-images` 버킷 `nas/` 폴더에 둔다.** 업로드는 `uploadPostImage`가 Storage로 직접 하고, DB에는 `nas/2026/08/<uuid>.webp` 형태의 경로만 들어간다. 접두사 이름은 한동안 NAS에 쌓았던 흔적이다 — DB에 적힌 경로를 바꾸지 않으려고 그대로 둔다. 접두사가 없는 옛 경로는 같은 버킷의 최상위를 가리킨다. 게임 표지(`games.image_path`) 중 노션에서 임포트한 것은 `game-images` 버킷에 있다. 무료 저장소는 1GB라 업로드 전 리사이즈(`shrink`)를 건너뛰지 않는다.
- **`SUPABASE_SECRET_KEY`에 `EXPO_PUBLIC_` 접두사를 붙이지 않는다.** 붙이는 순간 RLS를 우회하는 키가 앱 번들에 들어간다.
- Expo 57은 이전 버전과 API가 다르다. 코드 작성 전 https://docs.expo.dev/versions/v57.0.0/ 를 확인한다.
- **커밋 메시지 양식**: 깃이모지 제목(예: `🎨 참여 현황 UI 강화 + 로컬 환경 정비`) + 간단한 `- ` 불릿 본문. `feat:` 같은 접두사는 쓰지 않는다. 쉽고 직관적으로.

## 하네스

이 프로젝트의 기능 작업은 루트 `C:\Projects\SideProjects\CLAUDE.md`에 등록된 에이전트 팀(`meepick-build` 스킬)으로 처리한다.
