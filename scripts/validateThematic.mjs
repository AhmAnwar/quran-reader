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
  assert.ok(Array.isArray(dataset.coverage.extractedSurahs));
  assert.ok(dataset.coverage.extractedSurahs.includes(2), 'extractedSurahs must include Al-Baqarah (2)');
  assert.ok(dataset.coverage.extractedSurahs.includes(3), 'extractedSurahs must include Aal-Imran (3)');
  assert.ok(dataset.coverage.extractedSurahs.includes(4), 'extractedSurahs must include An-Nisa (4)');
  assert.ok(dataset.coverage.extractedSurahs.includes(5), 'extractedSurahs must include Al-Maidah (5)');
  assert.ok(dataset.coverage.extractedSurahs.includes(6), 'extractedSurahs must include Al-An\'am (6)');
  assert.ok(dataset.coverage.extractedSurahs.includes(7), 'extractedSurahs must include Al-A\'raf (7)');
  assert.ok(dataset.coverage.extractedSurahs.includes(8), 'extractedSurahs must include Al-Anfal (8)');
  assert.ok(dataset.coverage.extractedSurahs.includes(9), 'extractedSurahs must include At-Tawbah (9)');
  assert.ok(dataset.coverage.extractedSurahs.includes(10), 'extractedSurahs must include Yunus (10)');
  assert.ok(dataset.coverage.extractedSurahs.includes(11), 'extractedSurahs must include Hud (11)');
  assert.ok(dataset.coverage.extractedSurahs.includes(12), 'extractedSurahs must include Yusuf (12)');
  assert.ok(dataset.coverage.extractedSurahs.includes(13), 'extractedSurahs must include Ar-Ra\'d (13)');
  assert.ok(dataset.coverage.extractedSurahs.includes(14), 'extractedSurahs must include Ibrahim (14)');
  assert.ok(dataset.coverage.extractedSurahs.includes(15), 'extractedSurahs must include Al-Hijr (15)');
  assert.ok(dataset.coverage.extractedSurahs.includes(16), 'extractedSurahs must include An-Nahl (16)');
  assert.ok(dataset.coverage.extractedSurahs.includes(17), 'extractedSurahs must include Al-Isra (17)');
  assert.ok(dataset.coverage.extractedSurahs.includes(18), 'extractedSurahs must include Al-Kahf (18)');
  assert.ok(dataset.coverage.extractedSurahs.includes(19), 'extractedSurahs must include Maryam (19)');
  assert.ok(dataset.coverage.extractedSurahs.includes(20), 'extractedSurahs must include Taa-Haa (20)');
  assert.ok(dataset.coverage.extractedSurahs.includes(21), 'extractedSurahs must include Al-Anbiyaa (21)');
  assert.ok(dataset.coverage.extractedSurahs.includes(22), 'extractedSurahs must include Al-Hajj (22)');
  assert.ok(dataset.coverage.extractedSurahs.includes(23), 'extractedSurahs must include Al-Muminoon (23)');
  assert.ok(dataset.coverage.extractedSurahs.includes(24), 'extractedSurahs must include An-Noor (24)');
  assert.ok(dataset.coverage.extractedSurahs.includes(25), 'extractedSurahs must include Al-Furqaan (25)');
  assert.ok(dataset.coverage.extractedSurahs.includes(26), "extractedSurahs must include Ash-Shu'araa (26)");
  assert.ok(dataset.coverage.extractedSurahs.includes(27), 'extractedSurahs must include An-Naml (27)');
  assert.ok(dataset.coverage.extractedSurahs.includes(28), 'extractedSurahs must include Al-Qasas (28)');
  assert.ok(dataset.coverage.extractedSurahs.includes(29), 'extractedSurahs must include Al-Ankaboot (29)');
  assert.ok(dataset.coverage.extractedSurahs.includes(30), 'extractedSurahs must include Ar-Room (30)');
  assert.ok(dataset.coverage.extractedSurahs.includes(31), 'extractedSurahs must include Luqman (31)');
  assert.ok(dataset.coverage.extractedSurahs.includes(32), 'extractedSurahs must include As-Sajda (32)');
  assert.ok(dataset.coverage.extractedSurahs.includes(33), 'extractedSurahs must include Al-Ahzaab (33)');
  assert.equal(dataset.coverage.extractedSurahs.includes(34), false, 'Saba (34) must remain unextracted');
  assert.equal(dataset.coverage.totalSurahs, 114);

  const validColorKeys = new Set(Object.keys(dataset.palette));
  assert.ok(validColorKeys.size >= 4);

  const countsBySurah = new Map();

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
    const coveredAyahs = new Set();
    const seenIds = new Set();

    for (const sec of sections) {
      assert.ok(typeof sec.id === 'string' && !seenIds.has(sec.id), `Duplicate thematic section id: ${sec.id}`);
      seenIds.add(sec.id);

      assert.equal(
        sec.startAyah,
        expectedNextStart,
        `Continuity error in surah ${surahNum} at ${sec.id}: expected startAyah=${expectedNextStart}, got ${sec.startAyah}`,
      );
      assert.ok(
        sec.endAyah >= sec.startAyah && sec.endAyah <= meta.numberOfAyahs,
        `Invalid endAyah in surah ${surahNum} at ${sec.id}: ${sec.startAyah}-${sec.endAyah} (max ${meta.numberOfAyahs})`,
      );
      assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} at ${sec.id}`);
      assert.ok(typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3, `Missing themeTitle at ${sec.id}`);
      assert.ok(typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5, `Missing marginLink at ${sec.id}`);

      for (let a = sec.startAyah; a <= sec.endAyah; a++) {
        assert.equal(coveredAyahs.has(a), false, `Overlapping ayah ${surahNum}:${a} in ${sec.id}`);
        coveredAyahs.add(a);
      }

      expectedNextStart = sec.endAyah + 1;
    }

    assert.equal(
      expectedNextStart - 1,
      meta.numberOfAyahs,
      `Surah ${surahNum} thematic coverage ended at ${expectedNextStart - 1}, expected ${meta.numberOfAyahs}`,
    );
    assert.equal(coveredAyahs.size, meta.numberOfAyahs);
    for (let a = 1; a <= meta.numberOfAyahs; a++) {
      assert.equal(coveredAyahs.has(a), true, `Missing ayah ${surahNum}:${a}`);
    }

    countsBySurah.set(surahNum, sections.length);
  }

  // Explicit assertions for Al-Baqarah (1..286), Aal-Imran (1..200), and An-Nisa (1..176)
  assert.equal(dataset.surahs['2'].totalAyahs, 286);
  assert.equal(dataset.surahs['3'].totalAyahs, 200);
  assert.equal(dataset.surahs['3'].sections[0].startAyah, 1);
  assert.equal(dataset.surahs['3'].sections.at(-1).endAyah, 200);
  const anNisa = dataset.surahs['4'];
  assert.ok(anNisa, 'An-Nisa (4) thematic data must exist');
  assert.equal(anNisa.totalAyahs, 176);
  assert.equal(anNisa.sections[0].startAyah, 1);
  assert.equal(anNisa.sections.at(-1).endAyah, 176);
  const anNisaCovered = new Set();
  for (const sec of anNisa.sections) {
    assert.ok(sec.marginLink && sec.marginLink.trim().length > 5, `Empty marginLink in An-Nisa ${sec.id}`);
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(anNisaCovered.has(a), false, `Duplicate ayah ${a} in An-Nisa`);
      anNisaCovered.add(a);
    }
  }
  for (let a = 1; a <= 176; a++) {
    assert.equal(anNisaCovered.has(a), true, `Missing An-Nisa ayah ${a}`);
  }

  // Explicit assertions for Al-Maidah (5: 1..120 per Madinah Mushaf)
  const alMaidahMeta = surahMap.get(5);
  assert.ok(alMaidahMeta && alMaidahMeta.numberOfAyahs === 120, 'SURAH_META must confirm Al-Maidah has 120 ayahs');
  const alMaidah = dataset.surahs['5'];
  assert.ok(alMaidah, 'Al-Maidah (5) thematic data must exist');
  assert.equal(alMaidah.surahNumber, 5);
  assert.equal(alMaidah.totalAyahs, 120);
  assert.equal(alMaidah.sections[0].startAyah, 1, 'Al-Maidah thematic coverage must start at Ayah 1');
  assert.equal(alMaidah.sections.at(-1).endAyah, 120, 'Al-Maidah thematic coverage must end at Ayah 120');

  let alMaidahExpectedStart = 1;
  const alMaidahCovered = new Set();
  for (const sec of alMaidah.sections) {
    assert.equal(
      sec.startAyah,
      alMaidahExpectedStart,
      `Continuity gap/jump in Al-Maidah at ${sec.id}: expected ${alMaidahExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 120, `Out-of-range ayah in Al-Maidah ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Maidah ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Maidah ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 106 && sec.mushafPageStart <= 127,
      `Invalid mushafPageStart in Al-Maidah ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(alMaidahCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Maidah`);
      alMaidahCovered.add(a);
    }
    alMaidahExpectedStart = sec.endAyah + 1;
  }
  assert.equal(alMaidahExpectedStart - 1, 120, 'Al-Maidah sequential end must equal 120');
  assert.equal(alMaidahCovered.size, 120, 'Al-Maidah must cover exactly 120 unique ayahs');
  for (let a = 1; a <= 120; a++) {
    assert.equal(alMaidahCovered.has(a), true, `Missing Al-Maidah ayah ${a}`);
  }

  // Explicit assertions for Al-An'am (6: 1..165 per Madinah Mushaf)
  const alAnamMeta = surahMap.get(6);
  assert.ok(alAnamMeta && alAnamMeta.numberOfAyahs === 165, 'SURAH_META must confirm Al-An\'am has 165 ayahs');
  const alAnam = dataset.surahs['6'];
  assert.ok(alAnam, 'Al-An\'am (6) thematic data must exist');
  assert.equal(alAnam.surahNumber, 6);
  assert.equal(alAnam.totalAyahs, 165);
  assert.equal(alAnam.sections[0].startAyah, 1, 'Al-An\'am thematic coverage must start at Ayah 1');
  assert.equal(alAnam.sections.at(-1).endAyah, 165, 'Al-An\'am thematic coverage must end at Ayah 165');

  let alAnamExpectedStart = 1;
  const alAnamCovered = new Set();
  const seenAlAnamIds = new Set();
  for (const sec of alAnam.sections) {
    assert.ok(typeof sec.id === 'string' && !seenAlAnamIds.has(sec.id), `Duplicate id in Al-An'am: ${sec.id}`);
    seenAlAnamIds.add(sec.id);
    assert.equal(
      sec.startAyah,
      alAnamExpectedStart,
      `Continuity gap/jump in Al-An'am at ${sec.id}: expected ${alAnamExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 165, `Out-of-range ayah in Al-An'am ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-An'am ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-An'am ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 128 && sec.mushafPageStart <= 150,
      `Invalid mushafPageStart in Al-An'am ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(alAnamCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-An'am`);
      alAnamCovered.add(a);
    }
    alAnamExpectedStart = sec.endAyah + 1;
  }
  assert.equal(alAnamExpectedStart - 1, 165, 'Al-An\'am sequential end must equal 165');
  assert.equal(alAnamCovered.size, 165, 'Al-An\'am must cover exactly 165 unique ayahs');
  for (let a = 1; a <= 165; a++) {
    assert.equal(alAnamCovered.has(a), true, `Missing Al-An'am ayah ${a}`);
  }

  // Explicit assertions for Al-A'raf (7: 1..206 per Madinah Mushaf)
  const alArafMeta = surahMap.get(7);
  assert.ok(alArafMeta && alArafMeta.numberOfAyahs === 206, 'SURAH_META must confirm Al-A\'raf has 206 ayahs');
  const alAraf = dataset.surahs['7'];
  assert.ok(alAraf, 'Al-A\'raf (7) thematic data must exist');
  assert.equal(alAraf.surahNumber, 7);
  assert.equal(alAraf.totalAyahs, 206);
  assert.equal(alAraf.sections[0].startAyah, 1, 'Al-A\'raf thematic coverage must start at Ayah 1');
  assert.equal(alAraf.sections.at(-1).endAyah, 206, 'Al-A\'raf thematic coverage must end at Ayah 206');

  let alArafExpectedStart = 1;
  const alArafCovered = new Set();
  const seenAlArafIds = new Set();
  for (const sec of alAraf.sections) {
    assert.ok(typeof sec.id === 'string' && !seenAlArafIds.has(sec.id), `Duplicate id in Al-A'raf: ${sec.id}`);
    seenAlArafIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-A'raf ${sec.id}`);
    assert.equal(
      sec.startAyah,
      alArafExpectedStart,
      `Continuity gap/jump in Al-A'raf at ${sec.id}: expected ${alArafExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 206, `Out-of-range ayah in Al-A'raf ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-A'raf ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-A'raf ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 151 && sec.mushafPageStart <= 176,
      `Invalid mushafPageStart in Al-A'raf ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(alArafCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-A'raf`);
      alArafCovered.add(a);
    }
    alArafExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenAlArafIds.size, alAraf.sections.length, 'All Al-A\'raf section IDs must be unique');
  assert.equal(alArafExpectedStart - 1, 206, 'Al-A\'raf sequential end must equal 206');
  assert.equal(alArafCovered.size, 206, 'Al-A\'raf must cover exactly 206 unique ayahs');
  for (let a = 1; a <= 206; a++) {
    assert.equal(alArafCovered.has(a), true, `Missing Al-A'raf ayah ${a}`);
  }

  // Explicit assertions for Al-Anfal (8: 1..75 per Madinah Mushaf)
  const alAnfalMeta = surahMap.get(8);
  assert.ok(alAnfalMeta && alAnfalMeta.number === 8 && alAnfalMeta.numberOfAyahs === 75, 'SURAH_META must confirm Al-Anfal has 75 ayahs');
  const alAnfal = dataset.surahs['8'];
  assert.ok(alAnfal, 'Al-Anfal (8) thematic data must exist');
  assert.equal(alAnfal.surahNumber, 8);
  assert.equal(alAnfal.totalAyahs, 75);
  assert.ok(Array.isArray(alAnfal.sections) && alAnfal.sections.length > 0, 'Al-Anfal sections must be non-empty');
  assert.equal(alAnfal.sections[0].startAyah, 1, 'Al-Anfal thematic coverage must start at Ayah 1');
  assert.equal(alAnfal.sections.at(-1).endAyah, 75, 'Al-Anfal thematic coverage must end at Ayah 75');

  let alAnfalExpectedStart = 1;
  const alAnfalCovered = new Set();
  const seenAlAnfalIds = new Set();
  for (const sec of alAnfal.sections) {
    assert.ok(typeof sec.id === 'string' && !seenAlAnfalIds.has(sec.id), `Duplicate id in Al-Anfal: ${sec.id}`);
    seenAlAnfalIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Anfal ${sec.id}`);
    assert.equal(
      sec.startAyah,
      alAnfalExpectedStart,
      `Continuity gap/jump in Al-Anfal at ${sec.id}: expected ${alAnfalExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 75, `Out-of-range ayah in Al-Anfal ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Anfal ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Anfal ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 177 && sec.mushafPageStart <= 186,
      `Invalid mushafPageStart in Al-Anfal ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(alAnfalCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Anfal`);
      alAnfalCovered.add(a);
    }
    alAnfalExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenAlAnfalIds.size, alAnfal.sections.length, 'All Al-Anfal section IDs must be unique');
  assert.equal(alAnfalExpectedStart - 1, 75, 'Al-Anfal sequential end must equal 75');
  assert.equal(alAnfalCovered.size, 75, 'Al-Anfal must cover exactly 75 unique ayahs');
  for (let a = 1; a <= 75; a++) {
    assert.equal(alAnfalCovered.has(a), true, `Missing Al-Anfal ayah ${a}`);
  }

  // Explicit assertions for At-Tawbah (9: 1..129 per Madinah Mushaf)
  const atTawbahMeta = surahMap.get(9);
  assert.ok(
    atTawbahMeta && atTawbahMeta.number === 9 && atTawbahMeta.numberOfAyahs === 129 && atTawbahMeta.startPage === 187,
    'SURAH_META must confirm At-Tawbah has 129 ayahs starting on page 187',
  );
  const atTawbah = dataset.surahs['9'];
  assert.ok(atTawbah, 'At-Tawbah (9) thematic data must exist');
  assert.equal(atTawbah.surahNumber, 9);
  assert.equal(atTawbah.totalAyahs, 129);
  assert.ok(Array.isArray(atTawbah.sections) && atTawbah.sections.length > 0, 'At-Tawbah sections must be non-empty');
  assert.equal(atTawbah.sections[0].startAyah, 1, 'At-Tawbah thematic coverage must start at Ayah 1');
  assert.equal(atTawbah.sections.at(-1).endAyah, 129, 'At-Tawbah thematic coverage must end at Ayah 129');

  let atTawbahExpectedStart = 1;
  const atTawbahCovered = new Set();
  const seenAtTawbahIds = new Set();
  for (const sec of atTawbah.sections) {
    assert.ok(typeof sec.id === 'string' && !seenAtTawbahIds.has(sec.id), `Duplicate id in At-Tawbah: ${sec.id}`);
    seenAtTawbahIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in At-Tawbah ${sec.id}`);
    assert.equal(
      sec.startAyah,
      atTawbahExpectedStart,
      `Continuity gap/jump in At-Tawbah at ${sec.id}: expected ${atTawbahExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 129, `Out-of-range ayah in At-Tawbah ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in At-Tawbah ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in At-Tawbah ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 187 && sec.mushafPageStart <= 207,
      `Invalid mushafPageStart in At-Tawbah ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(atTawbahCovered.has(a), false, `Duplicate/overlapping ayah ${a} in At-Tawbah`);
      atTawbahCovered.add(a);
    }
    atTawbahExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenAtTawbahIds.size, atTawbah.sections.length, 'All At-Tawbah section IDs must be unique');
  assert.equal(atTawbahExpectedStart - 1, 129, 'At-Tawbah sequential end must equal 129');
  assert.equal(atTawbahCovered.size, 129, 'At-Tawbah must cover exactly 129 unique ayahs');
  for (let a = 1; a <= 129; a++) {
    assert.equal(atTawbahCovered.has(a), true, `Missing At-Tawbah ayah ${a}`);
  }

  // Explicit assertions for Yunus (10: 1..109 per Madinah Mushaf)
  const yunusMeta = surahMap.get(10);
  assert.ok(
    yunusMeta && yunusMeta.number === 10 && yunusMeta.numberOfAyahs === 109 && yunusMeta.startPage === 208,
    'SURAH_META must confirm Yunus has 109 ayahs starting on page 208',
  );
  const yunus = dataset.surahs['10'];
  assert.ok(yunus, 'Yunus (10) thematic data must exist');
  assert.equal(yunus.surahNumber, 10);
  assert.equal(yunus.totalAyahs, 109);
  assert.ok(Array.isArray(yunus.sections) && yunus.sections.length > 0, 'Yunus sections must be non-empty');
  assert.equal(yunus.sections[0].startAyah, 1, 'Yunus thematic coverage must start at Ayah 1');
  assert.equal(yunus.sections.at(-1).endAyah, 109, 'Yunus thematic coverage must end at Ayah 109');

  let yunusExpectedStart = 1;
  const yunusCovered = new Set();
  const seenYunusIds = new Set();
  for (const sec of yunus.sections) {
    assert.ok(typeof sec.id === 'string' && !seenYunusIds.has(sec.id), `Duplicate id in Yunus: ${sec.id}`);
    seenYunusIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Yunus ${sec.id}`);
    assert.equal(
      sec.startAyah,
      yunusExpectedStart,
      `Continuity gap/jump in Yunus at ${sec.id}: expected ${yunusExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 109, `Out-of-range ayah in Yunus ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Yunus ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Yunus ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 208 && sec.mushafPageStart <= 221,
      `Invalid mushafPageStart in Yunus ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(yunusCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Yunus`);
      yunusCovered.add(a);
    }
    yunusExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenYunusIds.size, yunus.sections.length, 'All Yunus section IDs must be unique');
  assert.equal(yunusExpectedStart - 1, 109, 'Yunus sequential end must equal 109');
  assert.equal(yunusCovered.size, 109, 'Yunus must cover exactly 109 unique ayahs');
  for (let a = 1; a <= 109; a++) {
    assert.equal(yunusCovered.has(a), true, `Missing Yunus ayah ${a}`);
  }

  // Explicit assertions for Hud (11: 1..123 per Madinah Mushaf)
  const hudMeta = surahMap.get(11);
  assert.ok(
    hudMeta && hudMeta.number === 11 && hudMeta.numberOfAyahs === 123 && hudMeta.startPage === 221,
    'SURAH_META must confirm Hud has 123 ayahs starting on page 221',
  );
  const hud = dataset.surahs['11'];
  assert.ok(hud, 'Hud (11) thematic data must exist');
  assert.equal(hud.surahNumber, 11);
  assert.equal(hud.totalAyahs, 123);
  assert.ok(Array.isArray(hud.sections) && hud.sections.length > 0, 'Hud sections must be non-empty');
  assert.equal(hud.sections[0].startAyah, 1, 'Hud thematic coverage must start at Ayah 1');
  assert.equal(hud.sections.at(-1).endAyah, 123, 'Hud thematic coverage must end at Ayah 123');

  let hudExpectedStart = 1;
  const hudCovered = new Set();
  const seenHudIds = new Set();
  for (const sec of hud.sections) {
    assert.ok(typeof sec.id === 'string' && !seenHudIds.has(sec.id), `Duplicate id in Hud: ${sec.id}`);
    seenHudIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Hud ${sec.id}`);
    assert.equal(
      sec.startAyah,
      hudExpectedStart,
      `Continuity gap/jump in Hud at ${sec.id}: expected ${hudExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 123, `Out-of-range ayah in Hud ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Hud ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Hud ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 221 && sec.mushafPageStart <= 235,
      `Invalid mushafPageStart in Hud ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(hudCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Hud`);
      hudCovered.add(a);
    }
    hudExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenHudIds.size, hud.sections.length, 'All Hud section IDs must be unique');
  assert.equal(hudExpectedStart - 1, 123, 'Hud sequential end must equal 123');
  assert.equal(hudCovered.size, 123, 'Hud must cover exactly 123 unique ayahs');
  for (let a = 1; a <= 123; a++) {
    assert.equal(hudCovered.has(a), true, `Missing Hud ayah ${a}`);
  }

  // Explicit assertions for Yusuf (12: 1..111 per Madinah Mushaf)
  const yusufMeta = surahMap.get(12);
  assert.ok(
    yusufMeta && yusufMeta.number === 12 && yusufMeta.numberOfAyahs === 111 && yusufMeta.startPage === 235,
    'SURAH_META must confirm Yusuf has 111 ayahs starting on page 235',
  );
  const yusuf = dataset.surahs['12'];
  assert.ok(yusuf, 'Yusuf (12) thematic data must exist');
  assert.equal(yusuf.surahNumber, 12);
  assert.equal(yusuf.totalAyahs, 111);
  assert.ok(Array.isArray(yusuf.sections) && yusuf.sections.length > 0, 'Yusuf sections must be non-empty');
  assert.equal(yusuf.sections[0].startAyah, 1, 'Yusuf thematic coverage must start at Ayah 1');
  assert.equal(yusuf.sections.at(-1).endAyah, 111, 'Yusuf thematic coverage must end at Ayah 111');

  let yusufExpectedStart = 1;
  const yusufCovered = new Set();
  const seenYusufIds = new Set();
  for (const sec of yusuf.sections) {
    assert.ok(typeof sec.id === 'string' && !seenYusufIds.has(sec.id), `Duplicate id in Yusuf: ${sec.id}`);
    seenYusufIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Yusuf ${sec.id}`);
    assert.equal(
      sec.startAyah,
      yusufExpectedStart,
      `Continuity gap/jump in Yusuf at ${sec.id}: expected ${yusufExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 111, `Out-of-range ayah in Yusuf ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Yusuf ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Yusuf ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 235 && sec.mushafPageStart <= 249,
      `Invalid mushafPageStart in Yusuf ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(yusufCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Yusuf`);
      yusufCovered.add(a);
    }
    yusufExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenYusufIds.size, yusuf.sections.length, 'All Yusuf section IDs must be unique');
  assert.equal(yusufExpectedStart - 1, 111, 'Yusuf sequential end must equal 111');
  assert.equal(yusufCovered.size, 111, 'Yusuf must cover exactly 111 unique ayahs');
  for (let a = 1; a <= 111; a++) {
    assert.equal(yusufCovered.has(a), true, `Missing Yusuf ayah ${a}`);
  }

  // Explicit assertions for Ar-Ra'd (13: 1..43 per Madinah Mushaf)
  const raadMeta = surahMap.get(13);
  assert.ok(
    raadMeta && raadMeta.number === 13 && raadMeta.numberOfAyahs === 43 && raadMeta.startPage === 249,
    'SURAH_META must confirm Ar-Ra\'d has 43 ayahs starting on page 249',
  );
  const raad = dataset.surahs['13'];
  assert.ok(raad, 'Ar-Ra\'d (13) thematic data must exist');
  assert.equal(raad.surahNumber, 13);
  assert.equal(raad.totalAyahs, 43);
  assert.ok(Array.isArray(raad.sections) && raad.sections.length > 0, 'Ar-Ra\'d sections must be non-empty');
  assert.equal(raad.sections[0].startAyah, 1, 'Ar-Ra\'d thematic coverage must start at Ayah 1');
  assert.equal(raad.sections.at(-1).endAyah, 43, 'Ar-Ra\'d thematic coverage must end at Ayah 43');

  let raadExpectedStart = 1;
  const raadCovered = new Set();
  const seenRaadIds = new Set();
  for (const sec of raad.sections) {
    assert.ok(typeof sec.id === 'string' && !seenRaadIds.has(sec.id), `Duplicate id in Ar-Ra'd: ${sec.id}`);
    seenRaadIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Ar-Ra'd ${sec.id}`);
    assert.equal(
      sec.startAyah,
      raadExpectedStart,
      `Continuity gap/jump in Ar-Ra'd at ${sec.id}: expected ${raadExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 43, `Out-of-range ayah in Ar-Ra'd ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Ar-Ra'd ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Ar-Ra'd ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 249 && sec.mushafPageStart <= 255,
      `Invalid mushafPageStart in Ar-Ra'd ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(raadCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Ar-Ra'd`);
      raadCovered.add(a);
    }
    raadExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenRaadIds.size, raad.sections.length, 'All Ar-Ra\'d section IDs must be unique');
  assert.equal(raadExpectedStart - 1, 43, 'Ar-Ra\'d sequential end must equal 43');
  assert.equal(raadCovered.size, 43, 'Ar-Ra\'d must cover exactly 43 unique ayahs');
  for (let a = 1; a <= 43; a++) {
    assert.equal(raadCovered.has(a), true, `Missing Ar-Ra'd ayah ${a}`);
  }

  // Explicit assertions for Ibrahim (14: 1..52 per Madinah Mushaf)
  const ibrahimMeta = surahMap.get(14);
  assert.ok(
    ibrahimMeta && ibrahimMeta.number === 14 && ibrahimMeta.numberOfAyahs === 52 && ibrahimMeta.startPage === 255,
    'SURAH_META must confirm Ibrahim has 52 ayahs starting on page 255',
  );
  const ibrahim = dataset.surahs['14'];
  assert.ok(ibrahim, 'Ibrahim (14) thematic data must exist');
  assert.equal(ibrahim.surahNumber, 14);
  assert.equal(ibrahim.totalAyahs, 52);
  assert.ok(Array.isArray(ibrahim.sections) && ibrahim.sections.length > 0, 'Ibrahim sections must be non-empty');
  assert.equal(ibrahim.sections[0].startAyah, 1, 'Ibrahim thematic coverage must start at Ayah 1');
  assert.equal(ibrahim.sections.at(-1).endAyah, 52, 'Ibrahim thematic coverage must end at Ayah 52');

  let ibrahimExpectedStart = 1;
  const ibrahimCovered = new Set();
  const seenIbrahimIds = new Set();
  for (const sec of ibrahim.sections) {
    assert.ok(typeof sec.id === 'string' && !seenIbrahimIds.has(sec.id), `Duplicate id in Ibrahim: ${sec.id}`);
    seenIbrahimIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Ibrahim ${sec.id}`);
    assert.equal(
      sec.startAyah,
      ibrahimExpectedStart,
      `Continuity gap/jump in Ibrahim at ${sec.id}: expected ${ibrahimExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 52, `Out-of-range ayah in Ibrahim ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Ibrahim ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Ibrahim ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 255 && sec.mushafPageStart <= 262,
      `Invalid mushafPageStart in Ibrahim ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(ibrahimCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Ibrahim`);
      ibrahimCovered.add(a);
    }
    ibrahimExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenIbrahimIds.size, ibrahim.sections.length, 'All Ibrahim section IDs must be unique');
  assert.equal(ibrahimExpectedStart - 1, 52, 'Ibrahim sequential end must equal 52');
  assert.equal(ibrahimCovered.size, 52, 'Ibrahim must cover exactly 52 unique ayahs');
  for (let a = 1; a <= 52; a++) {
    assert.equal(ibrahimCovered.has(a), true, `Missing Ibrahim ayah ${a}`);
  }

  // Explicit assertions for Al-Hijr (15: 1..99 per Madinah Mushaf)
  const hijrMeta = surahMap.get(15);
  assert.ok(
    hijrMeta && hijrMeta.number === 15 && hijrMeta.numberOfAyahs === 99 && hijrMeta.startPage === 262,
    'SURAH_META must confirm Al-Hijr has 99 ayahs starting on page 262',
  );
  const hijr = dataset.surahs['15'];
  assert.ok(hijr, 'Al-Hijr (15) thematic data must exist');
  assert.equal(hijr.surahNumber, 15);
  assert.equal(hijr.totalAyahs, 99);
  assert.ok(Array.isArray(hijr.sections) && hijr.sections.length > 0, 'Al-Hijr sections must be non-empty');
  assert.equal(hijr.sections[0].startAyah, 1, 'Al-Hijr thematic coverage must start at Ayah 1');
  assert.equal(hijr.sections.at(-1).endAyah, 99, 'Al-Hijr thematic coverage must end at Ayah 99');

  let hijrExpectedStart = 1;
  const hijrCovered = new Set();
  const seenHijrIds = new Set();
  for (const sec of hijr.sections) {
    assert.ok(typeof sec.id === 'string' && !seenHijrIds.has(sec.id), `Duplicate id in Al-Hijr: ${sec.id}`);
    seenHijrIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Hijr ${sec.id}`);
    assert.equal(
      sec.startAyah,
      hijrExpectedStart,
      `Continuity gap/jump in Al-Hijr at ${sec.id}: expected ${hijrExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 99, `Out-of-range ayah in Al-Hijr ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Hijr ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Hijr ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 262 && sec.mushafPageStart <= 267,
      `Invalid mushafPageStart in Al-Hijr ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(hijrCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Hijr`);
      hijrCovered.add(a);
    }
    hijrExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenHijrIds.size, hijr.sections.length, 'All Al-Hijr section IDs must be unique');
  assert.equal(hijrExpectedStart - 1, 99, 'Al-Hijr sequential end must equal 99');
  assert.equal(hijrCovered.size, 99, 'Al-Hijr must cover exactly 99 unique ayahs');
  for (let a = 1; a <= 99; a++) {
    assert.equal(hijrCovered.has(a), true, `Missing Al-Hijr ayah ${a}`);
  }

  // Explicit assertions for An-Nahl (16: 1..128 per Madinah Mushaf)
  const nahlMeta = surahMap.get(16);
  assert.ok(
    nahlMeta && nahlMeta.number === 16 && nahlMeta.numberOfAyahs === 128 && nahlMeta.startPage === 267,
    'SURAH_META must confirm An-Nahl has 128 ayahs starting on page 267',
  );
  const nahl = dataset.surahs['16'];
  assert.ok(nahl, 'An-Nahl (16) thematic data must exist');
  assert.equal(nahl.surahNumber, 16);
  assert.equal(nahl.totalAyahs, 128);
  assert.ok(Array.isArray(nahl.sections) && nahl.sections.length > 0, 'An-Nahl sections must be non-empty');
  assert.equal(nahl.sections[0].startAyah, 1, 'An-Nahl thematic coverage must start at Ayah 1');
  assert.equal(nahl.sections.at(-1).endAyah, 128, 'An-Nahl thematic coverage must end at Ayah 128');

  let nahlExpectedStart = 1;
  const nahlCovered = new Set();
  const seenNahlIds = new Set();
  for (const sec of nahl.sections) {
    assert.ok(typeof sec.id === 'string' && !seenNahlIds.has(sec.id), `Duplicate id in An-Nahl: ${sec.id}`);
    seenNahlIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in An-Nahl ${sec.id}`);
    assert.equal(
      sec.startAyah,
      nahlExpectedStart,
      `Continuity gap/jump in An-Nahl at ${sec.id}: expected ${nahlExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 128, `Out-of-range ayah in An-Nahl ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in An-Nahl ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in An-Nahl ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 267 && sec.mushafPageStart <= 281,
      `Invalid mushafPageStart in An-Nahl ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(nahlCovered.has(a), false, `Duplicate/overlapping ayah ${a} in An-Nahl`);
      nahlCovered.add(a);
    }
    nahlExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenNahlIds.size, nahl.sections.length, 'All An-Nahl section IDs must be unique');
  assert.equal(nahlExpectedStart - 1, 128, 'An-Nahl sequential end must equal 128');
  assert.equal(nahlCovered.size, 128, 'An-Nahl must cover exactly 128 unique ayahs');
  for (let a = 1; a <= 128; a++) {
    assert.equal(nahlCovered.has(a), true, `Missing An-Nahl ayah ${a}`);
  }

  // Explicit assertions for Al-Isra (17: 1..111 per Madinah Mushaf)
  const israMeta = surahMap.get(17);
  assert.ok(
    israMeta && israMeta.number === 17 && israMeta.numberOfAyahs === 111 && israMeta.startPage === 282,
    'SURAH_META must confirm Al-Isra has 111 ayahs starting on page 282',
  );
  const isra = dataset.surahs['17'];
  assert.ok(isra, 'Al-Isra (17) thematic data must exist');
  assert.equal(isra.surahNumber, 17);
  assert.equal(isra.totalAyahs, 111);
  assert.ok(Array.isArray(isra.sections) && isra.sections.length > 0, 'Al-Isra sections must be non-empty');
  assert.equal(isra.sections[0].startAyah, 1, 'Al-Isra thematic coverage must start at Ayah 1');
  assert.equal(isra.sections.at(-1).endAyah, 111, 'Al-Isra thematic coverage must end at Ayah 111');

  let israExpectedStart = 1;
  const israCovered = new Set();
  const seenIsraIds = new Set();
  for (const sec of isra.sections) {
    assert.ok(typeof sec.id === 'string' && !seenIsraIds.has(sec.id), `Duplicate id in Al-Isra: ${sec.id}`);
    seenIsraIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Isra ${sec.id}`);
    assert.equal(
      sec.startAyah,
      israExpectedStart,
      `Continuity gap/jump in Al-Isra at ${sec.id}: expected ${israExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 111, `Out-of-range ayah in Al-Isra ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Isra ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Isra ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 282 && sec.mushafPageStart <= 293,
      `Invalid mushafPageStart in Al-Isra ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(israCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Isra`);
      israCovered.add(a);
    }
    israExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenIsraIds.size, isra.sections.length, 'All Al-Isra section IDs must be unique');
  assert.equal(israExpectedStart - 1, 111, 'Al-Isra sequential end must equal 111');
  assert.equal(israCovered.size, 111, 'Al-Isra must cover exactly 111 unique ayahs');
  for (let a = 1; a <= 111; a++) {
    assert.equal(israCovered.has(a), true, `Missing Al-Isra ayah ${a}`);
  }

  // Explicit assertions for Al-Kahf (18: 1..110 per Madinah Mushaf)
  const kahfMeta = surahMap.get(18);
  assert.ok(
    kahfMeta && kahfMeta.number === 18 && kahfMeta.numberOfAyahs === 110 && kahfMeta.startPage === 293,
    'SURAH_META must confirm Al-Kahf has 110 ayahs starting on page 293',
  );
  const kahf = dataset.surahs['18'];
  assert.ok(kahf, 'Al-Kahf (18) thematic data must exist');
  assert.equal(kahf.surahNumber, 18);
  assert.equal(kahf.totalAyahs, 110);
  assert.ok(Array.isArray(kahf.sections) && kahf.sections.length > 0, 'Al-Kahf sections must be non-empty');
  assert.equal(kahf.sections[0].startAyah, 1, 'Al-Kahf thematic coverage must start at Ayah 1');
  assert.equal(kahf.sections.at(-1).endAyah, 110, 'Al-Kahf thematic coverage must end at Ayah 110');

  let kahfExpectedStart = 1;
  const kahfCovered = new Set();
  const seenKahfIds = new Set();
  for (const sec of kahf.sections) {
    assert.ok(typeof sec.id === 'string' && !seenKahfIds.has(sec.id), `Duplicate id in Al-Kahf: ${sec.id}`);
    seenKahfIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Kahf ${sec.id}`);
    assert.equal(
      sec.startAyah,
      kahfExpectedStart,
      `Continuity gap/jump in Al-Kahf at ${sec.id}: expected ${kahfExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 110, `Out-of-range ayah in Al-Kahf ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Kahf ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Kahf ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 293 && sec.mushafPageStart <= 304,
      `Invalid mushafPageStart in Al-Kahf ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(kahfCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Kahf`);
      kahfCovered.add(a);
    }
    kahfExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenKahfIds.size, kahf.sections.length, 'All Al-Kahf section IDs must be unique');
  assert.equal(kahfExpectedStart - 1, 110, 'Al-Kahf sequential end must equal 110');
  assert.equal(kahfCovered.size, 110, 'Al-Kahf must cover exactly 110 unique ayahs');
  for (let a = 1; a <= 110; a++) {
    assert.equal(kahfCovered.has(a), true, `Missing Al-Kahf ayah ${a}`);
  }

  // Explicit assertions for Maryam (19: 1..98 per Madinah Mushaf)
  const maryamMeta = surahMap.get(19);
  assert.ok(
    maryamMeta && maryamMeta.number === 19 && maryamMeta.numberOfAyahs === 98 && maryamMeta.startPage === 305,
    'SURAH_META must confirm Maryam has 98 ayahs starting on page 305',
  );
  const maryam = dataset.surahs['19'];
  assert.ok(maryam, 'Maryam (19) thematic data must exist');
  assert.equal(maryam.surahNumber, 19);
  assert.equal(maryam.totalAyahs, 98);
  assert.ok(Array.isArray(maryam.sections) && maryam.sections.length > 0, 'Maryam sections must be non-empty');
  assert.equal(maryam.sections[0].startAyah, 1, 'Maryam thematic coverage must start at Ayah 1');
  assert.equal(maryam.sections.at(-1).endAyah, 98, 'Maryam thematic coverage must end at Ayah 98');

  let maryamExpectedStart = 1;
  const maryamCovered = new Set();
  const seenMaryamIds = new Set();
  for (const sec of maryam.sections) {
    assert.ok(typeof sec.id === 'string' && !seenMaryamIds.has(sec.id), `Duplicate id in Maryam: ${sec.id}`);
    seenMaryamIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Maryam ${sec.id}`);
    assert.equal(
      sec.startAyah,
      maryamExpectedStart,
      `Continuity gap/jump in Maryam at ${sec.id}: expected ${maryamExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 98, `Out-of-range ayah in Maryam ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Maryam ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Maryam ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 305 && sec.mushafPageStart <= 312,
      `Invalid mushafPageStart in Maryam ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(maryamCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Maryam`);
      maryamCovered.add(a);
    }
    maryamExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenMaryamIds.size, maryam.sections.length, 'All Maryam section IDs must be unique');
  assert.equal(maryamExpectedStart - 1, 98, 'Maryam sequential end must equal 98');
  assert.equal(maryamCovered.size, 98, 'Maryam must cover exactly 98 unique ayahs');
  for (let a = 1; a <= 98; a++) {
    assert.equal(maryamCovered.has(a), true, `Missing Maryam ayah ${a}`);
  }

  // Explicit assertions for Taa-Haa (20: 1..135 per Madinah Mushaf)
  const tahaMeta = surahMap.get(20);
  assert.ok(
    tahaMeta && tahaMeta.number === 20 && tahaMeta.numberOfAyahs === 135 && tahaMeta.startPage === 312,
    'SURAH_META must confirm Taa-Haa has 135 ayahs starting on page 312',
  );
  const taha = dataset.surahs['20'];
  assert.ok(taha, 'Taa-Haa (20) thematic data must exist');
  assert.equal(taha.surahNumber, 20);
  assert.equal(taha.totalAyahs, 135);
  assert.ok(Array.isArray(taha.sections) && taha.sections.length > 0, 'Taa-Haa sections must be non-empty');
  assert.equal(taha.sections[0].startAyah, 1, 'Taa-Haa thematic coverage must start at Ayah 1');
  assert.equal(taha.sections.at(-1).endAyah, 135, 'Taa-Haa thematic coverage must end at Ayah 135');

  let tahaExpectedStart = 1;
  const tahaCovered = new Set();
  const seenTahaIds = new Set();
  for (const sec of taha.sections) {
    assert.ok(typeof sec.id === 'string' && !seenTahaIds.has(sec.id), `Duplicate id in Taa-Haa: ${sec.id}`);
    seenTahaIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Taa-Haa ${sec.id}`);
    assert.equal(
      sec.startAyah,
      tahaExpectedStart,
      `Continuity gap/jump in Taa-Haa at ${sec.id}: expected ${tahaExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 135, `Out-of-range ayah in Taa-Haa ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Taa-Haa ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Taa-Haa ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 312 && sec.mushafPageStart <= 321,
      `Invalid mushafPageStart in Taa-Haa ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(tahaCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Taa-Haa`);
      tahaCovered.add(a);
    }
    tahaExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenTahaIds.size, taha.sections.length, 'All Taa-Haa section IDs must be unique');
  assert.equal(tahaExpectedStart - 1, 135, 'Taa-Haa sequential end must equal 135');
  assert.equal(tahaCovered.size, 135, 'Taa-Haa must cover exactly 135 unique ayahs');
  for (let a = 1; a <= 135; a++) {
    assert.equal(tahaCovered.has(a), true, `Missing Taa-Haa ayah ${a}`);
  }

  // Explicit assertions for Al-Anbiyaa (21: 1..112 per Madinah Mushaf)
  const anbiyaaMeta = surahMap.get(21);
  assert.ok(
    anbiyaaMeta && anbiyaaMeta.number === 21 && anbiyaaMeta.numberOfAyahs === 112 && anbiyaaMeta.startPage === 322,
    'SURAH_META must confirm Al-Anbiyaa has 112 ayahs starting on page 322',
  );
  const anbiyaa = dataset.surahs['21'];
  assert.ok(anbiyaa, 'Al-Anbiyaa (21) thematic data must exist');
  assert.equal(anbiyaa.surahNumber, 21);
  assert.equal(anbiyaa.totalAyahs, 112);
  assert.ok(Array.isArray(anbiyaa.sections) && anbiyaa.sections.length > 0, 'Al-Anbiyaa sections must be non-empty');
  assert.equal(anbiyaa.sections[0].startAyah, 1, 'Al-Anbiyaa thematic coverage must start at Ayah 1');
  assert.equal(anbiyaa.sections.at(-1).endAyah, 112, 'Al-Anbiyaa thematic coverage must end at Ayah 112');

  let anbiyaaExpectedStart = 1;
  const anbiyaaCovered = new Set();
  const seenAnbiyaaIds = new Set();
  for (const sec of anbiyaa.sections) {
    assert.ok(typeof sec.id === 'string' && !seenAnbiyaaIds.has(sec.id), `Duplicate id in Al-Anbiyaa: ${sec.id}`);
    seenAnbiyaaIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Anbiyaa ${sec.id}`);
    assert.equal(
      sec.startAyah,
      anbiyaaExpectedStart,
      `Continuity gap/jump in Al-Anbiyaa at ${sec.id}: expected ${anbiyaaExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 112, `Out-of-range ayah in Al-Anbiyaa ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Anbiyaa ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Anbiyaa ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 322 && sec.mushafPageStart <= 331,
      `Invalid mushafPageStart in Al-Anbiyaa ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(anbiyaaCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Anbiyaa`);
      anbiyaaCovered.add(a);
    }
    anbiyaaExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenAnbiyaaIds.size, anbiyaa.sections.length, 'All Al-Anbiyaa section IDs must be unique');
  assert.equal(anbiyaaExpectedStart - 1, 112, 'Al-Anbiyaa sequential end must equal 112');
  assert.equal(anbiyaaCovered.size, 112, 'Al-Anbiyaa must cover exactly 112 unique ayahs');
  for (let a = 1; a <= 112; a++) {
    assert.equal(anbiyaaCovered.has(a), true, `Missing Al-Anbiyaa ayah ${a}`);
  }

  // Explicit assertions for Al-Hajj (22: 1..78 per Madinah Mushaf)
  const hajjMeta = surahMap.get(22);
  assert.ok(
    hajjMeta && hajjMeta.number === 22 && hajjMeta.numberOfAyahs === 78 && hajjMeta.startPage === 332,
    'SURAH_META must confirm Al-Hajj has 78 ayahs starting on page 332',
  );
  const hajj = dataset.surahs['22'];
  assert.ok(hajj, 'Al-Hajj (22) thematic data must exist');
  assert.equal(hajj.surahNumber, 22);
  assert.equal(hajj.totalAyahs, 78);
  assert.ok(Array.isArray(hajj.sections) && hajj.sections.length > 0, 'Al-Hajj sections must be non-empty');
  assert.equal(hajj.sections[0].startAyah, 1, 'Al-Hajj thematic coverage must start at Ayah 1');
  assert.equal(hajj.sections.at(-1).endAyah, 78, 'Al-Hajj thematic coverage must end at Ayah 78');

  let hajjExpectedStart = 1;
  const hajjCovered = new Set();
  const seenHajjIds = new Set();
  for (const sec of hajj.sections) {
    assert.ok(typeof sec.id === 'string' && !seenHajjIds.has(sec.id), `Duplicate id in Al-Hajj: ${sec.id}`);
    seenHajjIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Hajj ${sec.id}`);
    assert.equal(
      sec.startAyah,
      hajjExpectedStart,
      `Continuity gap/jump in Al-Hajj at ${sec.id}: expected ${hajjExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 78, `Out-of-range ayah in Al-Hajj ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Hajj ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Hajj ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 332 && sec.mushafPageStart <= 341,
      `Invalid mushafPageStart in Al-Hajj ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(hajjCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Hajj`);
      hajjCovered.add(a);
    }
    hajjExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenHajjIds.size, hajj.sections.length, 'All Al-Hajj section IDs must be unique');
  assert.equal(hajjExpectedStart - 1, 78, 'Al-Hajj sequential end must equal 78');
  assert.equal(hajjCovered.size, 78, 'Al-Hajj must cover exactly 78 unique ayahs');
  for (let a = 1; a <= 78; a++) {
    assert.equal(hajjCovered.has(a), true, `Missing Al-Hajj ayah ${a}`);
  }

  // Explicit assertions for Al-Muminoon (23: 1..118 per Madinah Mushaf)
  const muminoonMeta = surahMap.get(23);
  assert.ok(
    muminoonMeta && muminoonMeta.number === 23 && muminoonMeta.numberOfAyahs === 118 && muminoonMeta.startPage === 342,
    'SURAH_META must confirm Al-Muminoon has 118 ayahs starting on page 342',
  );
  const muminoon = dataset.surahs['23'];
  assert.ok(muminoon, 'Al-Muminoon (23) thematic data must exist');
  assert.equal(muminoon.surahNumber, 23);
  assert.equal(muminoon.totalAyahs, 118);
  assert.ok(Array.isArray(muminoon.sections) && muminoon.sections.length > 0, 'Al-Muminoon sections must be non-empty');
  assert.equal(muminoon.sections[0].startAyah, 1, 'Al-Muminoon thematic coverage must start at Ayah 1');
  assert.equal(muminoon.sections.at(-1).endAyah, 118, 'Al-Muminoon thematic coverage must end at Ayah 118');

  let muminoonExpectedStart = 1;
  const muminoonCovered = new Set();
  const seenMuminoonIds = new Set();
  for (const sec of muminoon.sections) {
    assert.ok(typeof sec.id === 'string' && !seenMuminoonIds.has(sec.id), `Duplicate id in Al-Muminoon: ${sec.id}`);
    seenMuminoonIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Muminoon ${sec.id}`);
    assert.equal(
      sec.startAyah,
      muminoonExpectedStart,
      `Continuity gap/jump in Al-Muminoon at ${sec.id}: expected ${muminoonExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 118, `Out-of-range ayah in Al-Muminoon ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Muminoon ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Muminoon ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 342 && sec.mushafPageStart <= 349,
      `Invalid mushafPageStart in Al-Muminoon ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(muminoonCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Muminoon`);
      muminoonCovered.add(a);
    }
    muminoonExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenMuminoonIds.size, muminoon.sections.length, 'All Al-Muminoon section IDs must be unique');
  assert.equal(muminoonExpectedStart - 1, 118, 'Al-Muminoon sequential end must equal 118');
  assert.equal(muminoonCovered.size, 118, 'Al-Muminoon must cover exactly 118 unique ayahs');
  for (let a = 1; a <= 118; a++) {
    assert.equal(muminoonCovered.has(a), true, `Missing Al-Muminoon ayah ${a}`);
  }

  // Explicit assertions for An-Noor (24: 1..64 per Madinah Mushaf)
  const noorMeta = surahMap.get(24);
  assert.ok(
    noorMeta && noorMeta.number === 24 && noorMeta.numberOfAyahs === 64 && noorMeta.startPage === 350,
    'SURAH_META must confirm An-Noor has 64 ayahs starting on page 350',
  );
  const noor = dataset.surahs['24'];
  assert.ok(noor, 'An-Noor (24) thematic data must exist');
  assert.equal(noor.surahNumber, 24);
  assert.equal(noor.totalAyahs, 64);
  assert.ok(Array.isArray(noor.sections) && noor.sections.length > 0, 'An-Noor sections must be non-empty');
  assert.equal(noor.sections[0].startAyah, 1, 'An-Noor thematic coverage must start at Ayah 1');
  assert.equal(noor.sections.at(-1).endAyah, 64, 'An-Noor thematic coverage must end at Ayah 64');

  let noorExpectedStart = 1;
  const noorCovered = new Set();
  const seenNoorIds = new Set();
  for (const sec of noor.sections) {
    assert.ok(typeof sec.id === 'string' && !seenNoorIds.has(sec.id), `Duplicate id in An-Noor: ${sec.id}`);
    seenNoorIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in An-Noor ${sec.id}`);
    assert.equal(
      sec.startAyah,
      noorExpectedStart,
      `Continuity gap/jump in An-Noor at ${sec.id}: expected ${noorExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 64, `Out-of-range ayah in An-Noor ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in An-Noor ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in An-Noor ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 350 && sec.mushafPageStart <= 359,
      `Invalid mushafPageStart in An-Noor ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(noorCovered.has(a), false, `Duplicate/overlapping ayah ${a} in An-Noor`);
      noorCovered.add(a);
    }
    noorExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenNoorIds.size, noor.sections.length, 'All An-Noor section IDs must be unique');
  assert.equal(noorExpectedStart - 1, 64, 'An-Noor sequential end must equal 64');
  assert.equal(noorCovered.size, 64, 'An-Noor must cover exactly 64 unique ayahs');
  for (let a = 1; a <= 64; a++) {
    assert.equal(noorCovered.has(a), true, `Missing An-Noor ayah ${a}`);
  }

  // Explicit assertions for Al-Furqaan (25: 1..77 per Madinah Mushaf)
  const furqaanMeta = surahMap.get(25);
  assert.ok(
    furqaanMeta && furqaanMeta.number === 25 && furqaanMeta.numberOfAyahs === 77 && furqaanMeta.startPage === 359,
    'SURAH_META must confirm Al-Furqaan has 77 ayahs starting on page 359',
  );
  const furqaan = dataset.surahs['25'];
  assert.ok(furqaan, 'Al-Furqaan (25) thematic data must exist');
  assert.equal(furqaan.surahNumber, 25);
  assert.equal(furqaan.totalAyahs, 77);
  assert.ok(Array.isArray(furqaan.sections) && furqaan.sections.length > 0, 'Al-Furqaan sections must be non-empty');
  assert.equal(furqaan.sections[0].startAyah, 1, 'Al-Furqaan thematic coverage must start at Ayah 1');
  assert.equal(furqaan.sections.at(-1).endAyah, 77, 'Al-Furqaan thematic coverage must end at Ayah 77');

  let furqaanExpectedStart = 1;
  const furqaanCovered = new Set();
  const seenFurqaanIds = new Set();
  for (const sec of furqaan.sections) {
    assert.ok(typeof sec.id === 'string' && !seenFurqaanIds.has(sec.id), `Duplicate id in Al-Furqaan: ${sec.id}`);
    seenFurqaanIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Furqaan ${sec.id}`);
    assert.equal(
      sec.startAyah,
      furqaanExpectedStart,
      `Continuity gap/jump in Al-Furqaan at ${sec.id}: expected ${furqaanExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 77, `Out-of-range ayah in Al-Furqaan ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Furqaan ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Furqaan ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 359 && sec.mushafPageStart <= 366,
      `Invalid mushafPageStart in Al-Furqaan ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(furqaanCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Furqaan`);
      furqaanCovered.add(a);
    }
    furqaanExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenFurqaanIds.size, furqaan.sections.length, 'All Al-Furqaan section IDs must be unique');
  assert.equal(furqaanExpectedStart - 1, 77, 'Al-Furqaan sequential end must equal 77');
  assert.equal(furqaanCovered.size, 77, 'Al-Furqaan must cover exactly 77 unique ayahs');
  for (let a = 1; a <= 77; a++) {
    assert.equal(furqaanCovered.has(a), true, `Missing Al-Furqaan ayah ${a}`);
  }

  // Explicit assertions for Ash-Shu'araa (26: 1..227 per Madinah Mushaf)
  const shuaraaMeta = surahMap.get(26);
  assert.ok(
    shuaraaMeta && shuaraaMeta.number === 26 && shuaraaMeta.numberOfAyahs === 227 && shuaraaMeta.startPage === 367,
    "SURAH_META must confirm Ash-Shu'araa has 227 ayahs starting on page 367",
  );
  const shuaraa = dataset.surahs['26'];
  assert.ok(shuaraa, "Ash-Shu'araa (26) thematic data must exist");
  assert.equal(shuaraa.surahNumber, 26);
  assert.equal(shuaraa.totalAyahs, 227);
  assert.ok(Array.isArray(shuaraa.sections) && shuaraa.sections.length > 0, "Ash-Shu'araa sections must be non-empty");
  assert.equal(shuaraa.sections[0].startAyah, 1, "Ash-Shu'araa thematic coverage must start at Ayah 1");
  assert.equal(shuaraa.sections.at(-1).endAyah, 227, "Ash-Shu'araa thematic coverage must end at Ayah 227");

  let shuaraaExpectedStart = 1;
  const shuaraaCovered = new Set();
  const seenShuaraaIds = new Set();
  for (const sec of shuaraa.sections) {
    assert.ok(typeof sec.id === 'string' && !seenShuaraaIds.has(sec.id), `Duplicate id in Ash-Shu'araa: ${sec.id}`);
    seenShuaraaIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Ash-Shu'araa ${sec.id}`);
    assert.equal(
      sec.startAyah,
      shuaraaExpectedStart,
      `Continuity gap/jump in Ash-Shu'araa at ${sec.id}: expected ${shuaraaExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 227, `Out-of-range ayah in Ash-Shu'araa ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Ash-Shu'araa ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Ash-Shu'araa ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 367 && sec.mushafPageStart <= 376,
      `Invalid mushafPageStart in Ash-Shu'araa ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(shuaraaCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Ash-Shu'araa`);
      shuaraaCovered.add(a);
    }
    shuaraaExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenShuaraaIds.size, shuaraa.sections.length, "All Ash-Shu'araa section IDs must be unique");
  assert.equal(shuaraaExpectedStart - 1, 227, "Ash-Shu'araa sequential end must equal 227");
  assert.equal(shuaraaCovered.size, 227, "Ash-Shu'araa must cover exactly 227 unique ayahs");
  for (let a = 1; a <= 227; a++) {
    assert.equal(shuaraaCovered.has(a), true, `Missing Ash-Shu'araa ayah ${a}`);
  }

  // Explicit assertions for An-Naml (27: 1..93 per Madinah Mushaf)
  const namlMeta = surahMap.get(27);
  assert.ok(
    namlMeta && namlMeta.number === 27 && namlMeta.numberOfAyahs === 93 && namlMeta.startPage === 377,
    'SURAH_META must confirm An-Naml has 93 ayahs starting on page 377',
  );
  const naml = dataset.surahs['27'];
  assert.ok(naml, 'An-Naml (27) thematic data must exist');
  assert.equal(naml.surahNumber, 27);
  assert.equal(naml.totalAyahs, 93);
  assert.ok(Array.isArray(naml.sections) && naml.sections.length > 0, 'An-Naml sections must be non-empty');
  assert.equal(naml.sections[0].startAyah, 1, 'An-Naml thematic coverage must start at Ayah 1');
  assert.equal(naml.sections.at(-1).endAyah, 93, 'An-Naml thematic coverage must end at Ayah 93');

  let namlExpectedStart = 1;
  const namlCovered = new Set();
  const seenNamlIds = new Set();
  for (const sec of naml.sections) {
    assert.ok(typeof sec.id === 'string' && /^nm-\d{3}$/.test(sec.id) && !seenNamlIds.has(sec.id), `Invalid or duplicate id in An-Naml: ${sec.id}`);
    seenNamlIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in An-Naml ${sec.id}`);
    assert.equal(
      sec.startAyah,
      namlExpectedStart,
      `Continuity gap/jump in An-Naml at ${sec.id}: expected ${namlExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 93, `Out-of-range ayah in An-Naml ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in An-Naml ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in An-Naml ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 377 && sec.mushafPageStart <= 385,
      `Invalid mushafPageStart in An-Naml ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(namlCovered.has(a), false, `Duplicate/overlapping ayah ${a} in An-Naml`);
      namlCovered.add(a);
    }
    namlExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenNamlIds.size, naml.sections.length, 'All An-Naml section IDs must be unique');
  assert.equal(namlExpectedStart - 1, 93, 'An-Naml sequential end must equal 93');
  assert.equal(namlCovered.size, 93, 'An-Naml must cover exactly 93 unique ayahs');
  for (let a = 1; a <= 93; a++) {
    assert.equal(namlCovered.has(a), true, `Missing An-Naml ayah ${a}`);
  }

  // Explicit assertions for Al-Qasas (28: 1..88 per Madinah Mushaf)
  const qasasMeta = surahMap.get(28);
  assert.ok(
    qasasMeta && qasasMeta.number === 28 && qasasMeta.numberOfAyahs === 88 && qasasMeta.startPage === 385,
    'SURAH_META must confirm Al-Qasas has 88 ayahs starting on page 385',
  );
  const qasas = dataset.surahs['28'];
  assert.ok(qasas, 'Al-Qasas (28) thematic data must exist');
  assert.equal(qasas.surahNumber, 28);
  assert.equal(qasas.totalAyahs, 88);
  assert.ok(Array.isArray(qasas.sections) && qasas.sections.length > 0, 'Al-Qasas sections must be non-empty');
  assert.equal(qasas.sections[0].startAyah, 1, 'Al-Qasas thematic coverage must start at Ayah 1');
  assert.equal(qasas.sections.at(-1).endAyah, 88, 'Al-Qasas thematic coverage must end at Ayah 88');

  let qasasExpectedStart = 1;
  const qasasCovered = new Set();
  const seenQasasIds = new Set();
  for (const sec of qasas.sections) {
    assert.ok(typeof sec.id === 'string' && /^qs-\d{3}$/.test(sec.id) && !seenQasasIds.has(sec.id), `Invalid or duplicate id in Al-Qasas: ${sec.id}`);
    seenQasasIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Qasas ${sec.id}`);
    assert.equal(
      sec.startAyah,
      qasasExpectedStart,
      `Continuity gap/jump in Al-Qasas at ${sec.id}: expected ${qasasExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 88, `Out-of-range ayah in Al-Qasas ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Qasas ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Qasas ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 385 && sec.mushafPageStart <= 396,
      `Invalid mushafPageStart in Al-Qasas ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(qasasCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Qasas`);
      qasasCovered.add(a);
    }
    qasasExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenQasasIds.size, qasas.sections.length, 'All Al-Qasas section IDs must be unique');
  assert.equal(qasasExpectedStart - 1, 88, 'Al-Qasas sequential end must equal 88');
  assert.equal(qasasCovered.size, 88, 'Al-Qasas must cover exactly 88 unique ayahs');
  for (let a = 1; a <= 88; a++) {
    assert.equal(qasasCovered.has(a), true, `Missing Al-Qasas ayah ${a}`);
  }

  // Explicit assertions for Al-Ankaboot (29: 1..69 per Madinah Mushaf)
  const ankabootMeta = surahMap.get(29);
  assert.ok(
    ankabootMeta && ankabootMeta.number === 29 && ankabootMeta.numberOfAyahs === 69 && ankabootMeta.startPage === 396,
    'SURAH_META must confirm Al-Ankaboot has 69 ayahs starting on page 396',
  );
  const ankaboot = dataset.surahs['29'];
  assert.ok(ankaboot, 'Al-Ankaboot (29) thematic data must exist');
  assert.equal(ankaboot.surahNumber, 29);
  assert.equal(ankaboot.totalAyahs, 69);
  assert.ok(Array.isArray(ankaboot.sections) && ankaboot.sections.length > 0, 'Al-Ankaboot sections must be non-empty');
  assert.equal(ankaboot.sections[0].startAyah, 1, 'Al-Ankaboot thematic coverage must start at Ayah 1');
  assert.equal(ankaboot.sections.at(-1).endAyah, 69, 'Al-Ankaboot thematic coverage must end at Ayah 69');

  let ankabootExpectedStart = 1;
  const ankabootCovered = new Set();
  const seenAnkabootIds = new Set();
  for (const sec of ankaboot.sections) {
    assert.ok(typeof sec.id === 'string' && /^ak-\d{3}$/.test(sec.id) && !seenAnkabootIds.has(sec.id), `Invalid or duplicate id in Al-Ankaboot: ${sec.id}`);
    seenAnkabootIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Ankaboot ${sec.id}`);
    assert.equal(
      sec.startAyah,
      ankabootExpectedStart,
      `Continuity gap/jump in Al-Ankaboot at ${sec.id}: expected ${ankabootExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 69, `Out-of-range ayah in Al-Ankaboot ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Ankaboot ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Ankaboot ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 396 && sec.mushafPageStart <= 404,
      `Invalid mushafPageStart in Al-Ankaboot ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(ankabootCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Ankaboot`);
      ankabootCovered.add(a);
    }
    ankabootExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenAnkabootIds.size, ankaboot.sections.length, 'All Al-Ankaboot section IDs must be unique');
  assert.equal(ankabootExpectedStart - 1, 69, 'Al-Ankaboot sequential end must equal 69');
  assert.equal(ankabootCovered.size, 69, 'Al-Ankaboot must cover exactly 69 unique ayahs');
  for (let a = 1; a <= 69; a++) {
    assert.equal(ankabootCovered.has(a), true, `Missing Al-Ankaboot ayah ${a}`);
  }

  // Explicit assertions for Ar-Room (30: 1..60 per Madinah Mushaf)
  const roomMeta = surahMap.get(30);
  assert.ok(
    roomMeta && roomMeta.number === 30 && roomMeta.numberOfAyahs === 60 && roomMeta.startPage === 404,
    'SURAH_META must confirm Ar-Room has 60 ayahs starting on page 404',
  );
  const room = dataset.surahs['30'];
  assert.ok(room, 'Ar-Room (30) thematic data must exist');
  assert.equal(room.surahNumber, 30);
  assert.equal(room.totalAyahs, 60);
  assert.ok(Array.isArray(room.sections) && room.sections.length > 0, 'Ar-Room sections must be non-empty');
  assert.equal(room.sections[0].startAyah, 1, 'Ar-Room thematic coverage must start at Ayah 1');
  assert.equal(room.sections.at(-1).endAyah, 60, 'Ar-Room thematic coverage must end at Ayah 60');

  let roomExpectedStart = 1;
  const roomCovered = new Set();
  const seenRoomIds = new Set();
  for (const sec of room.sections) {
    assert.ok(typeof sec.id === 'string' && /^rm-\d{3}$/.test(sec.id) && !seenRoomIds.has(sec.id), `Invalid or duplicate id in Ar-Room: ${sec.id}`);
    seenRoomIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Ar-Room ${sec.id}`);
    assert.equal(
      sec.startAyah,
      roomExpectedStart,
      `Continuity gap/jump in Ar-Room at ${sec.id}: expected ${roomExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 60, `Out-of-range ayah in Ar-Room ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Ar-Room ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Ar-Room ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 404 && sec.mushafPageStart <= 410,
      `Invalid mushafPageStart in Ar-Room ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(roomCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Ar-Room`);
      roomCovered.add(a);
    }
    roomExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenRoomIds.size, room.sections.length, 'All Ar-Room section IDs must be unique');
  assert.equal(roomExpectedStart - 1, 60, 'Ar-Room sequential end must equal 60');
  assert.equal(roomCovered.size, 60, 'Ar-Room must cover exactly 60 unique ayahs');
  for (let a = 1; a <= 60; a++) {
    assert.equal(roomCovered.has(a), true, `Missing Ar-Room ayah ${a}`);
  }

  // Explicit assertions for Luqman (31: 1..34 per Madinah Mushaf)
  const luqmanMeta = surahMap.get(31);
  assert.ok(
    luqmanMeta && luqmanMeta.number === 31 && luqmanMeta.numberOfAyahs === 34 && luqmanMeta.startPage === 411,
    'SURAH_META must confirm Luqman has 34 ayahs starting on page 411',
  );
  const luqman = dataset.surahs['31'];
  assert.ok(luqman, 'Luqman (31) thematic data must exist');
  assert.equal(luqman.surahNumber, 31);
  assert.equal(luqman.totalAyahs, 34);
  assert.ok(Array.isArray(luqman.sections) && luqman.sections.length > 0, 'Luqman sections must be non-empty');
  assert.equal(luqman.sections[0].startAyah, 1, 'Luqman thematic coverage must start at Ayah 1');
  assert.equal(luqman.sections.at(-1).endAyah, 34, 'Luqman thematic coverage must end at Ayah 34');

  let luqmanExpectedStart = 1;
  const luqmanCovered = new Set();
  const seenLuqmanIds = new Set();
  for (const sec of luqman.sections) {
    assert.ok(typeof sec.id === 'string' && /^lq-\d{3}$/.test(sec.id) && !seenLuqmanIds.has(sec.id), `Invalid or duplicate id in Luqman: ${sec.id}`);
    seenLuqmanIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Luqman ${sec.id}`);
    assert.equal(
      sec.startAyah,
      luqmanExpectedStart,
      `Continuity gap/jump in Luqman at ${sec.id}: expected ${luqmanExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 34, `Out-of-range ayah in Luqman ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Luqman ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Luqman ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 411 && sec.mushafPageStart <= 414,
      `Invalid mushafPageStart in Luqman ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(luqmanCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Luqman`);
      luqmanCovered.add(a);
    }
    luqmanExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenLuqmanIds.size, luqman.sections.length, 'All Luqman section IDs must be unique');
  assert.equal(luqmanExpectedStart - 1, 34, 'Luqman sequential end must equal 34');
  assert.equal(luqmanCovered.size, 34, 'Luqman must cover exactly 34 unique ayahs');
  for (let a = 1; a <= 34; a++) {
    assert.equal(luqmanCovered.has(a), true, `Missing Luqman ayah ${a}`);
  }

  // Explicit assertions for As-Sajda (32: 1..30 per Madinah Mushaf)
  const sajdaMeta = surahMap.get(32);
  assert.ok(
    sajdaMeta && sajdaMeta.number === 32 && sajdaMeta.numberOfAyahs === 30 && sajdaMeta.startPage === 415,
    'SURAH_META must confirm As-Sajda has 30 ayahs starting on page 415',
  );
  const sajda = dataset.surahs['32'];
  assert.ok(sajda, 'As-Sajda (32) thematic data must exist');
  assert.equal(sajda.surahNumber, 32);
  assert.equal(sajda.totalAyahs, 30);
  assert.ok(Array.isArray(sajda.sections) && sajda.sections.length > 0, 'As-Sajda sections must be non-empty');
  assert.equal(sajda.sections[0].startAyah, 1, 'As-Sajda thematic coverage must start at Ayah 1');
  assert.equal(sajda.sections.at(-1).endAyah, 30, 'As-Sajda thematic coverage must end at Ayah 30');

  let sajdaExpectedStart = 1;
  const sajdaCovered = new Set();
  const seenSajdaIds = new Set();
  for (const sec of sajda.sections) {
    assert.ok(typeof sec.id === 'string' && /^sj-\d{3}$/.test(sec.id) && !seenSajdaIds.has(sec.id), `Invalid or duplicate id in As-Sajda: ${sec.id}`);
    seenSajdaIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in As-Sajda ${sec.id}`);
    assert.equal(
      sec.startAyah,
      sajdaExpectedStart,
      `Continuity gap/jump in As-Sajda at ${sec.id}: expected ${sajdaExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 30, `Out-of-range ayah in As-Sajda ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in As-Sajda ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in As-Sajda ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 415 && sec.mushafPageStart <= 417,
      `Invalid mushafPageStart in As-Sajda ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(sajdaCovered.has(a), false, `Duplicate/overlapping ayah ${a} in As-Sajda`);
      sajdaCovered.add(a);
    }
    sajdaExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenSajdaIds.size, sajda.sections.length, 'All As-Sajda section IDs must be unique');
  assert.equal(sajdaExpectedStart - 1, 30, 'As-Sajda sequential end must equal 30');
  assert.equal(sajdaCovered.size, 30, 'As-Sajda must cover exactly 30 unique ayahs');
  for (let a = 1; a <= 30; a++) {
    assert.equal(sajdaCovered.has(a), true, `Missing As-Sajda ayah ${a}`);
  }

  // Explicit assertions for Al-Ahzaab (33: 1..73 per Madinah Mushaf)
  const ahzaabMeta = surahMap.get(33);
  assert.ok(
    ahzaabMeta && ahzaabMeta.number === 33 && ahzaabMeta.numberOfAyahs === 73 && ahzaabMeta.startPage === 418,
    'SURAH_META must confirm Al-Ahzaab has 73 ayahs starting on page 418',
  );
  const ahzaab = dataset.surahs['33'];
  assert.ok(ahzaab, 'Al-Ahzaab (33) thematic data must exist');
  assert.equal(ahzaab.surahNumber, 33);
  assert.equal(ahzaab.totalAyahs, 73);
  assert.ok(Array.isArray(ahzaab.sections) && ahzaab.sections.length > 0, 'Al-Ahzaab sections must be non-empty');
  assert.equal(ahzaab.sections[0].startAyah, 1, 'Al-Ahzaab thematic coverage must start at Ayah 1');
  assert.equal(ahzaab.sections.at(-1).endAyah, 73, 'Al-Ahzaab thematic coverage must end at Ayah 73');

  let ahzaabExpectedStart = 1;
  const ahzaabCovered = new Set();
  const seenAhzaabIds = new Set();
  for (const sec of ahzaab.sections) {
    assert.ok(typeof sec.id === 'string' && /^ah-\d{3}$/.test(sec.id) && !seenAhzaabIds.has(sec.id), `Invalid or duplicate id in Al-Ahzaab: ${sec.id}`);
    seenAhzaabIds.add(sec.id);
    assert.ok(validColorKeys.has(sec.colorKey), `Invalid colorKey ${sec.colorKey} in Al-Ahzaab ${sec.id}`);
    assert.equal(
      sec.startAyah,
      ahzaabExpectedStart,
      `Continuity gap/jump in Al-Ahzaab at ${sec.id}: expected ${ahzaabExpectedStart}, got ${sec.startAyah}`,
    );
    assert.ok(sec.endAyah >= sec.startAyah && sec.endAyah <= 73, `Out-of-range ayah in Al-Ahzaab ${sec.id}`);
    assert.ok(
      typeof sec.themeTitle === 'string' && sec.themeTitle.trim().length > 3 && /[\u0600-\u06FF]/.test(sec.themeTitle),
      `Missing Arabic themeTitle in Al-Ahzaab ${sec.id}`,
    );
    assert.ok(
      typeof sec.marginLink === 'string' && sec.marginLink.trim().length > 5 && /[\u0600-\u06FF]/.test(sec.marginLink),
      `Missing Arabic marginLink in Al-Ahzaab ${sec.id}`,
    );
    assert.ok(
      typeof sec.mushafPageStart === 'number' && sec.mushafPageStart >= 418 && sec.mushafPageStart <= 427,
      `Invalid mushafPageStart in Al-Ahzaab ${sec.id}: ${sec.mushafPageStart}`,
    );
    for (let a = sec.startAyah; a <= sec.endAyah; a++) {
      assert.equal(ahzaabCovered.has(a), false, `Duplicate/overlapping ayah ${a} in Al-Ahzaab`);
      ahzaabCovered.add(a);
    }
    ahzaabExpectedStart = sec.endAyah + 1;
  }
  assert.equal(seenAhzaabIds.size, ahzaab.sections.length, 'All Al-Ahzaab section IDs must be unique');
  assert.equal(ahzaabExpectedStart - 1, 73, 'Al-Ahzaab sequential end must equal 73');
  assert.equal(ahzaabCovered.size, 73, 'Al-Ahzaab must cover exactly 73 unique ayahs');
  for (let a = 1; a <= 73; a++) {
    assert.equal(ahzaabCovered.has(a), true, `Missing Al-Ahzaab ayah ${a}`);
  }

  console.log(
    `✅ [validateThematic] Verified Al-Baqarah (${countsBySurah.get(2)} sections, 1..286), Aal-Imran (${countsBySurah.get(3)} sections, 1..200), An-Nisa (${countsBySurah.get(4)} sections, 1..176), Al-Maidah (${countsBySurah.get(5)} sections, 1..120), Al-An'am (${countsBySurah.get(6)} sections, 1..165), Al-A'raf (${countsBySurah.get(7)} sections, 1..206), Al-Anfal (${countsBySurah.get(8)} sections, 1..75), At-Tawbah (${countsBySurah.get(9)} sections, 1..129), Yunus (${countsBySurah.get(10)} sections, 1..109), Hud (${countsBySurah.get(11)} sections, 1..123), Yusuf (${countsBySurah.get(12)} sections, 1..111), Ar-Ra'd (${countsBySurah.get(13)} sections, 1..43), Ibrahim (${countsBySurah.get(14)} sections, 1..52), Al-Hijr (${countsBySurah.get(15)} sections, 1..99), An-Nahl (${countsBySurah.get(16)} sections, 1..128), Al-Isra (${countsBySurah.get(17)} sections, 1..111), Al-Kahf (${countsBySurah.get(18)} sections, 1..110), Maryam (${countsBySurah.get(19)} sections, 1..98), Taa-Haa (${countsBySurah.get(20)} sections, 1..135), Al-Anbiyaa (${countsBySurah.get(21)} sections, 1..112), Al-Hajj (${countsBySurah.get(22)} sections, 1..78), Al-Muminoon (${countsBySurah.get(23)} sections, 1..118), An-Noor (${countsBySurah.get(24)} sections, 1..64), Al-Furqaan (${countsBySurah.get(25)} sections, 1..77), Ash-Shu'araa (${countsBySurah.get(26)} sections, 1..227), An-Naml (${countsBySurah.get(27)} sections, 1..93), Al-Qasas (${countsBySurah.get(28)} sections, 1..88), Al-Ankaboot (${countsBySurah.get(29)} sections, 1..69), Ar-Room (${countsBySurah.get(30)} sections, 1..60), Luqman (${countsBySurah.get(31)} sections, 1..34), As-Sajda (${countsBySurah.get(32)} sections, 1..30), and Al-Ahzaab (${countsBySurah.get(33)} sections, 1..73) continuously with zero gaps or overlaps.`,
  );
} finally {
  if (fs.existsSync(tmpMeta)) fs.unlinkSync(tmpMeta);
}
