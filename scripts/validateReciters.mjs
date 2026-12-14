import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataPath = path.resolve(__dirname, '../src/data/reciters.json');

const ALLOWED_RIWAYAT = new Set(['حفص عن عاصم']);
const ALLOWED_STYLES = new Set(['مرتل', 'مجود', 'معلم']);
// Includes 002286.mp3 (last ayah of Al-Baqarah in Madinah Mushaf) to guarantee Hafs/Madinah numbering alignment
const TEST_AYAHS = ['001001.mp3', '002255.mp3', '002286.mp3', '112001.mp3', '114006.mp3'];

function fail(message) {
  console.error(`❌ [validateReciters] ${message}`);
  process.exit(1);
}

if (!fs.existsSync(dataPath)) {
  fail(`Data file not found at: ${dataPath}`);
}

let reciters;
try {
  reciters = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
} catch (err) {
  fail(`Invalid JSON syntax: ${err instanceof Error ? err.message : String(err)}`);
}

if (!Array.isArray(reciters) || reciters.length === 0) {
  fail('reciters.json must be a non-empty array.');
}

const seenIds = new Set();
const seenFolders = new Set();

for (const [index, reciter] of reciters.entries()) {
  if (!reciter || typeof reciter !== 'object') {
    fail(`Item at index ${index} must be an object.`);
  }
  for (const field of ['id', 'name', 'riwayah', 'recitationStyle', 'bitrateLabel', 'style', 'everyAyahFolder']) {
    if (typeof reciter[field] !== 'string' || reciter[field].trim().length === 0) {
      fail(`Reciter at index ${index} (${reciter.id ?? 'unknown'}) missing non-empty "${field}".`);
    }
  }
  if (seenIds.has(reciter.id)) {
    fail(`Duplicate reciter id: ${reciter.id}`);
  }
  if (seenFolders.has(reciter.everyAyahFolder)) {
    fail(`Duplicate everyAyahFolder: ${reciter.everyAyahFolder}`);
  }
  seenIds.add(reciter.id);
  seenFolders.add(reciter.everyAyahFolder);

  if (!ALLOWED_RIWAYAT.has(reciter.riwayah)) {
    fail(`Reciter "${reciter.id}" has unsupported riwayah "${reciter.riwayah}".`);
  }
  if (!ALLOWED_STYLES.has(reciter.recitationStyle)) {
    fail(`Reciter "${reciter.id}" has unsupported recitationStyle "${reciter.recitationStyle}".`);
  }
}

console.log(`✅ [validateReciters] Schema verified for ${reciters.length} reciters (Madinah Mushaf: حفص عن عاصم only).`);

const shouldCheckUrls = process.argv.includes('--check-urls');

async function probeUrlWithCurl(url) {
  try {
    const { stdout } = await execFileAsync('curl.exe', [
      '-sS',
      '-o',
      'NUL',
      '-L',
      '-I',
      '--max-time',
      '15',
      '-w',
      '%{http_code} %{content_type} %{size_download}',
      url,
    ]);
    const parts = stdout.trim().split(/\s+/);
    const status = Number(parts[0] || 0);
    const contentType = (parts[1] || '').toLowerCase();
    return { ok: status === 200 && (contentType.includes('audio') || contentType.includes('octet-stream') || contentType === ''), status, contentType };
  } catch {
    return { ok: false, status: 0, contentType: '' };
  }
}

if (shouldCheckUrls) {
  console.log(`🔍 [validateReciters] Checking live verse-by-verse MP3 availability (${TEST_AYAHS.join(', ')}) for all ${reciters.length} reciters...`);
  const failures = [];
  const CONCURRENCY = 6;
  let cursor = 0;

  async function worker() {
    while (cursor < reciters.length) {
      const idx = cursor++;
      const reciter = reciters[idx];
      for (const ayahFile of TEST_AYAHS) {
        const url = `https://everyayah.com/data/${reciter.everyAyahFolder}/${ayahFile}`;
        const res = await probeUrlWithCurl(url);
        if (!res.ok) {
          failures.push({ id: reciter.id, folder: reciter.everyAyahFolder, ayahFile, status: res.status, contentType: res.contentType });
          break;
        }
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  if (failures.length > 0) {
    console.error('❌ [validateReciters] Failed live URL checks:');
    for (const f of failures) {
      console.error(`  - ${f.id} (${f.folder}) failed at ${f.ayahFile}: HTTP ${f.status} (${f.contentType})`);
    }
    process.exit(1);
  }

  console.log(`✅ [validateReciters] All ${reciters.length} reciters passed live verse-by-verse HTTP 200 checks across all ${TEST_AYAHS.length} ayahs.`);
}
