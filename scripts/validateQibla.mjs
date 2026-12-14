import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const qiblaEntry = path.resolve(__dirname, '../src/utils/qiblaMath.ts');
const prayerEntry = path.resolve(__dirname, '../src/services/prayerTimesService.ts');
const formattingEntry = path.resolve(__dirname, '../src/utils/prayerFormatting.ts');
const tmpQibla = path.join(os.tmpdir(), `qibla-test-${Date.now()}.mjs`);
const tmpPrayer = path.join(os.tmpdir(), `prayer-test-${Date.now()}.mjs`);
const tmpFormatting = path.join(os.tmpdir(), `formatting-test-${Date.now()}.mjs`);

try {
  await Promise.all([
    build({
      entryPoints: [qiblaEntry],
      outfile: tmpQibla,
      bundle: true,
      format: 'esm',
      platform: 'node',
      logLevel: 'silent',
    }),
    build({
      entryPoints: [prayerEntry],
      outfile: tmpPrayer,
      bundle: true,
      format: 'esm',
      platform: 'node',
      logLevel: 'silent',
    }),
    build({
      entryPoints: [formattingEntry],
      outfile: tmpFormatting,
      bundle: true,
      format: 'esm',
      platform: 'node',
      logLevel: 'silent',
    }),
  ]);

  const { calculateQiblaInfo } = await import(pathToFileURL(tmpQibla).href);
  const { computeNextPrayerCountdown } = await import(pathToFileURL(tmpPrayer).href);
  const { formatCountdownCompact, getPrayerArrivalEventKey } = await import(
    pathToFileURL(tmpFormatting).href
  );

  // 1. Cairo (30.0444 N, 31.2357 E) -> Qibla ~136.1° (جنوب شرق)
  const cairo = calculateQiblaInfo(30.0444, 31.2357);
  assert.ok(cairo.bearingDegrees >= 134 && cairo.bearingDegrees <= 138, `Cairo bearing=${cairo.bearingDegrees}`);
  assert.equal(cairo.compassDirectionAr, 'جنوب شرق');
  assert.equal(cairo.isAtKaabaVicinity, false);

  // 2. Tokyo (35.6895 N, 139.6917 E) -> Qibla ~293.0° (شمال غرب)
  const tokyo = calculateQiblaInfo(35.6895, 139.6917);
  assert.ok(tokyo.bearingDegrees >= 291 && tokyo.bearingDegrees <= 295, `Tokyo bearing=${tokyo.bearingDegrees}`);
  assert.equal(tokyo.compassDirectionAr, 'شمال غرب');

  // 3. New York (40.7128 N, -74.0060 W) -> Qibla ~58.5° (شمال شرق)
  const nyc = calculateQiblaInfo(40.7128, -74.006);
  assert.ok(nyc.bearingDegrees >= 57 && nyc.bearingDegrees <= 60, `NYC bearing=${nyc.bearingDegrees}`);
  assert.equal(nyc.compassDirectionAr, 'شمال شرق');

  // 4. Jeddah (21.4858 N, 39.1925 E) -> Qibla ~96° (شرق)
  const jeddah = calculateQiblaInfo(21.4858, 39.1925);
  assert.ok(jeddah.bearingDegrees >= 93 && jeddah.bearingDegrees <= 100, `Jeddah bearing=${jeddah.bearingDegrees}`);
  assert.equal(jeddah.compassDirectionAr, 'شرق');

  // 5. Kaaba immediate vicinity
  const kaaba = calculateQiblaInfo(21.4225, 39.8262);
  assert.equal(kaaba.isAtKaabaVicinity, true);

  // 6. Countdown calculation & post-Isha Fajr rollover (using UTC timezone for deterministic test)
  const sampleEntries = [
    { key: 'Fajr', nameAr: 'الفجر', time24: '05:10', time12: '٥:١٠ ص', isMandatory: true },
    { key: 'Sunrise', nameAr: 'الشروق', time24: '06:43', time12: '٦:٤٣ ص', isMandatory: false },
    { key: 'Dhuhr', nameAr: 'الظهر', time24: '11:50', time12: '١١:٥٠ ص', isMandatory: true },
    { key: 'Asr', nameAr: 'العصر', time24: '14:38', time12: '٢:٣٨ م', isMandatory: true },
    { key: 'Maghrib', nameAr: 'المغرب', time24: '16:57', time12: '٤:٥٧ م', isMandatory: true },
    { key: 'Isha', nameAr: 'العشاء', time24: '18:20', time12: '٦:٢٠ م', isMandatory: true },
  ];

  // Midday at 11:00:00 UTC -> next is Dhuhr in 50m 00s
  const middayCountdown = computeNextPrayerCountdown(
    sampleEntries,
    'UTC',
    new Date('2026-12-14T11:00:00Z'),
  );
  assert.equal(middayCountdown.nextPrayer.key, 'Dhuhr');
  assert.equal(middayCountdown.isTomorrow, false);
  assert.equal(middayCountdown.hours, 0);
  assert.equal(middayCountdown.minutes, 50);
  assert.equal(middayCountdown.seconds, 0);
  assert.equal(middayCountdown.activeArrivedPrayer, null);

  // At 18:20:30 UTC -> arrived at Isha, next prayer rolls over to tomorrow's Fajr
  const postIshaCountdown = computeNextPrayerCountdown(
    sampleEntries,
    'UTC',
    new Date('2026-12-14T18:20:30Z'),
  );
  assert.equal(postIshaCountdown.activeArrivedPrayer?.key, 'Isha');
  assert.equal(postIshaCountdown.nextPrayer.key, 'Fajr');
  assert.equal(postIshaCountdown.isTomorrow, true);
  assert.equal(postIshaCountdown.hours, 10);
  assert.equal(postIshaCountdown.minutes, 49);
  assert.equal(postIshaCountdown.seconds, 30);

  // 7. Compact Header formatting (MM:SS under 1h vs HH:MM:SS >= 1h) & arrival key
  assert.equal(formatCountdownCompact(middayCountdown), '٥٠:٠٠');
  assert.equal(formatCountdownCompact(postIshaCountdown), '١٠:٤٩:٣٠');
  assert.equal(
    getPrayerArrivalEventKey('Africa/Cairo', '14-12-2026', 'Dhuhr'),
    'Africa/Cairo:14-12-2026:Dhuhr',
  );

  console.log('✅ [validateQibla] Verified Great-Circle Qibla bearing (Cairo/Tokyo/NYC/Jeddah/Kaaba), countdown rollover & Header formatting.');
} finally {
  if (fs.existsSync(tmpQibla)) fs.unlinkSync(tmpQibla);
  if (fs.existsSync(tmpPrayer)) fs.unlinkSync(tmpPrayer);
  if (fs.existsSync(tmpFormatting)) fs.unlinkSync(tmpFormatting);
}
