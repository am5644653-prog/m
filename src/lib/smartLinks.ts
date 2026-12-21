import type { AttendanceRecord, GatePermit, SecurityKey, SecurityShift } from '../types';
import { normalizeArabicName } from './defaultWorkers';

/** Matches two Arabic person names tolerantly (full match, substring, or first 2 tokens). */
export function namesMatchTolerant(a: string, b: string): boolean {
  const na = normalizeArabicName(a.toLowerCase()).replace(/^[اأإآ]\s*\/\s*/, '').trim();
  const nb = normalizeArabicName(b.toLowerCase()).replace(/^[اأإآ]\s*\/\s*/, '').trim();
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.length >= 4 && nb.length >= 4 && (na.includes(nb) || nb.includes(na))) return true;
  const pa = na.split(/\s+/).filter(Boolean);
  const pb = nb.split(/\s+/).filter(Boolean);
  if (pa.length >= 2 && pb.length >= 2) {
    return pa[0] === pb[0] && pa[1] === pb[1];
  }
  return false;
}

/** Finds today's attendance record for a person (preferring an active `in` record). */
export function findTodayAttendanceForPerson(
  personName: string,
  todayAttendance: AttendanceRecord[],
): AttendanceRecord | null {
  const matches = todayAttendance.filter((rec) => namesMatchTolerant(rec.personName, personName));
  if (matches.length === 0) return null;
  return matches.find((m) => m.status === 'in') || matches[0];
}

/**
 * Finds an active vehicle trip (`category === 'vehicle' && status === 'inside'`)
 * linked to a specific person — either as the driver or listed in passengers/notes.
 */
export function findActiveVehicleMissionForPerson(
  personName: string,
  vehiclePermits: GatePermit[],
): GatePermit | null {
  const normPerson = normalizeArabicName(personName.toLowerCase()).trim();
  if (!normPerson) return null;
  const personTokens = normPerson.split(/\s+/).filter(Boolean);

  return (
    vehiclePermits.find((p) => {
      if (p.category !== 'vehicle' || p.status !== 'inside') return false;
      if (namesMatchTolerant(p.fullName, personName)) return true;

      // Check companions / passengers field (e.g. "ا/ عاطف", "رشا+الطلبة", "ا/ نوفل")
      const purposeClean = normalizeArabicName((p.purpose || '').toLowerCase());
      if (!purposeClean || purposeClean === '-') return false;
      if (purposeClean.includes(normPerson)) return true;
      if (personTokens.length >= 2) {
        const firstTwo = `${personTokens[0]} ${personTokens[1]}`;
        if (purposeClean.includes(firstTwo)) return true;
      }
      // Split compound passenger strings by +, ،, , or و
      const chunks = purposeClean
        .split(/[+،,&]|(?:\s+و\s+)/)
        .map((c) => c.replace(/^[اأإآ]\s*\/\s*/, '').trim())
        .filter((c) => c.length >= 3);
      return chunks.some((chunk) => namesMatchTolerant(chunk, personName));
    }) || null
  );
}

/**
 * Finds all today's active checked-in AttendanceRecords that should automatically
 * be flagged with a mission (`مأمورية`) when a vehicle leaves.
 */
export function findCheckedInPeopleForVehicleTrip(
  params: {
    driverName: string;
    passengersText: string;
    explicitEmployeeNames?: string[];
  },
  todayAttendance: AttendanceRecord[],
): AttendanceRecord[] {
  const matched = new Map<string, AttendanceRecord>();
  const activeToday = todayAttendance.filter((a) => a.status === 'in');

  // 1. Explicit employee selections
  for (const empName of params.explicitEmployeeNames || []) {
    const rec = findTodayAttendanceForPerson(empName, activeToday);
    if (rec) matched.set(rec.id, rec);
  }

  // 2. Driver
  if (params.driverName.trim()) {
    const rec = findTodayAttendanceForPerson(params.driverName, activeToday);
    if (rec) matched.set(rec.id, rec);
  }

  // 3. Passengers / companions mentioned in outPassengers
  const passengersClean = normalizeArabicName((params.passengersText || '').toLowerCase());
  if (passengersClean && passengersClean !== '-') {
    const chunks = passengersClean
      .split(/[+،,&/]|(?:\s+و\s+)/)
      .map((c) => c.trim())
      .filter((c) => c.length >= 3);

    for (const rec of activeToday) {
      if (matched.has(rec.id)) continue;
      const recNorm = normalizeArabicName(rec.personName.toLowerCase());
      if (passengersClean.includes(recNorm)) {
        matched.set(rec.id, rec);
        continue;
      }
      if (chunks.some((chunk) => namesMatchTolerant(chunk, rec.personName))) {
        matched.set(rec.id, rec);
      }
    }
  }

  return Array.from(matched.values());
}

/** Finds an active `on_duty` security/police shift for a member name. */
export function findOnDutyShiftForPerson(
  personName: string,
  securityShifts: SecurityShift[],
): SecurityShift | null {
  return (
    securityShifts.find(
      (s) => s.status === 'on_duty' && namesMatchTolerant(s.personName, personName),
    ) || null
  );
}

/** Finds all checked-out keys currently held by a person. */
export function findKeysHeldByPerson(
  personName: string,
  keys: SecurityKey[],
): SecurityKey[] {
  return keys.filter(
    (k) => k.status === 'checked_out' && namesMatchTolerant(k.currentHolder, personName),
  );
}

/** Formats a clear mission reason string for AttendanceRecord.exitPermitReason. */
export function buildVehicleMissionReason(params: {
  vehiclePlate: string;
  mission: string;
  passengers: string;
  isDriver: boolean;
}): string {
  const parts: string[] = [];
  if (params.vehiclePlate.trim()) {
    parts.push(`مأمورية بسيارة ${params.vehiclePlate.trim()}`);
  } else {
    parts.push('مأمورية سيارة');
  }
  if (params.mission.trim()) {
    parts.push(params.mission.trim());
  }
  const pax = params.passengers.trim();
  if (pax && pax !== '-' && params.isDriver) {
    parts.push(`مع: ${pax}`);
  }
  return parts.join(' - ').slice(0, 300);
}
