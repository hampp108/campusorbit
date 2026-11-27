/**
 * Centralized API Client configured for Python Flask REST Backend.
 * Endpoints use NEXT_PUBLIC_API_BASE_URL and gracefully fall back to canonical
 * demo dataset responses when the Flask server is offline or Demo Mode is active.
 */

export const API_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || '',
  enableDemoMode: process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE !== 'false',
  endpoints: {
    login: '/api/auth/login',
    signup: '/api/auth/signup',
    dashboard: '/api/dashboard',
    subjects: '/api/subjects',
    assignments: '/api/assignments',
    exams: '/api/exams',
    attendance: '/api/attendance',
    timetable: '/api/timetable',
    reminders: '/api/reminders',
    documents: '/api/documents',
    documentsUpload: '/api/documents/upload',
    events: '/api/events',
    notifications: '/api/notifications',
    chatHistory: '/api/chat/history',
    chat: '/api/chat',
  },
} as const;

export interface ApiResult<T> {
  data: T;
  source: 'flask-api' | 'demo-mock';
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  mockFallback: () => Promise<T> | T
): Promise<ApiResult<T>> {
  const baseUrl = API_CONFIG.baseUrl.replace(/\/$/, '');
  const shouldAttemptRemote = Boolean(baseUrl) && !API_CONFIG.enableDemoMode;

  if (shouldAttemptRemote && typeof window !== 'undefined') {
    try {
      const token = window.localStorage.getItem('cc_demo_token');
      const headers = new Headers(options.headers || {});
      if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      const response = await fetch(`${baseUrl}${endpoint}`, {
        ...options,
        headers,
      });

      if (response.ok) {
        const payload = (await response.json()) as T;
        return { data: payload, source: 'flask-api' };
      }
    } catch {
      // Flask backend unreachable; fall through to canonical demo dataset
    }
  }

  const fallbackData = await mockFallback();
  return { data: fallbackData, source: 'demo-mock' };
}
