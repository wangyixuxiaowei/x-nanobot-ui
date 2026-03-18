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
        telegram?: {
            enabled?: boolean;
            token?: string;
        };
        discord?: {
            enabled?: boolean;
            token?: string;
        };
        feishu?: {
            enabled?: boolean;
            app_id?: string;
            app_secret?: string;
        };
        whatsapp?: {
            enabled?: boolean;
        };
        slack?: {
            enabled?: boolean;
            bot_token?: string;
            app_token?: string;
        };
        email?: {
            enabled?: boolean;
        };
        qq?: {
            enabled?: boolean;
            app_id?: string;
            secret?: string;
        };
        dingtalk?: {
            enabled?: boolean;
            client_id?: string;
            client_secret?: string;
        };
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
    providers?: {
        name: string;
        configured: boolean;
    }[];
    channels?: {
        name: string;
        enabled: boolean;
    }[];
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
declare class ApiService {
    private fetch;
    getConfig(): Promise<Config>;
    saveConfig(config: Config): Promise<void>;
    getStatus(): Promise<StatusInfo>;
    getCronJobs(): Promise<CronJob[]>;
    createCronJob(job: CronJob): Promise<CronJob>;
    updateCronJob(id: string, job: Partial<CronJob>): Promise<CronJob>;
    deleteCronJob(id: string): Promise<void>;
    runCronJob(id: string): Promise<void>;
    executeTool(tool: string, params: Record<string, unknown>): Promise<unknown>;
    createSession(title?: string): Promise<Session>;
    getSessions(search?: string, limit?: number, offset?: number): Promise<SessionListResponse>;
    getRecentSessions(limit?: number): Promise<Session[]>;
    getSession(sessionKey: string): Promise<SessionDetail>;
    updateSession(sessionKey: string, title?: string): Promise<Session>;
    deleteSession(sessionKey: string): Promise<void>;
    deleteSessionsBatch(keys: string[]): Promise<{
        deleted: number;
    }>;
    stopSession(sessionKey: string): Promise<{
        success: boolean;
        message: string;
    }>;
    chat(message: string, sessionKey?: string): Promise<string>;
    getSkills(): Promise<SkillInfo[]>;
    getSkill(name: string): Promise<SkillDetail>;
    createSkill(name: string, description?: string, always?: boolean): Promise<{
        status: string;
        message: string;
        path: string;
    }>;
    updateSkill(name: string, update: {
        always?: boolean;
        content?: string;
    }): Promise<{
        status: string;
        message: string;
    }>;
    deleteSkill(name: string): Promise<{
        status: string;
        message: string;
    }>;
}
export declare const apiService: ApiService;
export {};
//# sourceMappingURL=api.d.ts.map