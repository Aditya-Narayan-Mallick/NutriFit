import { tokenStorage } from './tokenStorage';

export const API_BASE =
  ((import.meta as any).env?.VITE_API_BASE_URL as string) ||
  ((import.meta as any).env?.VITE_API_URL as string) ||
  '/api';

class ApiClient {
  private refreshPromise: Promise<string | null> | null = null;

  private getHeaders(tokenOverride?: string | null): HeadersInit {
    const token = tokenOverride !== undefined ? tokenOverride : tokenStorage.getAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Client': 'web',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private async parseError(res: Response, fallbackEndpoint: string): Promise<Error> {
    try {
      const data = await res.json();
      if (data.details && typeof data.details === 'object') {
        const detailsObj = data.details as Record<string, string[] | string>;
        const firstField = Object.keys(detailsObj)[0];
        if (firstField) {
          const val = detailsObj[firstField];
          const msg = Array.isArray(val) ? val[0] : String(val);
          if (msg) return new Error(msg);
        }
      }
      const err = new Error(data.message || data.error || `${res.status} ${res.statusText}`);
      if (data.code) {
        (err as any).code = data.code;
      }
      return err;
    } catch {
      return new Error(`${res.status} ${res.statusText || fallbackEndpoint}`);
    }
  }

  /**
   * Silently refreshes the access token using the httpOnly refresh cookie.
   * Concurrent requests coalesce onto a single active refresh promise.
   */
  public async attemptRefresh(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      const controller = new AbortController();
      // Allow 20s to account for Render idle spin-up
      const timeout = setTimeout(() => controller.abort(), 20000);

      try {
        const storedRefresh = tokenStorage.getRefreshToken();
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Client': 'web',
          },
          body: JSON.stringify({ refreshToken: storedRefresh }),
          signal: controller.signal,
        });

        if (!res.ok) {
          tokenStorage.clear();
          return null;
        }

        const data = await res.json();
        if (data.token) {
          tokenStorage.setAccessToken(data.token);
          if (data.refreshToken) {
            tokenStorage.setRefreshToken(data.refreshToken);
          }
          return data.token;
        }
        return null;
      } catch (err) {
        console.warn('Silent token refresh failed or timed out:', err);
        return null;
      } finally {
        clearTimeout(timeout);
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit & { timeoutMs?: number } = {},
    isRetry = false
  ): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 8000);

    const mergedOptions: RequestInit = {
      ...options,
      credentials: 'include',
      headers: {
        ...this.getHeaders(),
        ...(options.headers || {}),
      },
      signal: options.signal || controller.signal,
    };

    try {
      const res = await fetch(url, mergedOptions);
      clearTimeout(timeout);

      // Handle 401 Unauthorized with silent refresh rotation
      if (
        res.status === 401 &&
        !isRetry &&
        !endpoint.includes('/auth/login') &&
        !endpoint.includes('/auth/register') &&
        !endpoint.includes('/auth/refresh')
      ) {
        const newToken = await this.attemptRefresh();
        if (newToken) {
          return this.request<T>(
            endpoint,
            {
              ...options,
              headers: {
                ...(options.headers || {}),
                ...this.getHeaders(newToken),
              },
            },
            true
          );
        }
      }

      if (!res.ok) {
        throw await this.parseError(res, endpoint);
      }

      return await res.json();
    } catch (err: any) {
      if (err?.name === 'AbortError' || err?.message?.includes('aborted')) {
        throw new Error('Network timeout: Could not reach the server. Make sure the backend server is running on port 5000.');
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T>(endpoint: string, body?: any, options?: RequestInit & { timeoutMs?: number }): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
      ...options,
    });
  }

  async put<T>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async patch<T>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const api = new ApiClient();
