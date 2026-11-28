import type { StudentProfile, WorkspacePayload } from '../types';
import { API_CONFIG, fetchApi, ApiError } from './api';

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
  workspace: WorkspacePayload;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    return fetchApi<AuthResponse>(API_CONFIG.endpoints.login, {
      method: 'POST',
      body: JSON.stringify({
        usn: payload.usn.trim().toUpperCase(),
        password: payload.password,
        rememberMe: payload.rememberMe,
      }),
    });
  },

  async signup(payload: SignupPayload): Promise<AuthResponse> {
    return fetchApi<AuthResponse>(API_CONFIG.endpoints.signup, {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim(),
        usn: payload.usn.trim().toUpperCase(),
        department: payload.department.trim(),
        semester: payload.semester,
        password: payload.password,
      }),
    });
  },

  async getSession(): Promise<{
    authenticated: boolean;
    user?: StudentProfile;
  }> {
    try {
      return await fetchApi<{
        authenticated: boolean;
        user?: StudentProfile;
      }>(API_CONFIG.endpoints.session, {
        method: 'GET',
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return { authenticated: false };
      }
      throw error;
    }
  },

  async logout(): Promise<void> {
    await fetchApi<{ ok: boolean }>(API_CONFIG.endpoints.logout, {
      method: 'POST',
    });
  },
};
