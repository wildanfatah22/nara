import { colors } from '@/theme/colors';

export type BranchType = 'BRANCH' | 'ATM' | 'AGEN46';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface BranchLocation extends LatLng {
  id: string;
  name: string;
  type: BranchType;
  address: string;
  hours: string;
}

export const BRANCH_TYPES: readonly BranchType[] = ['BRANCH', 'ATM', 'AGEN46'];

/** Label and pin colour per category; the map pins and the filter chips share these. */
export const BRANCH_TYPE_META: Record<BranchType, { label: string; color: string }> = {
  BRANCH: { label: 'Cabang', color: colors.tealInk },
  ATM: { label: 'ATM', color: colors.brandOrange },
  AGEN46: { label: 'Agen46', color: colors.surfaceDark },
};

/** Jakarta Pusat (Monas): used when GPS is denied, off, or too slow. */
export const FALLBACK_LOCATION: LatLng = { lat: -6.1754, lng: 106.8272 };

/** Same limits as firestore.rules; a document typed wrong in the Console is skipped. */
const LIMITS = { name: 80, address: 160, hours: 60 };

function isText(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}

function isCoordinate(value: unknown, limit: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit;
}

/** Firestore data is untrusted: returns null for invalid or inactive documents. */
export function parseBranchDoc(id: string, data: Record<string, unknown>): BranchLocation | null {
  const { name, type, address, lat, lng, hours, active } = data;
  if (active !== true) return null;
  if (!isText(name, LIMITS.name) || !isText(address, LIMITS.address)) return null;
  if (!isText(hours, LIMITS.hours)) return null;
  if (!BRANCH_TYPES.includes(type as BranchType)) return null;
  if (!isCoordinate(lat, 90) || !isCoordinate(lng, 180)) return null;
  return { id, name, type: type as BranchType, address, lat, lng, hours };
}

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in km (Haversine). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** "850 m" under 1 km, otherwise "1,2 km" (Indonesian decimal comma). */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export interface BranchWithDistance extends BranchLocation {
  distanceKm: number;
}

/** Nearest first, optionally limited to one category. */
export function sortByDistance(
  branches: BranchLocation[],
  origin: LatLng,
  type: BranchType | null
): BranchWithDistance[] {
  return branches
    .filter((b) => type === null || b.type === type)
    .map((b) => ({ ...b, distanceKm: haversineKm(origin, b) }))
    .sort((x, y) => x.distanceKm - y.distanceKm);
}

/** Google Maps directions; opens the Maps app when installed, the browser otherwise. */
export function directionsUrl(to: LatLng): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}`;
}
