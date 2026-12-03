import { supabaseUrl } from '@/lib/supabase';

/**
 * 앱에서 올린 사진의 표식.
 *
 * DB에는 경로만 들어 있고, 그 경로가 앱에서 올린 것인지 처음부터 Supabase Storage에 있던
 * 것(노션 표지·초기 게시글 사진)인지 구별할 방법이 필요하다. 생김새로 짐작할 수도 있지만
 * 그런 눈치는 나중에 반드시 틀린다. 접두사를 붙여 대놓고 표시한다.
 *
 * 이름이 `nas/`인 것은 한동안 이 사진들을 집 NAS에 쌓았기 때문이다. 지금은 Supabase Storage의
 * 같은 이름 폴더로 옮겼고(scripts/migrate-nas-media.mjs), DB에 이미 적힌 경로를 바꾸지 않으려고
 * 접두사는 그대로 둔다.
 */
export const NAS_PREFIX = 'nas/';

/** 앱에서 올린 사진이 들어가는 버킷. 접두사(`nas/`)가 곧 버킷 안의 폴더다. */
export const MEDIA_BUCKET = 'post-images';

/** `nas/…` 경로면 공개 주소를 돌려준다. 아니면 null — 부르는 쪽이 자기 버킷으로 넘긴다. */
export function nasUrl(path: string): string | null {
  if (!path.startsWith(NAS_PREFIX)) return null;
  if (!supabaseUrl) return null;
  return `${supabaseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${path}`;
}
