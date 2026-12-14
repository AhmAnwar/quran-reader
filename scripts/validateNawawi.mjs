import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataPath = path.resolve(__dirname, '../src/data/nawawi40.json');

const EXPECTED_COUNT = 42;
const FORBIDDEN_PATTERNS = [
  /\.\.\./,
  /…/,
  /إلخ/,
  /إلى آخر الحديث/,
  /TODO/i,
  /PLACEHOLDER/i,
];

function fail(message) {
  console.error(`❌ [validateNawawi] ${message}`);
  process.exit(1);
}

if (!fs.existsSync(dataPath)) {
  fail(`Data file not found at: ${dataPath}`);
}

let parsed;
try {
  const raw = fs.readFileSync(dataPath, 'utf8');
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`Invalid JSON syntax: ${err instanceof Error ? err.message : String(err)}`);
}

if (!Array.isArray(parsed)) {
  fail('nawawi40.json root must be a JSON array.');
}

if (parsed.length !== EXPECTED_COUNT) {
  fail(`Expected exactly ${EXPECTED_COUNT} hadiths, found ${parsed.length}.`);
}

const seenIds = new Set();
const seenNumbers = new Set();
const seenTexts = new Set();
const diacriticRegex = /[\u064B-\u065F\u0670]/;

parsed.forEach((item, index) => {
  const expectedNumber = index + 1;
  if (typeof item !== 'object' || item === null) {
    fail(`Item at index ${index} is not an object.`);
  }

  if (item.id !== expectedNumber) {
    fail(`Item at index ${index} has id=${item.id}, expected ${expectedNumber}.`);
  }
  if (item.number !== expectedNumber) {
    fail(`Item at index ${index} has number=${item.number}, expected ${expectedNumber}.`);
  }
  if (seenIds.has(item.id) || seenNumbers.has(item.number)) {
    fail(`Duplicate id or number detected: ${expectedNumber}.`);
  }
  seenIds.add(item.id);
  seenNumbers.add(item.number);

  for (const field of ['title', 'arabicText', 'narrator', 'sourceOrGrade']) {
    if (typeof item[field] !== 'string' || item[field].trim().length === 0) {
      fail(`Hadith #${expectedNumber} has missing or empty "${field}".`);
    }
  }

  if (item.arabicText.trim().length < 35) {
    fail(`Hadith #${expectedNumber} arabicText appears unexpectedly short (${item.arabicText.length} chars).`);
  }

  if (!diacriticRegex.test(item.arabicText)) {
    fail(`Hadith #${expectedNumber} arabicText is missing Arabic diacritics (tashkeel).`);
  }

  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(item.arabicText)) {
      fail(`Hadith #${expectedNumber} arabicText contains forbidden abbreviation/placeholder (${pattern}).`);
    }
  }

  if (seenTexts.has(item.arabicText.trim())) {
    fail(`Duplicate arabicText detected at Hadith #${expectedNumber}.`);
  }
  seenTexts.add(item.arabicText.trim());

  if (!Array.isArray(item.wordMeanings) || item.wordMeanings.length === 0) {
    fail(`Hadith #${expectedNumber} must contain a non-empty wordMeanings array.`);
  }

  item.wordMeanings.forEach((wm, wmIdx) => {
    if (
      typeof wm !== 'object' ||
      wm === null ||
      typeof wm.term !== 'string' ||
      wm.term.trim().length === 0 ||
      typeof wm.meaning !== 'string' ||
      wm.meaning.trim().length === 0
    ) {
      fail(`Hadith #${expectedNumber} wordMeanings[${wmIdx}] must have non-empty "term" and "meaning".`);
    }
  });
});

console.log(`✅ [validateNawawi] Verified all ${EXPECTED_COUNT} hadiths (sequential 1..${EXPECTED_COUNT}, vocalized texts, narrators, sources, and wordMeanings).`);
