import {
  CANONICAL_USERS,
  DEMO_USER_USN_MAP,
  DEMO_USN_TO_USERNAME,
} from '../data/canonicalDataset';
import { INITIAL_STUDENT_PROFILE } from '../data/mockData';
import { StudentProfile } from '../types';
import { sanitizeAvatarUrl } from '../utils/datasetAdapter';
import { API_CONFIG, apiRequest } from './api';

export interface LoginPayload {
  usn: string;
  password: string;
  rememberMe: boolean;
}

export interface SignupPayload {
  name: string;
  email: string;
  usn: string;
  department: string;
  semester: string;
  password: string;
}

export interface AuthResponse {
  user: StudentProfile;
  token: string;
  isDemo: boolean;
}

interface RawBackendUser extends Partial<StudentProfile> {
  studentId?: string;
  branch?: string;
  attendance_threshold?: number;
}

function resolveUsernameForIdentifier(identifier: string): string {
  const trimmed = identifier.trim();
  const upper = trimmed.toUpperCase();
  if (DEMO_USN_TO_USERNAME[upper]) {
    return DEMO_USN_TO_USERNAME[upper];
  }
  const lower = trimmed.toLowerCase();
  if (DEMO_USER_USN_MAP[lower]) {
    return lower;
  }
  return INITIAL_STUDENT_PROFILE.username;
}

function normalizeUser(raw: RawBackendUser): StudentProfile {
  const username = raw.username || INITIAL_STUDENT_PROFILE.username;
  const mappedUsn = DEMO_USER_USN_MAP[username] || INITIAL_STUDENT_PROFILE.usn;
  return {
    ...INITIAL_STUDENT_PROFILE,
    ...raw,
    username,
    department: raw.department || raw.branch || INITIAL_STUDENT_PROFILE.department,
    attendanceThreshold:
      raw.attendanceThreshold ??
      raw.attendance_threshold ??
      INITIAL_STUDENT_PROFILE.attendanceThreshold,
    usn: raw.usn || raw.studentId || mappedUsn,
    avatarUrl: sanitizeAvatarUrl(raw.avatarUrl),
  };
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const cleanInput = payload.usn.trim();
    const resolvedUsername = resolveUsernameForIdentifier(cleanInput);
    const cleanUsn = DEMO_USER_USN_MAP[cleanInput.toLowerCase()] || cleanInput.toUpperCase();

    const result = await apiRequest<{ user: RawBackendUser; token: string; isDemo?: boolean }>(
      API_CONFIG.endpoints.login,
      {
        method: 'POST',
        body: JSON.stringify({
          usn: cleanUsn,
          username: resolvedUsername,
          identifier: cleanUsn,
          password: payload.password,
        }),
      },
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 450));
        const datasetUser =
          CANONICAL_USERS.find((u) => u.username === resolvedUsername) ?? CANONICAL_USERS[0];

        if (
          payload.password !== 'demo-preview-session' &&
          datasetUser.password_demo &&
          cleanUsn === '1NT24CS084' &&
          payload.password !== datasetUser.password_demo &&
          payload.password.length < 6
        ) {
          throw new Error('Invalid demo credentials.');
        }

        return {
          user: {
            ...INITIAL_STUDENT_PROFILE,
            userId: datasetUser.id,
            username: datasetUser.username,
            name: datasetUser.name,
            department: datasetUser.branch,
            semester: `Semester ${datasetUser.semester}`,
            semesterNumber: datasetUser.semester,
            attendanceThreshold: datasetUser.attendance_threshold,
            usn: cleanUsn || INITIAL_STUDENT_PROFILE.usn,
            avatarUrl: INITIAL_STUDENT_PROFILE.avatarUrl,
          },
          token: 'demo-session-token',
          isDemo: true,
        };
      }
    );

    return {
      user: normalizeUser(result.data.user),
      token: result.data.token,
      isDemo: Boolean(result.data.isDemo),
    };
  },

  async signup(payload: SignupPayload): Promise<AuthResponse> {
    const cleanUsn = payload.usn.trim().toUpperCase();
    const semMatch = payload.semester.match(/\d+/);
    const semesterNumber = semMatch ? Number(semMatch[0]) : INITIAL_STUDENT_PROFILE.semesterNumber;

    const result = await apiRequest<{ user: RawBackendUser; token: string; isDemo?: boolean }>(
      API_CONFIG.endpoints.signup,
      {
        method: 'POST',
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          usn: cleanUsn,
          studentId: cleanUsn,
          department: payload.department,
          semester: payload.semester,
          password: payload.password,
        }),
      },
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        return {
          user: {
            ...INITIAL_STUDENT_PROFILE,
            name: payload.name.trim(),
            email: payload.email.trim(),
            usn: cleanUsn,
            department: payload.department,
            semester: payload.semester,
            semesterNumber,
            avatarUrl: INITIAL_STUDENT_PROFILE.avatarUrl,
          },
          token: 'demo-session-token',
          isDemo: true,
        };
      }
    );

    return {
      user: normalizeUser(result.data.user),
      token: result.data.token,
      isDemo: Boolean(result.data.isDemo),
    };
  },
};
