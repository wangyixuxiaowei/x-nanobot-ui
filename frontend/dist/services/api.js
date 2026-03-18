// API Service for communicating with nanobot-ui backend
const API_BASE = '/api';
class ApiService {
    async fetch(path, options) {
        const response = await fetch(`${API_BASE}${path}`, {
            headers: {
                'Content-Type': 'application/json',
            },
            ...options,
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({ message: 'Unknown error' }));
            throw new Error(error.message || `HTTP ${response.status}`);
        }
        return response.json();
    }
    // Config
    async getConfig() {
        return this.fetch('/config');
    }
    async saveConfig(config) {
        await this.fetch('/config', {
            method: 'POST',
            body: JSON.stringify(config),
        });
    }
    // Status
    async getStatus() {
        return this.fetch('/status');
    }
    // Cron Jobs
    async getCronJobs() {
        return this.fetch('/cron/jobs');
    }
    async createCronJob(job) {
        return this.fetch('/cron/jobs', {
            method: 'POST',
            body: JSON.stringify(job),
        });
    }
    async updateCronJob(id, job) {
        return this.fetch(`/cron/jobs/${id}`, {
            method: 'PUT',
            body: JSON.stringify(job),
        });
    }
    async deleteCronJob(id) {
        await this.fetch(`/cron/jobs/${id}`, {
            method: 'DELETE',
        });
    }
    async runCronJob(id) {
        await this.fetch(`/cron/jobs/${id}/run`, {
            method: 'POST',
        });
    }
    // Tools
    async executeTool(tool, params) {
        return this.fetch(`/tools/${tool}`, {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }
    // Sessions
    async createSession(title) {
        return this.fetch('/sessions', {
            method: 'POST',
            body: JSON.stringify({ title }),
        });
    }
    async getSessions(search, limit = 20, offset = 0) {
        const params = new URLSearchParams();
        if (search)
            params.append('search', search);
        params.append('limit', limit.toString());
        params.append('offset', offset.toString());
        return this.fetch(`/sessions?${params.toString()}`);
    }
    async getRecentSessions(limit = 10) {
        return this.fetch(`/sessions/recent?limit=${limit}`);
    }
    async getSession(sessionKey) {
        return this.fetch(`/sessions/${encodeURIComponent(sessionKey)}`);
    }
    async updateSession(sessionKey, title) {
        return this.fetch(`/sessions/${encodeURIComponent(sessionKey)}`, {
            method: 'PUT',
            body: JSON.stringify({ title }),
        });
    }
    async deleteSession(sessionKey) {
        await this.fetch(`/sessions/${encodeURIComponent(sessionKey)}`, {
            method: 'DELETE',
        });
    }
    async deleteSessionsBatch(keys) {
        return this.fetch('/sessions/batch', {
            method: 'DELETE',
            body: JSON.stringify({ keys }),
        });
    }
    async stopSession(sessionKey) {
        return this.fetch(`/sessions/${encodeURIComponent(sessionKey)}/stop`, {
            method: 'POST',
        });
    }
    // Chat with session support
    async chat(message, sessionKey) {
        const response = await this.fetch('/chat', {
            method: 'POST',
            body: JSON.stringify({ message, session_key: sessionKey }),
        });
        return response.response;
    }
    // Skills
    async getSkills() {
        return this.fetch('/skills');
    }
    async getSkill(name) {
        return this.fetch(`/skills/${encodeURIComponent(name)}`);
    }
    async createSkill(name, description = '', always = false) {
        return this.fetch('/skills', {
            method: 'POST',
            body: JSON.stringify({ name, description, always }),
        });
    }
    async updateSkill(name, update) {
        return this.fetch(`/skills/${encodeURIComponent(name)}`, {
            method: 'PUT',
            body: JSON.stringify(update),
        });
    }
    async deleteSkill(name) {
        return this.fetch(`/skills/${encodeURIComponent(name)}`, {
            method: 'DELETE',
        });
    }
}
export const apiService = new ApiService();
//# sourceMappingURL=api.js.map