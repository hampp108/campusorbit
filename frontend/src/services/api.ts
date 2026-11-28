export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const TOKEN_KEY = 'campusorbit_access_token';

export function saveAccessToken(token: string, rememberMe = false) {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);

    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, token);
  } catch {
    throw new Error('Unable to save your login session in this browser.');
  }
}

export function getAccessToken(): string | null {
  try {
    return (
      localStorage.getItem(TOKEN_KEY) ||
      sessionStorage.getItem(TOKEN_KEY)
    );
  } catch {
    return null;
  }
}

export function clearAccessToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors during logout.
  }
}

export const API_CONFIG = {
  baseUrl: import.meta.env.VITE_API_BASE_URL || '',
  endpoints: {
    login: '/api/auth/login',
    signup: '/api/auth/signup',
    session: '/api/auth/session',
    logout: '/api/auth/logout',
    workspace: '/api/workspace',
    workspaceReset: '/api/workspace/reset',
    profile: '/api/profile',
    profilePhoto: '/api/profile/photo',
    settings: '/api/settings',
    documents: '/api/documents',
    documentsUpload: '/api/documents/upload',
    conflicts: '/api/conflicts',
    chatThreads: '/api/chat/threads',
    chatStream: '/api/chat/stream',
    chatFeedback: '/api/chat/feedback',
  },
} as const;

export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const baseUrl = API_CONFIG.baseUrl.replace(/\/$/, '');
  const headers = new Headers(options.headers || {});
  const token = getAccessToken();

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const responseText = await response.text();
  let parsed: unknown = {};

  if (responseText) {
    try {
      parsed = JSON.parse(responseText);
    } catch {
      parsed = { detail: responseText };
    }
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    if (typeof parsed === 'object' && parsed !== null) {
      const data = parsed as { detail?: unknown; error?: unknown };
      const detail = data.detail ?? data.error;

      if (typeof detail === 'string') {
        message = detail;
      } else if (detail) {
        message = JSON.stringify(detail);
      }
    }

    throw new ApiError(message, response.status);
  }

  return parsed as T;
}
