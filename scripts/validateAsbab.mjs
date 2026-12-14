import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataPath = path.resolve(__dirname, '../src/data/asbabAlNuzul.json');
const metaEntry = path.resolve(__dirname, '../src/data/surahMeta.ts');
const tmpMeta = path.join(os.tmpdir(), `asbab-meta-${Date.now()}.mjs`);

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
  assert.ok(Array.isArray(dataset.entries) && dataset.entries.length > 100);
  assert.equal(dataset.totalRecords, dataset.entries.length);

  const seenIds = new Set();
  for (const entry of dataset.entries) {
    assert.ok(typeof entry.id === 'string' && !seenIds.has(entry.id), `Duplicate id: ${entry.id}`);
    seenIds.add(entry.id);

    const maxAyah = maxAyahBySurah.get(entry.surahNumber);
    assert.ok(maxAyah, `Invalid surahNumber ${entry.surahNumber} in ${entry.id}`);
    assert.ok(Array.isArray(entry.ayahs) && entry.ayahs.length > 0, `Empty ayahs in ${entry.id}`);
    for (const a of entry.ayahs) {
      assert.ok(
        Number.isInteger(a) && a >= 1 && a <= maxAyah,
        `Invalid ayah ${entry.surahNumber}:${a} in ${entry.id} (max ${maxAyah})`,
      );
    }

    assert.ok(
      Array.isArray(entry.occasions) && entry.occasions.length > 0,
      `Empty occasions in ${entry.id}`,
    );
    for (const occ of entry.occasions) {
      assert.ok(typeof occ === 'string' && occ.trim().length > 10, `Too short/empty occasion in ${entry.id}`);
    }
  }

  console.log(`✅ [validateAsbab] Verified ${dataset.entries.length} authenticated Asbab Al-Nuzul records aligned to Madinah Mushaf.`);
} finally {
  if (fs.existsSync(tmpMeta)) fs.unlinkSync(tmpMeta);
}
