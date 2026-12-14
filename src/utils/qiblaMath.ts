import type { QiblaInfo } from '../types/prayer';

export const KAABA_LATITUDE = 21.4225;
export const KAABA_LONGITUDE = 39.8262;

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

function getArabicDirectionLabel(bearingDegrees: number): string {
  const directions = [
    'شمال',
    'شمال شرق',
    'شرق',
    'جنوب شرق',
    'جنوب',
    'جنوب غرب',
    'غرب',
    'شمال غرب',
  ] as const;
  const index = Math.round(bearingDegrees / 45) % 8;
  return directions[index] ?? 'شمال';
}

/**
 * Calculates the Great-Circle Initial Bearing (Qibla angle clockwise from True North)
 * and Haversine distance from user coordinates to the Kaaba (21.4225° N, 39.8262° E).
 */
export function calculateQiblaInfo(latitude: number, longitude: number): QiblaInfo {
  const lat1 = toRadians(latitude);
  const lon1 = toRadians(longitude);
  const lat2 = toRadians(KAABA_LATITUDE);
  const lon2 = toRadians(KAABA_LONGITUDE);

  const deltaLon = lon2 - lon1;
  const deltaLat = lat2 - lat1;

  // Great-circle initial bearing
  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);
  const rawBearing = toDegrees(Math.atan2(y, x));
  const normalizedBearing = (rawBearing + 360) % 360;

  // Haversine distance
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = EARTH_RADIUS_KM * c;

  return {
    bearingDegrees: Number(normalizedBearing.toFixed(1)),
    compassDirectionAr: getArabicDirectionLabel(normalizedBearing),
    distanceKm: Math.round(distanceKm),
    isAtKaabaVicinity: distanceKm < 0.5,
  };
}
