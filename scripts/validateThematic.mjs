import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataPath = path.resolve(__dirname, '../src/data/thematicDetails.json');
const metaEntry = path.resolve(__dirname, '../src/data/surahMeta.ts');
const tmpMeta = path.join(os.tmpdir(), `thematic-meta-${Date.now()}.mjs`);

try {
  await build({
    entryPoints: [metaEntry],
    outfile: tmpMeta,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });

  const { SURAH_META } = await import(pathToFileURL(tmpMeta).href);
  const surahMap = new Map(SURAH_META.map((s) => [s.number, s]));

  const dataset = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  assert.equal(dataset.source.mushafEdition, 'quran-uthmani');
  assert.ok(Array.isArray(dataset.coverage.extractedSurahs) && dataset.coverage.extractedSurahs.includes(2));
  assert.equal(dataset.coverage.totalSurahs, 114);

  const validColorKeys = new Set(Object.keys(dataset.palette));
  assert.ok(validColorKeys.size >= 4);

  for (const surahNum of dataset.coverage.extractedSurahs) {
    const surahData = dataset.surahs[String(surahNum)];
    const meta = surahMap.get(surahNum);
    assert.ok(surahData && meta, `Missing thematic data or meta for surah ${surahNum}`);
    assert.equal(surahData.surahNumber, surahNum);
    assert.equal(surahData.totalAyahs, meta.numberOfAyahs);

    const sections = surahData.sections;
    assert.ok(Array.isArray(sections) && sections.length > 0);

    // Strict continuous coverage check from Ayah 1 to meta.numberOfAyahs (no gaps, overlaps, or extra verses)
    let expectedNextStart = 1;
    let coveredCount = 0;
    const seenIds = new Set();

    for (const sec of sections) {
      assert.ok(typeof sec.id === 'string' && !seenIds.has(sec.id), `Duplicate thematic section id: ${sec.id}`);
      seenIds.add(sec.id);

      assert.equal(
        sec.startAyah,
        expectedNextStart,
        `Continuity error at ${sec.id}: expected startAyah=${expectedNextStart}, got ${sec.startAyah}`,
      );
      assert.ok(
        sec.endAyah >= sec.startAyah && sec.endAyah <= meta.numberOfAyahs,
        `Invalid endAyah at ${sec.id}: ${sec.startAyah}-${sec.endAyah} (max ${meta.numberOfAyahs})`,
      );
      assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} at ${sec.id}`);
      assert.ok(typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3, `Missing themeTitle at ${sec.id}`);
      assert.ok(typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5, `Missing marginLink at ${sec.id}`);

      coveredCount += sec.endAyah - sec.startAyah + 1;
      expectedNextStart = sec.endAyah + 1;
    }

    assert.equal(
      expectedNextStart - 1,
      meta.numberOfAyahs,
      `Surah ${surahNum} thematic coverage ended at ${expectedNextStart - 1}, expected ${meta.numberOfAyahs}`,
    );
    assert.equal(coveredCount, meta.numberOfAyahs);
  }

  const baqarahCount = dataset.surahs['2'].sections.length;
  console.log(`✅ [validateThematic] Verified Al-Baqarah (${baqarahCount} sections covering ayahs 1..286 continuously with zero gaps or overlaps).`);
} finally {
  if (fs.existsSync(tmpMeta)) fs.unlinkSync(tmpMeta);
}
