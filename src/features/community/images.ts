import { Platform } from 'react-native';

import { MEDIA_BUCKET, NAS_PREFIX, nasUrl } from '@/lib/media';
import { supabase, supabaseUrl } from '@/lib/supabase';

export function postImageUrl(path: string): string | null {
  if (!path) return null;
  const nas = nasUrl(path);
  if (nas) return nas;
  // 접두사가 없으면 초기에 버킷 최상위로 올린 사진이다. 옛 주소를 그대로 유지한다.
  if (!supabaseUrl) return null;
  return `${supabaseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${path}`;
}

/** 웹에서만 사진을 고를 수 있다. 네이티브는 이미지 선택기 도입 후 열린다. */
export const canPickImage = Platform.OS === 'web';

/** 파일 선택창. 취소하면 빈 배열. multi=false면 한 장만 고른다. */
export function pickImages(multi = true): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = multi;
    input.onchange = () => resolve(Array.from(input.files ?? []));
    // 취소를 감지할 표준 이벤트가 없다. 창이 닫히며 포커스가 돌아오면 빈 결과로 끝낸다.
    window.addEventListener('focus', () => setTimeout(() => resolve([]), 500), { once: true });
    input.click();
  });
}

/**
 * 업로드 전에 긴 변을 1600px으로 줄이고 webp로 굽는다.
 *
 * 원본은 폰 사진 한 장이 3~5MB다. 그대로 올리면 저장 용량이 금방 차고, 피드를 한 번
 * 넘길 때마다 수십 MB가 오가 그게 곧 대기 시간이 된다.
 * 리사이즈하면 장당 150~250KB다.
 */
async function shrink(file: File): Promise<Blob> {
  // 움직이는 이미지는 손대지 않는다. 캔버스는 한 프레임만 그리므로, 리사이즈하는 순간
  // GIF·APNG가 정지 사진이 된다(움직이지 않는 '움짤'이 올라간 원인이었다).
  if (/gif|apng/i.test(file.type)) return file;

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', 0.82));
  // toBlob이 null을 주는 환경(webp 미지원)에서는 원본을 그대로 올린다.
  return blob ?? file;
}

/** 리사이즈를 건너뛰는 움직이는 이미지의 상한. 이걸 넘으면 피드 스크롤이 무거워진다. */
const MAX_ANIMATED_BYTES = 8 * 1024 * 1024;

/** 확장자는 실제로 올리는 내용의 종류에서만 정한다. 고른 파일의 이름은 쓰지 않는다. */
const EXT_BY_TYPE: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/apng': 'apng',
};

/**
 * 사진 한 장을 Supabase Storage에 올린다. 반환값은 DB에 그대로 넣을 경로(`nas/2026/08/…`).
 *
 * 올릴 수 있는 사람은 저장소 정책이 정한다 — 로그인한 모임 회원만
 * (supabase/migrations/20260825090000_community.sql 의 post_images_member_insert).
 */
export async function uploadPostImage(file: File): Promise<string> {
  const blob = await shrink(file);

  if (blob === file && blob.size > MAX_ANIMATED_BYTES) {
    throw new Error(
      `움직이는 이미지는 ${Math.round(MAX_ANIMATED_BYTES / 1024 / 1024)}MB까지 올릴 수 있어요. (지금 ${Math.round(blob.size / 1024 / 1024)}MB)`
    );
  }

  const type = blob.type || 'image/webp';
  const ext = EXT_BY_TYPE[type];
  if (!ext) throw new Error('올릴 수 없는 이미지 형식이에요.');

  // 연·월 폴더로 나눈다 — 한 폴더에 수천 장이 쌓이는 것을 막는다.
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const path = `${NAS_PREFIX}${now.getFullYear()}/${month}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, {
    contentType: type,
    // 파일명이 uuid라 내용이 바뀌지 않는다. 오래 캐시해도 안전하다.
    cacheControl: '31536000',
  });
  if (error) {
    throw new Error(
      /row-level security|unauthorized/i.test(error.message)
        ? '로그인한 모임 회원만 사진을 올릴 수 있어요.'
        : `사진 업로드에 실패했어요 (${error.message})`
    );
  }
  return path;
}
