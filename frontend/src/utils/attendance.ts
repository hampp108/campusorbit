import { AttendanceSubject } from '../types';

export type AttendanceStatus = 'healthy' | 'approaching' | 'critical';

export interface AttendanceMetrics {
  percentage: number;
  status: AttendanceStatus;
  statusLabel: string;
  classesNeeded: number;
  safeSkips: number;
}

export function calculateAttendancePercentage(attended: number, total: number): number {
  if (total <= 0) return 0;
  const clampedAttended = Math.max(0, Math.min(attended, total));
  return Number(((clampedAttended / total) * 100).toFixed(2));
}

export function calculateClassesNeeded(
  attended: number,
  total: number,
  requiredPercentage: number
): number {
  if (total <= 0) return 0;
  const threshold = Math.max(1, Math.min(requiredPercentage, 99)) / 100;
  const currentRatio = attended / total;
  if (currentRatio >= threshold) return 0;

  // Solve (attended + x) / (total + x) >= threshold  =>  x >= (threshold * total - attended) / (1 - threshold)
  const rawNeeded = (threshold * total - attended) / (1 - threshold);
  return Math.max(0, Math.ceil(rawNeeded));
}

export function calculateSafeSkips(
  attended: number,
  total: number,
  requiredPercentage: number
): number {
  if (total <= 0) return 0;
  const threshold = Math.max(1, Math.min(requiredPercentage, 99)) / 100;
  const currentRatio = attended / total;
  if (currentRatio < threshold) return 0;

  // Solve attended / (total + y) >= threshold => y <= (attended / threshold) - total
  const rawSkips = attended / threshold - total;
  return Math.max(0, Math.floor(rawSkips));
}

export function getAttendanceStatus(
  percentage: number,
  requiredPercentage: number
): { status: AttendanceStatus; label: string } {
  if (percentage < requiredPercentage) {
    return { status: 'critical', label: 'Below Required' };
  }
  if (percentage < requiredPercentage + 5) {
    return { status: 'approaching', label: 'Near Threshold' };
  }
  return { status: 'healthy', label: 'Healthy Standing' };
}

export function evaluateSubjectAttendance(
  subject: AttendanceSubject,
  overrideThreshold?: number
): AttendanceMetrics {
  const threshold = overrideThreshold ?? subject.requiredPercentage;
  const percentage = calculateAttendancePercentage(subject.attended, subject.total);
  const { status, label } = getAttendanceStatus(percentage, threshold);
  const classesNeeded = calculateClassesNeeded(subject.attended, subject.total, threshold);
  const safeSkips = calculateSafeSkips(subject.attended, subject.total, threshold);

  return {
    percentage,
    status,
    statusLabel: label,
    classesNeeded,
    safeSkips,
  };
}

export function evaluateOverallAttendance(
  subjects: AttendanceSubject[],
  requiredPercentage = 75
): AttendanceMetrics & { totalAttended: number; totalClasses: number } {
  const totalAttended = subjects.reduce((acc, s) => acc + s.attended, 0);
  const totalClasses = subjects.reduce((acc, s) => acc + s.total, 0);
  const percentage = calculateAttendancePercentage(totalAttended, totalClasses);
  const { status, label } = getAttendanceStatus(percentage, requiredPercentage);
  const classesNeeded = calculateClassesNeeded(totalAttended, totalClasses, requiredPercentage);
  const safeSkips = calculateSafeSkips(totalAttended, totalClasses, requiredPercentage);

  return {
    totalAttended,
    totalClasses,
    percentage,
    status,
    statusLabel: label,
    classesNeeded,
    safeSkips,
  };
}
