// API Service for communicating with nanobot-ui backend

import { authService } from './auth';

const API_BASE = '/api';

export interface Config {
  agents?: {
    defaults?: {
      workspace?: string;
      model?: string;
      provider?: string;
      temperature?: number;
      max_tokens?: number;
      max_tool_iterations?: number;
      memory_window?: number;
    };
  };
  providers?: Record<string, {
    apiKey?: string;
    apiBase?: string;
    extraHeaders?: Record<string, string>;
  }>;
  channels?: {
    telegram?: { enabled?: boolean; token?: string };
    discord?: { enabled?: boolean; token?: string };
    feishu?: { enabled?: boolean; app_id?: string; app_secret?: string };
    whatsapp?: { enabled?: boolean };
    slack?: { enabled?: boolean; bot_token?: string; app_token?: string };
    email?: { enabled?: boolean };
    qq?: { enabled?: boolean; app_id?: string; secret?: string };
    dingtalk?: { enabled?: boolean; client_id?: string; client_secret?: string };
  };
  tools?: {
    mcp_servers?: Record<string, {
      type?: 'stdio' | 'sse' | 'streamableHttp';
      command?: string;
      args?: string[];
      env?: Record<string, string>;
      url?: string;
      headers?: Record<string, string>;
      tool_timeout?: number;
    }>;
  };
  gateway?: {
    host?: string;
    port?: number;
    heartbeat?: {
      enabled?: boolean;
      interval_s?: number;
    };
  };
}

export interface StatusInfo {
  version: string;
  configPath: string;
  workspace: string;
  model: string;
  provider?: string;
  providers?: { name: string; configured: boolean }[];
  channels?: { name: string; enabled: boolean }[];
}

export interface CronJob {
  id: string;
  name: string;
  enabled: boolean;
  schedule: {
    kind: 'cron' | 'every' | 'at';
    expr?: string;
    everyMs?: number;
    at?: string;
    tz?: string;
  };
  payload: {
    kind: 'systemEvent' | 'agentTurn';
    message: string;
    channel?: string;
    to?: string;
  };
}

export interface SkillInfo {
  name: string;
  description: string;
  source: 'builtin' | 'workspace';
  available: boolean;
  always: boolean;
  requires: {
    bins: string[];
    env: string[];
  };
  path: string;
}

export interface SkillDetail extends SkillInfo {
  content: string;
  full_content: string;
}

export interface Session {
  key: string;
  title: string;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface SessionDetail extends Session {
  messages: {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
  }[];
}

export interface SessionListResponse {
  total: number;
  sessions: Session[];
}

class ApiService {
  private async fetch<T>(path: string, options?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add auth token if available
    const token = authService.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      headers,
      ...options,
    });

    if (!response.ok) {
      // Handle 401 - redirect to login
      if (response.status === 401) {
        authService.logout();
        window.location.href = '/login';
        throw new Error('Session expired, please login again');
      }
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  }



  // Config
  async getConfig(): Promise<Config> {
    return this.fetch<Config>('/config');
  }

  async saveConfig(config: Config): Promise<void> {
    await this.fetch('/config', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  // Status
  async getStatus(): Promise<StatusInfo> {
    return this.fetch<StatusInfo>('/status');
  }

  // Cron Jobs
  async getCronJobs(): Promise<CronJob[]> {
    return this.fetch<CronJob[]>('/cron/jobs');
  }

  async createCronJob(job: CronJob): Promise<CronJob> {
    return this.fetch<CronJob>('/cron/jobs', {
      method: 'POST',
      body: JSON.stringify(job),
    });
  }

  async updateCronJob(id: string, job: Partial<CronJob>): Promise<CronJob> {
    return this.fetch<CronJob>(`/cron/jobs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(job),
    });
  }

  async deleteCronJob(id: string): Promise<void> {
    await this.fetch(`/cron/jobs/${id}`, {
      method: 'DELETE',
    });
  }

  async runCronJob(id: string): Promise<void> {
    await this.fetch(`/cron/jobs/${id}/run`, {
      method: 'POST',
    });
  }

  // Tools
  async executeTool(tool: string, params: Record<string, unknown>): Promise<unknown> {
    return this.fetch(`/tools/${tool}`, {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  // Sessions
  async createSession(title?: string): Promise<Session> {
    return this.fetch<Session>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  }

  async getSessions(search?: string, limit: number = 20, offset: number = 0): Promise<SessionListResponse> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    params.append('limit', limit.toString());
    params.append('offset', offset.toString());
    return this.fetch<SessionListResponse>(`/sessions?${params.toString()}`);
  }

  async getRecentSessions(limit: number = 10): Promise<Session[]> {
    return this.fetch<Session[]>(`/sessions/recent?limit=${limit}`);
  }

  async getSession(sessionKey: string): Promise<SessionDetail> {
    return this.fetch<SessionDetail>(`/sessions/${encodeURIComponent(sessionKey)}`);
  }

  async updateSession(sessionKey: string, title?: string): Promise<Session> {
    return this.fetch<Session>(`/sessions/${encodeURIComponent(sessionKey)}`, {
      method: 'PUT',
      body: JSON.stringify({ title }),
    });
  }

  async deleteSession(sessionKey: string): Promise<void> {
    await this.fetch(`/sessions/${encodeURIComponent(sessionKey)}`, {
      method: 'DELETE',
    });
  }

  async deleteSessionsBatch(keys: string[]): Promise<{ deleted: number }> {
    return this.fetch<{ deleted: number }>('/sessions/batch', {
      method: 'DELETE',
      body: JSON.stringify({ keys }),
    });
  }

  async stopSession(sessionKey: string): Promise<{ success: boolean; message: string }> {
    return this.fetch<{ success: boolean; message: string }>(`/sessions/${encodeURIComponent(sessionKey)}/stop`, {
      method: 'POST',
    });
  }

  // Chat with session support
  async chat(message: string, sessionKey?: string): Promise<string> {
    const response = await this.fetch<{ response: string }>('/chat', {
      method: 'POST',
      body: JSON.stringify({ message, session_key: sessionKey }),
    });
    return response.response;
  }

  // Skills
  async getSkills(): Promise<SkillInfo[]> {
    return this.fetch<SkillInfo[]>('/skills');
  }

  async getSkill(name: string): Promise<SkillDetail> {
    return this.fetch<SkillDetail>(`/skills/${encodeURIComponent(name)}`);
  }

  async createSkill(name: string, description: string = '', always: boolean = false): Promise<{ status: string; message: string; path: string }> {
    return this.fetch('/skills', {
      method: 'POST',
      body: JSON.stringify({ name, description, always }),
    });
  }

  async updateSkill(name: string, update: { always?: boolean; content?: string }): Promise<{ status: string; message: string }> {
    return this.fetch(`/skills/${encodeURIComponent(name)}`, {
      method: 'PUT',
      body: JSON.stringify(update),
    });
  }

  async deleteSkill(name: string): Promise<{ status: string; message: string }> {
    return this.fetch(`/skills/${encodeURIComponent(name)}`, {
      method: 'DELETE',
    });
  }
}

export const apiService = new ApiService();
