/**
 * NAS(Photo/Server 폴더)에 쌓아 둔 사진을 Supabase Storage로 옮긴다.
 *
 *   node scripts/migrate-nas-media.mjs <사진 폴더>            # 무엇을 올릴지만 보여 준다
 *   node scripts/migrate-nas-media.mjs <사진 폴더> --upload   # 실제로 올린다
 *
 * <사진 폴더>는 NAS의 Photo/Server 폴더다. PC에서는 공유 폴더 경로로 준다:
 *   node scripts/migrate-nas-media.mjs "\\<NAS이름>\photo\Server" --upload
 *
 * DB는 건드리지 않는다. DB에는 `nas/2026/08/<uuid>.webp` 같은 경로가 적혀 있고,
 * 이 스크립트는 폴더 구조 그대로 `post-images` 버킷의 `nas/` 폴더에 올린다 —
 * 앱(src/lib/media.ts)이 그 경로를 버킷 주소로 바꿔 읽는다.
 *
 * 이미 올라간 파일은 건너뛰므로 중간에 끊겨도 다시 실행하면 이어서 올린다.
 * NAS의 원본은 지우지 않는다.
 *
 * .env 의 SUPABASE_SECRET_KEY 가 필요하다(scripts/upload-images.mjs 와 같은 키).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUCKET = 'post-images';
/** src/lib/media.ts 의 NAS_PREFIX 와 같은 값이어야 한다. */
const PREFIX = 'nas/';
const CONCURRENCY = 4;

/** 앱이 올리는 형식만 옮긴다. 표식 파일(.meepick-media)이나 NAS가 만든 부속 파일은 건너뛴다. */
const TYPE_BY_EXT = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.apng': 'image/apng',
};

/* ── 설정 읽기 ───────────────────────────────────────────────────────────── */
function readEnv() {
  const path = join(ROOT, '.env');
  if (!existsSync(path)) throw new Error('.env 가 없습니다. SUPABASE_SETUP.md 참고');
  const out = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return out;
}

const args = process.argv.slice(2);
const upload = args.includes('--upload');
const sourceDir = args.find((a) => !a.startsWith('--'));

if (!sourceDir) {
  throw new Error('사진 폴더를 넘겨 주세요. 예: node scripts/migrate-nas-media.mjs "\\\\<NAS이름>\\photo\\Server"');
}
if (!existsSync(sourceDir) || !statSync(sourceDir).isDirectory()) {
  throw new Error(`폴더를 찾을 수 없습니다: ${sourceDir}`);
}

const env = readEnv();
const URL_BASE = (env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const SECRET = env.SUPABASE_SECRET_KEY;
if (!URL_BASE) throw new Error('.env 에 EXPO_PUBLIC_SUPABASE_URL 이 없습니다.');
if (!SECRET) throw new Error('.env 에 SUPABASE_SECRET_KEY 가 없습니다. (scripts/upload-images.mjs 와 같은 키)');

const authHeaders = { apikey: SECRET, Authorization: `Bearer ${SECRET}` };

/* ── 올릴 파일 모으기 ────────────────────────────────────────────────────── */
function collect(dir, found = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    // Synology가 만드는 @eaDir(썸네일) 같은 부속 폴더와 숨김 파일은 사진이 아니다.
    if (entry.name.startsWith('@') || entry.name.startsWith('.')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collect(full, found);
    else if (TYPE_BY_EXT[extname(entry.name).toLowerCase()]) found.push(full);
  }
  return found;
}

const files = collect(sourceDir).map((full) => ({
  full,
  key: PREFIX + relative(sourceDir, full).split('\\').join('/'),
  size: statSync(full).size,
}));

const totalMb = files.reduce((sum, f) => sum + f.size, 0) / 1024 / 1024;
console.log(`사진 ${files.length}장, 합계 ${totalMb.toFixed(1)}MB → ${BUCKET}/${PREFIX}`);

if (!upload) {
  for (const f of files.slice(0, 5)) console.log(`  ${f.key} (${(f.size / 1024) | 0}KB)`);
  if (files.length > 5) console.log(`  … 외 ${files.length - 5}장`);
  console.log('\n확인만 했습니다. 실제로 올리려면 --upload 를 붙여 다시 실행하세요.');
  process.exit(0);
}

/* ── 올리기 ──────────────────────────────────────────────────────────────── */
let uploaded = 0;
let skipped = 0;
const failed = [];

async function uploadOne(file) {
  const res = await fetch(`${URL_BASE}/storage/v1/object/${BUCKET}/${file.key}`, {
    method: 'POST',
    headers: {
      ...authHeaders,
      'Content-Type': TYPE_BY_EXT[extname(file.full).toLowerCase()],
      // 파일명이 uuid라 내용이 바뀌지 않는다. 앱에서 올릴 때와 같은 캐시 기간을 준다.
      'Cache-Control': 'max-age=31536000',
    },
    body: readFileSync(file.full),
  });

  if (res.ok) {
    uploaded++;
    console.log(`  [${uploaded + skipped}/${files.length}] ${file.key}`);
    return;
  }
  const detail = await res.text();
  // 덮어쓰기를 켜지 않았으므로 이미 있는 파일은 409(Duplicate)로 거절된다 — 건너뛴 것으로 센다.
  if (res.status === 409 || /Duplicate|already exists/i.test(detail)) {
    skipped++;
    return;
  }
  failed.push(`${file.key}: ${res.status} ${detail}`);
}

// 동시 요청 수를 제한한다. 한꺼번에 올리면 Storage가 429를 낸다.
const queue = [...files];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      const f = queue.shift();
      if (f) await uploadOne(f);
    }
  })
);

console.log(`\n완료: 새로 올림 ${uploaded}장, 이미 있어 건너뜀 ${skipped}장, 실패 ${failed.length}장`);
if (failed.length) {
  for (const line of failed) console.log(`  ! ${line}`);
  process.exit(1);
}
