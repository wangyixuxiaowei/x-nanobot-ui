// Authentication service for user management

const API_BASE = '/api';

export interface User {
  id: string;
  username: string;
  display_name: string;
  created_at: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  password: string;
  display_name: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

class AuthService {
  private token: string | null = null;
  private user: User | null = null;

  constructor() {
    // Load from localStorage on init
    this.token = localStorage.getItem('nanobot_token');
    const userJson = localStorage.getItem('nanobot_user');
    if (userJson) {
      try {
        this.user = JSON.parse(userJson);
      } catch {
        this.user = null;
      }
    }
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  getToken(): string | null {
    return this.token;
  }

  getUser(): User | null {
    return this.user;
  }

  getUserId(): string | null {
    return this.user?.id || null;
  }

  private async fetch<T>(path: string, options?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      headers,
      ...options,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await this.fetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    this.setAuth(response);
    return response;
  }

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    const response = await this.fetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    this.setAuth(response);
    return response;
  }

  async logout(): Promise<void> {
    try {
      await this.fetch('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore error
    }
    this.clearAuth();
  }

  async getCurrentUser(): Promise<User | null> {
    if (!this.token) return null;

    try {
      const user = await this.fetch<User>('/auth/me');
      this.user = user;
      localStorage.setItem('nanobot_user', JSON.stringify(user));
      return user;
    } catch {
      this.clearAuth();
      return null;
    }
  }

  private setAuth(response: AuthResponse): void {
    this.token = response.access_token;
    this.user = response.user;
    localStorage.setItem('nanobot_token', response.access_token);
    localStorage.setItem('nanobot_user', JSON.stringify(response.user));
  }

  private clearAuth(): void {
    this.token = null;
    this.user = null;
    localStorage.removeItem('nanobot_token');
    localStorage.removeItem('nanobot_user');
  }
}

export const authService = new AuthService();
