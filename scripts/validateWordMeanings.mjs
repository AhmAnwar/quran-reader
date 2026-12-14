import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataPath = path.resolve(__dirname, '../public/data/wordMeanings.json');
const metaEntry = path.resolve(__dirname, '../src/data/surahMeta.ts');
const tmpMeta = path.join(os.tmpdir(), `words-meta-${Date.now()}.mjs`);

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
  const maxAyahBySurah = new Map(SURAH_META.map((s) => [s.number, s.numberOfAyahs]));

  const dataset = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  assert.ok(typeof dataset.sourceTitle === 'string' && dataset.sourceTitle.length > 0);
  assert.ok(dataset.meanings && typeof dataset.meanings === 'object');

  const keys = Object.keys(dataset.meanings);
  assert.equal(dataset.ayahCount, keys.length);
  assert.ok(keys.length > 3000);

  let pairCount = 0;
  for (const key of keys) {
    const match = key.match(/^(\d+):(\d+)$/);
    assert.ok(match, `Invalid key format: ${key}`);
    const surah = Number(match[1]);
    const ayah = Number(match[2]);
    const maxAyah = maxAyahBySurah.get(surah);
    assert.ok(maxAyah && ayah >= 1 && ayah <= maxAyah, `Out-of-range ayah key: ${key}`);

    const pairs = dataset.meanings[key];
    assert.ok(Array.isArray(pairs) && pairs.length > 0, `Empty word pairs for ${key}`);
    for (const pair of pairs) {
      assert.ok(Array.isArray(pair) && pair.length === 2, `Invalid pair shape for ${key}`);
      const [term, meaning] = pair;
      assert.ok(typeof term === 'string' && term.trim().length > 0, `Empty term at ${key}`);
      assert.ok(typeof meaning === 'string' && meaning.trim().length > 0, `Empty meaning at ${key}`);
      assert.ok(!/<[^>]+>/.test(term) && !/<[^>]+>/.test(meaning), `HTML tag leaked at ${key}`);
      pairCount++;
    }
  }
  assert.equal(dataset.wordPairCount, pairCount);

  console.log(`✅ [validateWordMeanings] Verified ${keys.length} ayahs and ${pairCount} clean word-meaning pairs aligned to Madinah Mushaf.`);
} finally {
  if (fs.existsSync(tmpMeta)) fs.unlinkSync(tmpMeta);
}
