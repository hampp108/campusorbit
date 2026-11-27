import { describe, it, expect } from 'vitest';
import {
  calculateAttendancePercentage,
  calculateClassesNeeded,
  calculateSafeSkips,
  evaluateOverallAttendance,
  evaluateSubjectAttendance,
  getAttendanceStatus,
} from './attendance';
import { AttendanceSubject } from '../types';
import { INITIAL_ATTENDANCE } from '../data/mockData';

describe('Attendance Calculation Engine', () => {
  it('calculates exact attendance percentages to 2 decimals', () => {
    expect(calculateAttendancePercentage(30, 40)).toBe(75);
    expect(calculateAttendancePercentage(27, 40)).toBe(67.5);
    expect(calculateAttendancePercentage(72, 98)).toBe(73.47);
    expect(calculateAttendancePercentage(0, 0)).toBe(0);
  });

  it('computes classes needed to reach 75% threshold accurately', () => {
    // Currently 26/40 = 65%. Need (0.75*40 - 26) / 0.25 = 4 / 0.25 = 16 consecutive classes
    expect(calculateClassesNeeded(26, 40, 75)).toBe(16);
    // Dataset DBMS 72/98 = 73.47%. Need (0.75*98 - 72) / 0.25 = 1.5 / 0.25 = 6 classes -> 78/104 = 75%
    expect(calculateClassesNeeded(72, 98, 75)).toBe(6);
    // Already above threshold: 34/40 = 85%
    expect(calculateClassesNeeded(34, 40, 75)).toBe(0);
  });

  it('computes safe skip buffer without falling below threshold', () => {
    // 36/40 = 90%. Max total = 36 / 0.75 = 48 -> safe skips = 8
    expect(calculateSafeSkips(36, 40, 75)).toBe(8);
    // Below threshold -> 0 safe skips
    expect(calculateSafeSkips(72, 98, 75)).toBe(0);
  });

  it('classifies attendance status with clear semantic labels', () => {
    expect(getAttendanceStatus(73.47, 75).status).toBe('critical');
    expect(getAttendanceStatus(79.17, 75).status).toBe('approaching');
    expect(getAttendanceStatus(88.0, 75).status).toBe('healthy');
  });

  it('evaluates canonical dataset attendance records accurately', () => {
    const dbms = INITIAL_ATTENDANCE.find((s) => s.courseCode === 'CS501')!;
    const dbmsMetrics = evaluateSubjectAttendance(dbms, 75);
    expect(dbmsMetrics.percentage).toBe(73.47);
    expect(dbmsMetrics.status).toBe('critical');
    expect(dbmsMetrics.classesNeeded).toBe(6);
    expect(dbmsMetrics.safeSkips).toBe(0);

    const overall = evaluateOverallAttendance(INITIAL_ATTENDANCE, 75);
    expect(overall.totalAttended).toBe(408);
    expect(overall.totalClasses).toBe(494);
    expect(overall.percentage).toBe(82.59);
    expect(overall.status).toBe('healthy');
  });

  it('evaluates custom mock subjects consistently', () => {
    const mockSubjects: AttendanceSubject[] = [
      {
        id: '1',
        recordId: 1,
        subjectId: 1,
        courseCode: 'CS501',
        courseName: 'DBMS',
        subjectColor: '#6366f1',
        attended: 30,
        total: 40,
        requiredPercentage: 75,
      },
      {
        id: '2',
        recordId: 2,
        subjectId: 2,
        courseCode: 'CS502',
        courseName: 'OS',
        subjectColor: '#06b6d4',
        attended: 34,
        total: 40,
        requiredPercentage: 75,
      },
    ];

    const sub1 = evaluateSubjectAttendance(mockSubjects[0]);
    expect(sub1.percentage).toBe(75);
    expect(sub1.status).toBe('approaching');

    const overall = evaluateOverallAttendance(mockSubjects, 75);
    expect(overall.totalAttended).toBe(64);
    expect(overall.totalClasses).toBe(80);
    expect(overall.percentage).toBe(80);
    expect(overall.status).toBe('healthy');
  });
});
