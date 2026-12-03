/**
 * app.json을 그대로 쓰되, 하위 경로에 올릴 때만 기준 경로를 얹는다.
 *
 * 짠허브(zzan-hub.vercel.app) 아래 `/meepick`으로 서빙하는 배포는 빌드할 때
 * `MEEPICK_BASE_PATH=/meepick`을 준다(vercel.json). 값이 없으면 지금까지처럼 최상위(`/`) 기준이다.
 */
module.exports = ({ config }) => {
  const basePath = (process.env.MEEPICK_BASE_PATH ?? '').replace(/\/$/, '');
  if (!basePath) return config;
  return { ...config, experiments: { ...config.experiments, baseUrl: basePath } };
};
