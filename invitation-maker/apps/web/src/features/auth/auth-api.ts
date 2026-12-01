import type { Account, AuthError, Credentials, FieldErrors, Signup } from '@kindred/contracts';

export class AuthRequestError extends Error {
  constructor(message: string, public readonly fields: FieldErrors = {}) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1/auth/${path}`, {
    ...options,
    credentials: 'same-origin',
    headers: { Accept: 'application/json', ...options?.headers },
  });

  if (response.status === 204) return undefined as T;

  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = result as AuthError | null;
    throw new AuthRequestError(
      error?.message ?? 'We couldn’t reach Kindred. Please try again.',
      error?.fields,
    );
  }

  return result as T;
}

function post<T>(path: string, data: object) {
  return request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export const authApi = {
  session: (signal: AbortSignal) => request<{ account: Account | null }>('session', { signal }),
  signup: (data: Signup) => post<{ account: Account }>('signup', data),
  login: (data: Credentials) => post<{ account: Account }>('login', data),
  logout: () => post<void>('logout', {}),
};
