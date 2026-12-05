import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * 웹 전용 HTML 셸 (expo-router).
 * PWA 매니페스트를 연결해 태블릿/폰 홈 화면에 "앱처럼" 설치할 수 있게 한다 —
 * 주소창 없는 전체화면(standalone)으로 뜬다. 네이티브 빌드에는 영향이 없다.
 */
/** 하위 경로(`/meepick`)에 올린 배포에서는 그 경로, 최상위 배포에서는 빈 문자열. */
const BASE_PATH = process.env.EXPO_BASE_URL ?? '';

/**
 * 링크 미리보기(OG)에 넣는 주소. 미리보기를 긁어 가는 쪽은 상대 주소를 못 읽어서 전체 주소가 필요하다.
 * 미픽은 짠허브 아래 `/meepick`으로 열리므로 그 주소를 대표 주소로 쓴다.
 */
const SITE_URL = 'https://zzanzzan.vercel.app/meepick';
const SITE_TITLE = '미픽 — 오늘 뭐 할지 골라주는 보드게임 기록';
const SITE_DESCRIPTION = '보드게임 소장 목록에서 인원·시간에 맞는 게임을 추천받고, 플레이 기록을 남겨요.';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ko">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <title>MeePick</title>
        <meta name="description" content="집 보드게임 소장 목록 — 오늘 뭐 할지 골라주는 앱" />
        {/* 외부 공개용 — 링크를 아는 사람만 보면 되고 검색엔진에 실릴 이유는 없다. */}
        <meta name="robots" content="noindex" />

        {/* 카카오톡 등에 링크를 공유했을 때 뜨는 미리보기 */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="미픽" />
        <meta property="og:locale" content="ko_KR" />
        <meta property="og:title" content={SITE_TITLE} />
        <meta property="og:description" content={SITE_DESCRIPTION} />
        <meta property="og:url" content={SITE_URL} />
        <meta property="og:image" content={`${SITE_URL}/og.png`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={SITE_TITLE} />
        <meta name="twitter:card" content="summary_large_image" />

        <link rel="manifest" href={`${BASE_PATH}/manifest.json`} />
        {/* 팔레트와 동일한 값 — src/constants/theme.ts의 background */}
        <meta name="theme-color" content="#F5F2EC" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#1B1B1B" media="(prefers-color-scheme: dark)" />

        {/* iOS 홈 화면 추가 */}
        <link rel="apple-touch-icon" href={`${BASE_PATH}/icon-192.png`} />
        {/* 표준 이름과 iOS 옛 이름을 함께 둔다 — 사파리가 아직 옛 이름을 본다. */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="MeePick" />

        {/* 글꼴 — 화면 전체가 Pretendard 하나를 쓴다. 짠허브의 다른 서비스와 같다. */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />

        {/* 화면이 그려지기 전에 바탕 테마를 정한다 — 고른 값(zzan.theme)이 없으면 기기 설정. 이후에는 use-color-scheme.web.ts가 맞춘다. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var v=null;try{v=localStorage.getItem("zzan.theme")}catch(e){}document.documentElement.dataset.theme=v==="light"||v==="dark"?v:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"})()`,
          }}
        />
        <ScrollViewStyleReset />
        {/* 1) 배경을 팔레트와 맞춘다 — 흰 body가 비치는 것 방지.
            2) 문서 스크롤을 잠근다 — 스크롤은 목록(FlatList) 안에서만 일어나야 한다.
               페이지가 함께 스크롤되면 상단바가 밀려 올라가고, 모바일 주소창 수축과
               겹쳐 하단에 여분 영역이 생긴다. 100dvh는 주소창 변동까지 따라가는 높이다. */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root { background-color: #F5F2EC; }
              html { color-scheme: light; }
              html[data-theme="dark"] { color-scheme: dark; }
              html[data-theme="dark"], html[data-theme="dark"] body, html[data-theme="dark"] #root { background-color: #1B1B1B; }
              /* react-native-web은 글자마다 시스템 글꼴 클래스를 붙인다. 글꼴을 따로 지정하지 않은 글자만 Pretendard로 바꾼다. */
              html body [class*="css-text-"]:not([class*="r-fontFamily-"]),
              html body input, html body textarea {
                font-family: "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
              }
              html { height: 100%; }
              body {
                height: 100%;
                height: 100dvh;
                margin: 0;
                overflow: hidden;
                overscroll-behavior: none;
              }
              #root { height: 100%; overflow: hidden; }
              /* 스크롤바를 감춘다 — 스크롤은 그대로 되고 막대만 사라진다.
                 태블릿·폰에는 원래 없는 요소라, 데스크탑에서만 보이면 목록 폭이
                 화면마다 달라지고 카드 격자가 어긋난다. 모바일 앱처럼 보이게 하는 데도 방해된다. */
              * { scrollbar-width: none; -ms-overflow-style: none; }
              *::-webkit-scrollbar { width: 0; height: 0; display: none; }
              /* 태블릿 가로(≥1024px — use-breakpoint의 expanded와 같은 기준)는 전체를 10% 키운다.
                 11인치를 팔 길이 거리에서 보는 보정. 토큰(Typography 등)이 정적 StyleSheet에
                 박혀 있어 런타임 분기가 안 되므로 웹 셸에서 zoom으로 일괄 확대한다.
                 폰은 미디어 쿼리 밖이라 그대로이고, 네이티브 빌드와도 무관하다.
                 브레이크포인트 판정은 창 너비(zoom 무관)라 어긋나지 않고, 그리드 컬럼은
                 컨테이너 실측이라 확대된 좌표에 맞춰 스스로 적응한다. */
              @media (min-width: 1024px) {
                #root { zoom: 1.1; }
              }
            `,
          }}
        />
        {/* 오프라인 셸 등록 — public/sw.js.
            개발 서버에서는 달지 않는다. 워커가 번들을 캐시하면 코드를 고쳐도 옛 화면이
            뜨는, 원인을 찾기 어려운 상태가 된다. 배포본(정적 내보내기)에서만 켠다. */}
        {process.env.NODE_ENV === 'production' && (
          <script
            dangerouslySetInnerHTML={{
              __html: `
                if ('serviceWorker' in navigator) {
                  window.addEventListener('load', function () {
                    navigator.serviceWorker.register('${BASE_PATH}/sw.js').catch(function () {});
                  });
                }
              `,
            }}
          />
        )}
      </head>
      <body>{children}</body>
    </html>
  );
}
