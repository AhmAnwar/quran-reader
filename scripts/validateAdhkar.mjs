import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataPath = path.resolve(__dirname, '../src/data/adhkar.json');

const REQUIRED_CATEGORIES = [
  'morning',
  'evening',
  'sleep',
  'wakeup',
  'after-prayer',
  'mosque',
  'exit-home',
  'enter-home',
  'food',
  'travel',
  'distress',
  'daily-sunan',
];

const FORBIDDEN_PATTERNS = [/\.\.\./, /…/, /إلخ/, /TODO/i, /PLACEHOLDER/i];
const DIACRITIC_REGEX = /[\u064B-\u065F\u0670]/;

function fail(message) {
  console.error(`❌ [validateAdhkar] ${message}`);
  process.exit(1);
}

if (!fs.existsSync(dataPath)) {
  fail(`Data file not found at: ${dataPath}`);
}

let dataset;
try {
  dataset = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
} catch (err) {
  fail(`Invalid JSON syntax: ${err instanceof Error ? err.message : String(err)}`);
}

if (!dataset || typeof dataset !== 'object') {
  fail('adhkar.json root must be an object.');
}

if (!Array.isArray(dataset.categories) || !Array.isArray(dataset.items)) {
  fail('adhkar.json must contain "categories" and "items" arrays.');
}

const categoryMap = new Map();
for (const cat of dataset.categories) {
  if (!cat || typeof cat.id !== 'string' || typeof cat.name !== 'string' || !cat.name.trim()) {
    fail('Every category must have non-empty "id" and "name".');
  }
  if (categoryMap.has(cat.id)) {
    fail(`Duplicate category id: ${cat.id}`);
  }
  categoryMap.set(cat.id, cat.name);
}

for (const requiredId of REQUIRED_CATEGORIES) {
  if (!categoryMap.has(requiredId)) {
    fail(`Missing required category: ${requiredId}`);
  }
}

const seenIds = new Set();
const seenPerCategoryText = new Set();
const countByCategory = new Map();

dataset.items.forEach((item, index) => {
  const expectedId = index + 1;
  if (!item || typeof item !== 'object') {
    fail(`Item at index ${index} must be an object.`);
  }
  if (item.id !== expectedId) {
    fail(`Item at index ${index} has id=${item.id}, expected ${expectedId}.`);
  }
  if (seenIds.has(item.id)) {
    fail(`Duplicate item id: ${item.id}`);
  }
  seenIds.add(item.id);

  if (!categoryMap.has(item.categoryId)) {
    fail(`Item #${item.id} references unknown categoryId "${item.categoryId}".`);
  }
  if (item.categoryName !== categoryMap.get(item.categoryId)) {
    fail(`Item #${item.id} categoryName "${item.categoryName}" does not match category "${categoryMap.get(item.categoryId)}".`);
  }

  if (typeof item.text !== 'string' || item.text.trim().length < 10) {
    fail(`Item #${item.id} has missing or unexpectedly short text.`);
  }
  if (!DIACRITIC_REGEX.test(item.text)) {
    fail(`Item #${item.id} text is missing Arabic diacritics (tashkeel).`);
  }
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(item.text)) {
      fail(`Item #${item.id} text contains forbidden placeholder/abbreviation (${pattern}).`);
    }
  }

  const catTextKey = `${item.categoryId}::${item.text.trim()}`;
  if (seenPerCategoryText.has(catTextKey)) {
    fail(`Duplicate dhikr text inside category "${item.categoryId}" at item #${item.id}.`);
  }
  seenPerCategoryText.add(catTextKey);

  if (typeof item.repeatCount !== 'number' || !Number.isInteger(item.repeatCount) || item.repeatCount < 1) {
    fail(`Item #${item.id} repeatCount must be a positive integer.`);
  }
  if (typeof item.repeatLabel !== 'string' || item.repeatLabel.trim().length === 0) {
    fail(`Item #${item.id} must have a non-empty repeatLabel.`);
  }
  if (item.sourceOrVirtue !== undefined && typeof item.sourceOrVirtue !== 'string') {
    fail(`Item #${item.id} sourceOrVirtue must be a string if provided.`);
  }

  countByCategory.set(item.categoryId, (countByCategory.get(item.categoryId) ?? 0) + 1);
});

for (const [catId, catName] of categoryMap.entries()) {
  if ((countByCategory.get(catId) ?? 0) === 0) {
    fail(`Category "${catId}" (${catName}) has 0 items.`);
  }
}

console.log(
  `✅ [validateAdhkar] Verified ${dataset.categories.length} categories and ${dataset.items.length} vocalized adhkar items with zero errors.`,
);
