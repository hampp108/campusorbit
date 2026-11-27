import type { StudentProfile } from '../types';
import {
  API_CONFIG,
  fetchApi,
  saveAccessToken,
  clearAccessToken,
} from './api';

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

interface BackendAuthResponse {
  user: {
    id: number;
    username: string;
    full_name: string;
    role: string;
  };
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthResponse {
  user: StudentProfile;
  access_token: string;
  token_type: string;
  expires_in: number;
}

function mapBackendUser(
  raw: BackendAuthResponse['user'],
  extra?: Partial<StudentProfile>
): StudentProfile {
  return {
    id: `user-${raw.id}`,
    userId: raw.id,
    username: raw.username,
    name: raw.full_name,
    usn: raw.username,
    department: extra?.department || '',
    semester: extra?.semester || '',
    semesterNumber: extra?.semesterNumber || 1,
    attendanceThreshold: 75,
    email: extra?.email || '',
    university: '',
    avatarUrl: extra?.avatarUrl || '',
  };
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const result = await fetchApi<BackendAuthResponse>(
      API_CONFIG.endpoints.login,
      {
        method: 'POST',
        body: JSON.stringify({
          username: payload.usn.trim().toUpperCase(),
          password: payload.password,
        }),
      }
    );

    saveAccessToken(result.access_token, payload.rememberMe);

    return {
      ...result,
      user: mapBackendUser(result.user),
    };
  },

  async signup(payload: SignupPayload): Promise<AuthResponse> {
    const result = await fetchApi<BackendAuthResponse>(
      API_CONFIG.endpoints.signup,
      {
        method: 'POST',
        body: JSON.stringify({
          username: payload.usn.trim().toUpperCase(),
          full_name: payload.name.trim(),
          password: payload.password,
        }),
      }
    );

    saveAccessToken(result.access_token, true);

    return {
      ...result,
      user: mapBackendUser(result.user, {
        email: payload.email.trim(),
        department: payload.department.trim(),
        semester: payload.semester,
        semesterNumber: Number(payload.semester) || 1,
      }),
    };
  },

  async getSession(): Promise<{
    authenticated: boolean;
    user?: StudentProfile;
  }> {
    try {
      const result = await fetchApi<{
        id: number;
        username: string;
        full_name: string;
        role: string;
      }>(API_CONFIG.endpoints.session, { method: 'GET' });

      return {
        authenticated: true,
        user: mapBackendUser(result),
      };
    } catch (error) {
      clearAccessToken();
      throw error;
    }
  },

  async logout(): Promise<void> {
    clearAccessToken();
  },
};
