import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const metaEntry = path.resolve(__dirname, '../src/data/surahMeta.ts');
const apiEntry = path.resolve(__dirname, '../src/services/quranApi.ts');
const tmpMeta = path.join(os.tmpdir(), `madinah-meta-${Date.now()}.mjs`);
const tmpApi = path.join(os.tmpdir(), `madinah-api-${Date.now()}.mjs`);

try {
  await Promise.all([
    build({
      entryPoints: [metaEntry],
      outfile: tmpMeta,
      bundle: true,
      format: 'esm',
      platform: 'node',
      logLevel: 'silent',
    }),
    build({
      entryPoints: [apiEntry],
      outfile: tmpApi,
      bundle: true,
      format: 'esm',
      platform: 'node',
      logLevel: 'silent',
    }),
  ]);

  const { SURAH_META, JUZ_META, TOTAL_SURAHS, TOTAL_JUZS, TOTAL_PAGES } = await import(
    pathToFileURL(tmpMeta).href
  );
  const { MADINAH_MUSHAF_EDITION, MADINAH_MUSHAF_LABEL } = await import(
    pathToFileURL(tmpApi).href
  );

  // 1. Verify pinned Madinah Mushaf API edition
  assert.equal(MADINAH_MUSHAF_EDITION, 'quran-uthmani');
  assert.ok(MADINAH_MUSHAF_LABEL.includes('مصحف المدينة المنورة'));

  // 2. Verify 114 Surahs, 6,236 Ayahs, 604 Pages
  assert.equal(TOTAL_SURAHS, 114);
  assert.equal(TOTAL_JUZS, 30);
  assert.equal(TOTAL_PAGES, 604);
  assert.equal(SURAH_META.length, 114);

  let totalAyahs = 0;
  let prevStartPage = 0;
  for (let i = 0; i < SURAH_META.length; i++) {
    const s = SURAH_META[i];
    assert.equal(s.number, i + 1, `Surah sequence mismatch at ${i}`);
    assert.ok(s.numberOfAyahs >= 3);
    assert.ok(s.startPage >= prevStartPage && s.startPage <= 604, `Invalid page for surah ${s.number}`);
    prevStartPage = s.startPage;
    totalAyahs += s.numberOfAyahs;
  }
  assert.equal(totalAyahs, 6236, `Expected 6236 ayahs in Madinah Mushaf, got ${totalAyahs}`);
  assert.equal(SURAH_META[1].numberOfAyahs, 286, 'Al-Baqarah must have 286 ayahs');

  // 3. Verify 30 Juzs and Juz 30 boundary (An-Naba 78:1)
  assert.equal(JUZ_META.length, 30);
  for (let i = 0; i < JUZ_META.length; i++) {
    assert.equal(JUZ_META[i].number, i + 1, `Juz sequence mismatch at ${i}`);
  }
  const juz30 = JUZ_META[29];
  assert.equal(juz30.number, 30);
  assert.equal(juz30.startSurah, 78);
  assert.equal(juz30.startAyah, 1);

  console.log('✅ [validateMadinah] Verified Madinah Mushaf edition (quran-uthmani), 114 Surahs / 6,236 Ayahs / 604 Pages / 30 Juzs.');
} finally {
  if (fs.existsSync(tmpMeta)) fs.unlinkSync(tmpMeta);
  if (fs.existsSync(tmpApi)) fs.unlinkSync(tmpApi);
}
