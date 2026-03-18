var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { apiService } from '../services/api';
let ConfigPage = class ConfigPage extends LitElement {
    constructor() {
        super(...arguments);
        this.config = {
            agents: {
                defaults: {
                    workspace: '~/.nanobot/workspace',
                    model: 'anthropic/claude-opus-4-5',
                    provider: 'auto',
                    temperature: 0.1,
                    max_tokens: 8192,
                    max_tool_iterations: 40,
                    memory_window: 100,
                }
            },
            providers: {},
            channels: {
                telegram: { enabled: false },
                discord: { enabled: false },
                feishu: { enabled: false },
                whatsapp: { enabled: false },
                slack: { enabled: false },
                email: { enabled: false },
                qq: { enabled: false },
                dingtalk: { enabled: false },
            },
            tools: {
                mcp_servers: {}
            },
            gateway: {
                host: '0.0.0.0',
                port: 18881,
                heartbeat: {
                    enabled: true,
                    interval_s: 1800
                }
            }
        };
        this.activeTab = 'general';
        this.isLoading = false;
        this.message = null;
        this.configPath = '~/.nanobot/config.json';
        // Skills state
        this.skills = [];
        this.selectedSkill = null;
        this.isLoadingSkills = false;
        this.showCreateDialog = false;
        this.newSkillName = '';
        this.newSkillDescription = '';
    }
    async connectedCallback() {
        super.connectedCallback();
        await this._loadConfig();
    }
    render() {
        return html `
      <h2>⚙️ 配置管理</h2>
      
      <div class="path-display">
        📁 配置文件路径: ${this.configPath}
      </div>
      
      ${this.message ? html `
        <div class="message ${this.message.type}">
          ${this.message.text}
        </div>
      ` : ''}
      
      <div class="tabs">
        <div 
          class="tab ${this.activeTab === 'general' ? 'active' : ''}"
          @click=${() => this.activeTab = 'general'}
        >📋 基础配置</div>
        <div 
          class="tab ${this.activeTab === 'model' ? 'active' : ''}"
          @click=${() => this.activeTab = 'model'}
        >🤖 Agent配置</div>
        <div 
          class="tab ${this.activeTab === 'providers' ? 'active' : ''}"
          @click=${() => this.activeTab = 'providers'}
        >🔑 模型API配置</div>
        <div 
          class="tab ${this.activeTab === 'channels' ? 'active' : ''}"
          @click=${() => this.activeTab = 'channels'}
        >📱 频道</div>
        <div 
          class="tab ${this.activeTab === 'mcp' ? 'active' : ''}"
          @click=${() => this.activeTab = 'mcp'}
        >🔌 MCP配置</div>
        <div 
          class="tab ${this.activeTab === 'skills' ? 'active' : ''}"
          @click=${() => { this.activeTab = 'skills'; this.loadSkills(); }}
        >🛠️ Skills</div>
        <div 
          class="tab ${this.activeTab === 'gateway' ? 'active' : ''}"
          @click=${() => this.activeTab = 'gateway'}
        >🌐 网关</div>
      </div>
      
      ${this.activeTab === 'general' ? this._renderGeneralTab() : ''}
      ${this.activeTab === 'model' ? this._renderModelTab() : ''}
      ${this.activeTab === 'providers' ? this._renderProvidersTab() : ''}
      ${this.activeTab === 'channels' ? this._renderChannelsTab() : ''}
      ${this.activeTab === 'mcp' ? this._renderMCPTab() : ''}
      ${this.activeTab === 'skills' ? this._renderSkillsTab() : ''}
      ${this.activeTab === 'gateway' ? this._renderGatewayTab() : ''}
      
      <div class="actions">
        <button 
          class="btn primary" 
          @click=${this._saveConfig}
          ?disabled=${this.isLoading}
        >
          💾 ${this.isLoading ? '保存中...' : '保存到 config.json'}
        </button>
        <button class="btn" @click=${this._loadConfig}>🔄 刷新</button>
        <button class="btn" @click=${this._resetConfig}>↩️ 重置</button>
      </div>
    `;
    }
    _renderGeneralTab() {
        return html `
      <div class="section">
        <div class="section-title">📁 工作区配置</div>
        
        <div class="form-group">
          <label>工作区路径</label>
          <input 
            type="text" 
            .value=${this.config.agents?.defaults?.workspace || ''}
            @input=${(e) => this._updateConfig('agents.defaults.workspace', e.target.value)}
            placeholder="例如: ~/.nanobot/workspace"
          />
          <div class="help-text">Nanobot 的工作目录，用于存储会话、记忆等数据</div>
        </div>
      </div>
    `;
    }
    _renderModelTab() {
        return html `
      <div class="section">
        <div class="section-title">🤖 默认配置</div>
        
        <div class="form-group">
          <label>模型名称</label>
          <input 
            type="text" 
            .value=${this.config.agents?.defaults?.model || ''}
            @input=${(e) => this._updateConfig('agents.defaults.model', e.target.value)}
            placeholder="例如: anthropic/claude-opus-4-5"
          />
          <div class="help-text">格式: 提供商/模型名，如 anthropic/claude-opus-4-5、openai/gpt-4o</div>
        </div>
        
        <div class="form-group">
          <label>模型API配置</label>
          <select 
            .value=${this.config.agents?.defaults?.provider || 'auto'}
            @change=${(e) => this._updateConfig('agents.defaults.provider', e.target.value)}
          >
            <option value="auto">自动选择</option>
            ${this._getProviderOptions()}
          </select>
          <div class="help-text">选择默认的模型API提供商</div>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label>温度 (Temperature)</label>
            <input 
              type="number" 
              step="0.1"
              min="0"
              max="2"
              .value=${this.config.agents?.defaults?.temperature ?? 0.1}
              @input=${(e) => this._updateConfig('agents.defaults.temperature', parseFloat(e.target.value))}
            />
            <div class="help-text">0-2 之间，越低越确定，越高越创造性</div>
          </div>
          
          <div class="form-group">
            <label>最大 Token</label>
            <input 
              type="number" 
              .value=${this.config.agents?.defaults?.max_tokens ?? 8192}
              @input=${(e) => this._updateConfig('agents.defaults.max_tokens', parseInt(e.target.value))}
            />
            <div class="help-text">单次响应的最大 token 数</div>
          </div>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label>最大工具迭代次数</label>
            <input 
              type="number" 
              .value=${this.config.agents?.defaults?.max_tool_iterations ?? 40}
              @input=${(e) => this._updateConfig('agents.defaults.max_tool_iterations', parseInt(e.target.value))}
            />
            <div class="help-text">防止无限循环的安全限制</div>
          </div>
          
          <div class="form-group">
            <label>记忆窗口</label>
            <input 
              type="number" 
              .value=${this.config.agents?.defaults?.memory_window ?? 100}
              @input=${(e) => this._updateConfig('agents.defaults.memory_window', parseInt(e.target.value))}
            />
            <div class="help-text">保留的最近消息数量</div>
          </div>
        </div>
      </div>
    `;
    }
    _getProviderOptions() {
        const allProviders = [
            { key: 'openrouter', name: 'OpenRouter' },
            { key: 'anthropic', name: 'Anthropic' },
            { key: 'openai', name: 'OpenAI' },
            { key: 'deepseek', name: 'DeepSeek' },
            { key: 'gemini', name: 'Gemini' },
            { key: 'moonshot', name: 'Moonshot' },
            { key: 'dashscope', name: '阿里云' },
            { key: 'zhipu', name: '智谱' },
            { key: 'minimax', name: 'MiniMax' },
            { key: 'volcengine', name: '火山引擎' },
        ];
        // 从 providers 配置中获取已配置的模型名称
        const configuredProviders = this.config.providers
            ? Object.keys(this.config.providers).filter(key => {
                const provider = this.config.providers?.[key];
                return provider && (provider.apiKey || provider.apiBase);
            })
            : [];
        // 如果有已配置的模型，只显示已配置的；否则显示全部
        const providersToShow = configuredProviders.length > 0
            ? allProviders.filter(p => configuredProviders.includes(p.key))
            : allProviders;
        return providersToShow.map(p => html `
      <option value="${p.key}">${p.name}</option>
    `);
    }
    _renderProvidersTab() {
        const providers = [
            { key: 'openrouter', name: 'OpenRouter' },
            { key: 'anthropic', name: 'Anthropic' },
            { key: 'openai', name: 'OpenAI' },
            { key: 'deepseek', name: 'DeepSeek' },
            { key: 'gemini', name: 'Gemini' },
            { key: 'moonshot', name: 'Moonshot' },
            { key: 'dashscope', name: '阿里云' },
            { key: 'zhipu', name: '智谱' },
            { key: 'minimax', name: 'MiniMax' },
            { key: 'volcengine', name: '火山引擎' },
        ];
        return html `
      <div class="section">
        <div class="section-title">🔑 模型API配置</div>
        
        ${providers.map(p => {
            const provider = this.config.providers?.[p.key] || {};
            const hasKey = provider?.apiKey;
            return html `
            <div class="provider-card">
              <div class="provider-header">
                <span class="provider-name">${p.name}</span>
                <span class="provider-status ${hasKey ? 'configured' : ''}">
                  ${hasKey ? '✓ 已配置' : '未配置'}
                </span>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>API Key</label>
                  <input 
                    type="password" 
                    .value=${provider?.apiKey || ''}
                    @input=${(e) => this._updateProviderConfig(p.key, 'apiKey', e.target.value)}
                    placeholder="输入 API Key"
                  />
                </div>
                <div class="form-group">
                  <label>API Base (可选)</label>
                  <input 
                    type="text" 
                    .value=${provider?.apiBase || ''}
                    @input=${(e) => this._updateProviderConfig(p.key, 'apiBase', e.target.value)}
                    placeholder="自定义 API 地址"
                  />
                </div>
              </div>
            </div>
          `;
        })}
      </div>
    `;
    }
    _renderChannelsTab() {
        const channels = [
            { key: 'telegram', name: 'Telegram', fields: [{ key: 'token', label: 'Bot Token', type: 'password' }] },
            { key: 'discord', name: 'Discord', fields: [{ key: 'token', label: 'Bot Token', type: 'password' }] },
            { key: 'feishu', name: '飞书', fields: [
                    { key: 'app_id', label: 'App ID', type: 'text' },
                    { key: 'app_secret', label: 'App Secret', type: 'password' }
                ] },
            { key: 'slack', name: 'Slack', fields: [
                    { key: 'bot_token', label: 'Bot Token', type: 'password' },
                    { key: 'app_token', label: 'App Token', type: 'password' }
                ] },
            { key: 'whatsapp', name: 'WhatsApp', fields: [] },
            { key: 'email', name: 'Email', fields: [] },
            { key: 'qq', name: 'QQ', fields: [
                    { key: 'app_id', label: 'App ID', type: 'text' },
                    { key: 'secret', label: 'Secret', type: 'password' }
                ] },
            { key: 'dingtalk', name: '钉钉', fields: [
                    { key: 'client_id', label: 'Client ID', type: 'text' },
                    { key: 'client_secret', label: 'Client Secret', type: 'password' }
                ] },
        ];
        return html `
      <div class="section">
        <div class="section-title">📱 频道配置</div>
        
        ${channels.map(c => {
            const channel = this.config.channels?.[c.key] || { enabled: false };
            return html `
            <div class="provider-card">
              <div class="provider-header">
                <span class="provider-name">${c.name}</span>
                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer;">
                  <input 
                    type="checkbox" 
                    .checked=${channel.enabled || false}
                    @change=${(e) => this._updateChannelConfig(c.key, 'enabled', e.target.checked)}
                  />
                  <span>启用</span>
                </label>
              </div>
              
              ${c.fields.map(f => html `
                <div class="form-group">
                  <label>${f.label}</label>
                  <input 
                    type="${f.type}" 
                    .value=${channel[f.key] || ''}
                    @input=${(e) => this._updateChannelConfig(c.key, f.key, e.target.value)}
                  />
                </div>
              `)}
            </div>
          `;
        })}
      </div>
    `;
    }
    _renderMCPTab() {
        return html `
      <div class="section">
        <div class="section-title">🔌 MCP 服务器配置</div>
        <p style="color: var(--text-muted); margin-bottom: var(--spacing-md);">
          MCP (Model Context Protocol) 允许你连接外部工具服务器。
          配置格式与 Claude Desktop / Cursor 兼容。
        </p>
        
        <div class="form-group">
          <label>MCP 服务器配置 (JSON)</label>
          <pre class="mcp-example">{
  // 样例配置 - 复制以下内容到上方文本框中使用
  // === Stdio 类型示例 (本地命令) ===
  "filesystem": {
    "type": "stdio",
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/directory"],
    "env": {},
    "tool_timeout": 30
  },
  // === HTTP/SSE 类型示例 (远程服务器) ===
  "http-server": {
    "type": "sse",
    "url": "http://localhost:3000/sse",
    "headers": {
      "Authorization": "Bearer your-token-here"
    },
    "tool_timeout": 60
  }
}</pre>
          <textarea 
            .value=${JSON.stringify(this.config.tools?.mcp_servers || {}, null, 2)}
            @input=${(e) => {
            try {
                const value = JSON.parse(e.target.value);
                this._updateConfig('tools.mcp_servers', value);
            }
            catch {
                // 忽略 JSON 解析错误
            }
        }}
          ></textarea>
          <div class="help-text">支持 stdio、sse、streamableHttp 三种类型</div>
        </div>
      </div>
    `;
    }
    _renderSkillsTab() {
        if (this.isLoadingSkills) {
            return html `
        <div class="section">
          <div class="section-title">🛠️ Skills 配置</div>
          <div class="skills-container">
            <div class="skills-list">
              <div class="skills-list-header">
                <span class="skills-list-title">技能列表</span>
              </div>
              <div style="text-align: center; padding: var(--spacing-xl); color: var(--text-muted);">
                加载中...
              </div>
            </div>
            <div class="skill-empty">
              <div class="skill-empty-icon">⏳</div>
              <p>正在加载 Skills...</p>
            </div>
          </div>
        </div>
      `;
        }
        return html `
      <div class="section">
        <div class="section-title">🛠️ Skills 配置</div>
        <p style="color: var(--text-muted); margin-bottom: var(--spacing-md);">
          Skills 是扩展 Nanobot 能力的插件，位于 workspace/skills 目录下。
          系统 Skills 不可编辑，只能查看。
        </p>
        
        <div class="skills-container">
          <div class="skills-list">
            <div class="skills-list-header">
              <span class="skills-list-title">技能列表 (${this.skills.length})</span>
              <button class="btn primary" @click=${() => this.showCreateDialog = true} style="padding: 4px 8px; font-size: 12px;">
                ➕ 新建
              </button>
            </div>
            
            ${this.skills.length === 0 ? html `
              <div style="text-align: center; padding: var(--spacing-xl); color: var(--text-muted);">
                暂无 Skills
              </div>
            ` : html `
              ${this.skills.map(skill => html `
                <div 
                  class="skill-item ${this.selectedSkill?.name === skill.name ? 'selected' : ''}"
                  @click=${() => this.selectSkill(skill.name)}
                >
                  <div class="skill-item-info">
                    <div class="skill-item-name">${skill.name}</div>
                    <div class="skill-item-desc">${skill.description}</div>
                  </div>
                  <div class="skill-item-badges">
                    ${!skill.available ? html `
                      <span class="skill-badge unavailable">⚠️</span>
                    ` : ''}
                    <span class="skill-badge ${skill.source}">${skill.source === 'builtin' ? '系统' : '自定义'}</span>
                    ${skill.always ? html `
                      <span class="skill-badge">常开</span>
                    ` : ''}
                  </div>
                </div>
              `)}
            `}
          </div>
          
          ${this.selectedSkill ? html `
            <div class="skill-detail">
              <div class="skill-detail-header">
                <div class="skill-detail-title">
                  🛠️ ${this.selectedSkill.name}
                  ${!this.selectedSkill.available ? html `
                    <span style="color: var(--danger-color); font-size: 14px;">⚠️ 不可用</span>
                  ` : ''}
                </div>
                <div class="skill-detail-actions">
                  ${this.selectedSkill.source === 'workspace' ? html `
                    <button class="btn" @click=${() => this.toggleSkillAlways(this.selectedSkill.name)}>
                      ${this.selectedSkill.always ? '🔴 关闭常开' : '🟢 开启常开'}
                    </button>
                    <button class="btn" @click=${() => this.saveSkillContent()}>
                      💾 保存内容
                    </button>
                    <button class="btn" style="color: var(--danger-color);" @click=${() => this.deleteSkill(this.selectedSkill.name)}>
                      🗑️ 删除
                    </button>
                  ` : html `
                    <span style="color: var(--text-muted); font-size: 13px;">系统 Skills 不可编辑</span>
                  `}
                </div>
              </div>
              
              <div class="skill-detail-meta">
                <div class="skill-meta-item">
                  📁 来源: ${this.selectedSkill.source === 'builtin' ? '系统' : '工作区'}
                </div>
                <div class="skill-meta-item">
                  ✅ 状态: ${this.selectedSkill.available ? '可用' : '依赖未满足'}
                </div>
                <div class="skill-meta-item">
                  🔁 常开: ${this.selectedSkill.always ? '是' : '否'}
                </div>
              </div>
              
              <div class="form-group">
                <label>描述</label>
                <div style="color: var(--text-secondary); font-size: 14px;">
                  ${this.selectedSkill.description || '无描述'}
                </div>
              </div>
              
              ${this.selectedSkill.requires && (this.selectedSkill.requires.bins?.length > 0 || this.selectedSkill.requires.env?.length > 0) ? html `
                <div class="form-group">
                  <label>依赖</label>
                  ${this.selectedSkill.requires.bins?.length > 0 ? html `
                    <div style="margin-bottom: var(--spacing-xs);">
                      <span style="color: var(--text-muted);">命令: </span>
                      ${this.selectedSkill.requires.bins.map(b => html `
                        <code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 4px; margin-right: 4px;">${b}</code>
                      `)}
                    </div>
                  ` : ''}
                  ${this.selectedSkill.requires.env?.length > 0 ? html `
                    <div>
                      <span style="color: var(--text-muted);">环境变量: </span>
                      ${this.selectedSkill.requires.env.map(e => html `
                        <code style="background: var(--bg-tertiary); padding: 2px 6px; border-radius: 4px; margin-right: 4px;">${e}</code>
                      `)}
                    </div>
                  ` : ''}
                </div>
              ` : ''}
              
              <div class="form-group skill-content-editor">
                <label>SKILL.md 内容 ${this.selectedSkill.source === 'builtin' ? '(只读)' : ''}</label>
                <textarea 
                  .value=${this.selectedSkill.content}
                  @input=${(e) => {
            if (this.selectedSkill && this.selectedSkill.source === 'workspace') {
                this.selectedSkill = { ...this.selectedSkill, content: e.target.value };
            }
        }}
                  ?readonly=${this.selectedSkill.source === 'builtin'}
                  placeholder="# Skill 内容..."
                ></textarea>
              </div>
            </div>
          ` : html `
            <div class="skill-empty">
              <div class="skill-empty-icon">🛠️</div>
              <p>选择一个 Skill 查看详情</p>
            </div>
          `}
        </div>
      </div>
      
      ${this.showCreateDialog ? html `
        <div class="dialog-overlay" @click=${() => this.showCreateDialog = false}>
          <div class="dialog" @click=${(e) => e.stopPropagation()}>
            <div class="dialog-title">🆕 新建 Skill</div>
            
            <div class="form-group">
              <label>Skill 名称</label>
              <input 
                type="text" 
                .value=${this.newSkillName}
                @input=${(e) => this.newSkillName = e.target.value}
                placeholder="例如: my-custom-skill"
              />
            </div>
            
            <div class="form-group">
              <label>描述</label>
              <input 
                type="text" 
                .value=${this.newSkillDescription}
                @input=${(e) => this.newSkillDescription = e.target.value}
                placeholder="简短描述这个 Skill 的功能"
              />
            </div>
            
            <div class="dialog-actions">
              <button class="btn" @click=${() => this.showCreateDialog = false}>取消</button>
              <button class="btn primary" @click=${() => this.createSkill()}>创建</button>
            </div>
          </div>
        </div>
      ` : ''}
    `;
    }
    _renderGatewayTab() {
        return html `
      <div class="section">
        <div class="section-title">🌐 网关配置</div>
        
        <div class="form-row">
          <div class="form-group">
            <label>主机地址</label>
            <input 
              type="text" 
              .value=${this.config.gateway?.host || '0.0.0.0'}
              @input=${(e) => this._updateConfig('gateway.host', e.target.value)}
            />
            <div class="help-text">0.0.0.0 表示监听所有地址</div>
          </div>
          
          <div class="form-group">
            <label>端口</label>
            <input 
              type="number" 
              .value=${this.config.gateway?.port || 18881}
              @input=${(e) => this._updateConfig('gateway.port', parseInt(e.target.value))}
            />
            <div class="help-text">网关服务端口</div>
          </div>
        </div>
        
        <div class="form-group">
          <label>
            <input 
              type="checkbox" 
              .checked=${this.config.gateway?.heartbeat?.enabled ?? true}
              @change=${(e) => this._updateConfig('gateway.heartbeat.enabled', e.target.checked)}
            />
            启用 Heartbeat（主动唤醒）
          </label>
        </div>
        
        <div class="form-group">
          <label>Heartbeat 间隔（秒）</label>
          <input 
            type="number" 
            .value=${this.config.gateway?.heartbeat?.interval_s || 1800}
            @input=${(e) => this._updateConfig('gateway.heartbeat.interval_s', parseInt(e.target.value))}
          />
          <div class="help-text">默认 1800 秒（30分钟）</div>
        </div>
      </div>
    `;
    }
    async _loadConfig() {
        this.isLoading = true;
        try {
            const config = await apiService.getConfig();
            if (config && Object.keys(config).length > 0) {
                this.config = { ...this.config, ...config };
            }
            this.message = null;
        }
        catch (error) {
            this.message = {
                type: 'error',
                text: `加载配置失败: ${error instanceof Error ? error.message : '未知错误'}`
            };
        }
        finally {
            this.isLoading = false;
        }
    }
    _updateConfig(path, value) {
        const keys = path.split('.');
        let current = this.config;
        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i];
            if (!(key in current) || typeof current[key] !== 'object') {
                current[key] = {};
            }
            current = current[key];
        }
        current[keys[keys.length - 1]] = value;
        this.config = { ...this.config };
    }
    _updateProviderConfig(provider, key, value) {
        if (!this.config.providers) {
            this.config.providers = {};
        }
        if (!this.config.providers[provider]) {
            this.config.providers[provider] = {};
        }
        this.config.providers[provider][key] = value;
        this.config = { ...this.config };
    }
    _updateChannelConfig(channel, key, value) {
        if (!this.config.channels) {
            this.config.channels = {};
        }
        if (!this.config.channels[channel]) {
            this.config.channels[channel] = {};
        }
        this.config.channels[channel][key] = value;
        this.config = { ...this.config };
    }
    async _saveConfig() {
        this.isLoading = true;
        this.message = null;
        try {
            await apiService.saveConfig(this.config);
            this.message = { type: 'success', text: '✅ 配置已成功保存到 config.json！' };
        }
        catch (error) {
            this.message = {
                type: 'error',
                text: `保存失败: ${error instanceof Error ? error.message : '未知错误'}`
            };
        }
        finally {
            this.isLoading = false;
        }
    }
    _resetConfig() {
        if (confirm('确定要重置所有配置吗？未保存的修改将丢失。')) {
            this._loadConfig();
        }
    }
    // ========== Skills Methods ==========
    async loadSkills() {
        this.isLoadingSkills = true;
        try {
            this.skills = await apiService.getSkills();
        }
        catch (err) {
            console.error('Failed to load skills:', err);
        }
        finally {
            this.isLoadingSkills = false;
        }
    }
    async selectSkill(skill) {
        try {
            this.selectedSkill = await apiService.getSkill(skill.name);
        }
        catch (err) {
            console.error('Failed to load skill:', err);
        }
    }
    async toggleSkillAlways(skill, event) {
        event.stopPropagation();
        try {
            await apiService.updateSkill(skill.name, { always: !skill.always });
            await this.loadSkills();
            if (this.selectedSkill?.name === skill.name) {
                this.selectedSkill = { ...this.selectedSkill, always: !skill.always };
            }
        }
        catch (err) {
            console.error('Failed to update skill:', err);
            alert('更新失败');
        }
    }
    async saveSkillContent() {
        if (!this.selectedSkill)
            return;
        try {
            await apiService.updateSkill(this.selectedSkill.name, {
                content: this.selectedSkill.content
            });
            alert('保存成功');
        }
        catch (err) {
            console.error('Failed to save skill:', err);
            alert('保存失败');
        }
    }
    async createSkill() {
        if (!this.newSkillName.trim()) {
            alert('请输入Skill名称');
            return;
        }
        try {
            await apiService.createSkill(this.newSkillName.trim(), this.newSkillDescription, false);
            this.showCreateDialog = false;
            this.newSkillName = '';
            this.newSkillDescription = '';
            await this.loadSkills();
        }
        catch (err) {
            console.error('Failed to create skill:', err);
            alert('创建失败: ' + err.message);
        }
    }
    async deleteSkill(skill) {
        if (skill.source !== 'workspace') {
            alert('只能删除workspace skills');
            return;
        }
        if (!confirm(`确定要删除 skill "${skill.name}" 吗?`)) {
            return;
        }
        try {
            await apiService.deleteSkill(skill.name);
            if (this.selectedSkill?.name === skill.name) {
                this.selectedSkill = null;
            }
            await this.loadSkills();
        }
        catch (err) {
            console.error('Failed to delete skill:', err);
            alert('删除失败');
        }
    }
    _renderSkillsTab() {
        return html `
      <div class="section">
        <h3>🛠️ Skills配置</h3>
        <p class="description">
          管理Agent Skills。Builtin skills为系统内置（只读），Workspace skills为用户自定义（可编辑）。
          <br>设置 "Always" 为true时，该skill将始终加载到上下文中。
        </p>
        
        <div class="skills-container">
          <!-- Skills List -->
          <div class="skills-list">
            <div class="skills-list-header">
              <span class="skills-list-title">Skills列表 (${this.skills.length})</span>
              <button class="btn primary" @click=${() => this.showCreateDialog = true}>+ 新建</button>
            </div>
            
            ${this.isLoadingSkills
            ? html `<div class="loading">加载中...</div>`
            : this.skills.length === 0
                ? html `<div class="empty">暂无Skills</div>`
                : html `
                  ${this.skills.map(skill => html `
                    <div 
                      class="skill-item ${this.selectedSkill?.name === skill.name ? 'selected' : ''}"
                      @click=${() => this.selectSkill(skill)}
                    >
                      <div class="skill-item-info">
                        <span class="skill-item-name">${skill.name}</span>
                        <span class="skill-item-desc">${skill.description}</span>
                      </div>
                      <div class="skill-item-badges">
                        <span class="skill-badge ${skill.source}">${skill.source}</span>
                        ${!skill.available ? html `<span class="skill-badge unavailable">⚠️</span>` : ''}
                      </div>
                    </div>
                  `)}
                `}
          </div>
          
          <!-- Skill Detail -->
          <div class="skill-detail">
            ${this.selectedSkill
            ? this._renderSkillDetail()
            : html `
                <div class="skill-empty">
                  <div class="skill-empty-icon">🛠️</div>
                  <p>选择一个Skill查看详情</p>
                </div>
              `}
          </div>
        </div>
      </div>
      
      ${this.showCreateDialog ? this._renderCreateDialog() : ''}
    `;
    }
    _renderSkillDetail() {
        if (!this.selectedSkill)
            return '';
        const skill = this.selectedSkill;
        const isBuiltin = skill.source === 'builtin';
        return html `
      <div class="skill-detail-header">
        <div class="skill-detail-title">
          ${skill.name}
          <span class="skill-badge ${skill.source}">${skill.source}</span>
          ${!skill.available ? html `<span class="skill-badge unavailable">依赖缺失</span>` : ''}
        </div>
        <div class="skill-detail-actions">
          ${!isBuiltin ? html `
            <button class="btn danger" @click=${() => this.deleteSkill(skill)}>删除</button>
          ` : ''}
        </div>
      </div>
      
      <div class="skill-detail-meta">
        <div class="skill-meta-item">
          <strong>描述:</strong> ${skill.description || '无'}
        </div>
        <div class="skill-meta-item">
          <strong>路径:</strong> ${skill.path}
        </div>
        <div class="skill-meta-item">
          <strong>Always:</strong>
          <label class="toggle-switch" @click=${(e) => e.stopPropagation()}>
            <input 
              type="checkbox" 
              .checked=${skill.always}
              @change=${() => this.toggleSkillAlways(skill, event)}
              ?disabled=${isBuiltin}
            >
            <span class="toggle-slider"></span>
          </label>
          ${isBuiltin ? html `<span style="font-size: 12px; color: var(--text-muted);">(builtin不可修改)</span>` : ''}
        </div>
        ${skill.requires?.bins?.length ? html `
          <div class="skill-meta-item">
            <strong>依赖命令:</strong> ${skill.requires.bins.join(', ')}
          </div>
        ` : ''}
        ${skill.requires?.env?.length ? html `
          <div class="skill-meta-item">
            <strong>依赖环境:</strong> ${skill.requires.env.join(', ')}
          </div>
        ` : ''}
      </div>
      
      <div class="skill-content-editor">
        <label>SKILL.md 内容 ${isBuiltin ? '(只读)' : ''}</label>
        <textarea 
          class="form-input"
          .value=${skill.content}
          @input=${(e) => {
            if (this.selectedSkill) {
                this.selectedSkill = { ...this.selectedSkill, content: e.target.value };
            }
        }}
          ?disabled=${isBuiltin}
        ></textarea>
        ${!isBuiltin ? html `
          <div style="margin-top: var(--spacing-sm);">
            <button class="btn primary" @click=${() => this.saveSkillContent()}>保存内容</button>
          </div>
        ` : ''}
      </div>
    `;
    }
    _renderCreateDialog() {
        return html `
      <div class="dialog-overlay" @click=${() => this.showCreateDialog = false}>
        <div class="dialog" @click=${(e) => e.stopPropagation()}>
          <div class="dialog-title">新建Skill</div>
          
          <div class="form-group">
            <label>名称 *</label>
            <input 
              type="text" 
              class="form-input" 
              .value=${this.newSkillName}
              @input=${(e) => this.newSkillName = e.target.value}
              placeholder="my-skill"
            >
          </div>
          
          <div class="form-group">
            <label>描述</label>
            <input 
              type="text" 
              class="form-input" 
              .value=${this.newSkillDescription}
              @input=${(e) => this.newSkillDescription = e.target.value}
              placeholder="What this skill does..."
            >
          </div>
          
          <div class="dialog-actions">
            <button class="btn" @click=${() => this.showCreateDialog = false}>取消</button>
            <button class="btn primary" @click=${() => this.createSkill()}>创建</button>
          </div>
        </div>
      </div>
    `;
    }
};
ConfigPage.styles = css `
    :host {
      display: block;
      padding: var(--spacing-lg);
      max-width: 1200px;
      margin: 0 auto;
    }
    
    h2 {
      margin-bottom: var(--spacing-lg);
      color: var(--text-primary);
    }
    
    .section {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: var(--spacing-lg);
      margin-bottom: var(--spacing-lg);
    }
    
    .section-title {
      font-size: 16px;
      font-weight: 600;
      margin-bottom: var(--spacing-md);
      color: var(--text-primary);
      display: flex;
      align-items: center;
      gap: var(--spacing-sm);
    }
    
    .form-group {
      margin-bottom: var(--spacing-md);
    }
    
    label {
      display: block;
      margin-bottom: var(--spacing-xs);
      color: var(--text-secondary);
      font-size: 13px;
    }
    
    input, select, textarea {
      width: 100%;
      padding: var(--spacing-sm) var(--spacing-md);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      background: var(--bg-primary);
      color: var(--text-primary);
      font-size: 14px;
      font-family: inherit;
    }
    
    input:focus, select:focus, textarea:focus {
      outline: none;
      border-color: var(--accent-color);
    }
    
    textarea {
      min-height: 100px;
      resize: vertical;
      font-family: 'SF Mono', Monaco, monospace;
      font-size: 13px;
    }
    
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--spacing-md);
    }
    
    @media (max-width: 768px) {
      .form-row {
        grid-template-columns: 1fr;
      }
    }
    
    .actions {
      display: flex;
      gap: var(--spacing-sm);
      margin-top: var(--spacing-lg);
      padding-top: var(--spacing-lg);
      border-top: 1px solid var(--border-color);
    }
    
    .btn {
      padding: var(--spacing-sm) var(--spacing-md);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      background: var(--bg-tertiary);
      color: var(--text-primary);
      cursor: pointer;
      font-size: 14px;
      transition: all var(--transition-fast);
    }
    
    .btn:hover {
      background: var(--border-color);
    }
    
    .btn.primary {
      background: var(--accent-color);
      color: white;
      border-color: var(--accent-color);
    }
    
    .btn.primary:hover {
      background: var(--accent-hover);
    }
    
    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    
    .provider-card {
      background: var(--bg-tertiary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      padding: var(--spacing-md);
      margin-bottom: var(--spacing-md);
      min-width: 0;
      overflow: hidden;
    }
    
    .provider-card .form-row {
      gap: 16px;
      grid-template-columns: 1fr 1fr;
      width: 100%;
    }
    
    .provider-card .form-group {
      margin-bottom: 0;
    }
    
    .provider-card input {
      width: 100%;
      box-sizing: border-box;
    }
    
    .provider-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--spacing-sm);
    }
    
    .provider-name {
      font-weight: 500;
      color: var(--text-primary);
    }
    
    .provider-status {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 10px;
      background: var(--bg-secondary);
    }
    
    .provider-status.configured {
      background: var(--success-color);
      color: white;
    }
    
    .tabs {
      display: flex;
      gap: var(--spacing-xs);
      margin-bottom: var(--spacing-md);
      border-bottom: 1px solid var(--border-color);
    }
    
    .tab {
      padding: var(--spacing-sm) var(--spacing-md);
      cursor: pointer;
      border-bottom: 2px solid transparent;
      color: var(--text-secondary);
      transition: all var(--transition-fast);
    }
    
    .tab:hover {
      color: var(--text-primary);
    }
    
    .tab.active {
      color: var(--accent-color);
      border-bottom-color: var(--accent-color);
    }
    
    .message {
      padding: var(--spacing-md);
      border-radius: var(--radius-md);
      margin-bottom: var(--spacing-md);
    }
    
    .message.success {
      background: rgba(63, 185, 80, 0.1);
      border: 1px solid var(--success-color);
      color: var(--success-color);
    }
    
    .message.error {
      background: rgba(248, 81, 73, 0.1);
      border: 1px solid var(--danger-color);
      color: var(--danger-color);
    }
    
    .path-display {
      background: var(--bg-tertiary);
      padding: var(--spacing-sm) var(--spacing-md);
      border-radius: var(--radius-md);
      font-family: 'SF Mono', Monaco, monospace;
      font-size: 13px;
      color: var(--text-secondary);
      margin-bottom: var(--spacing-md);
    }
    
    .help-text {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: var(--spacing-xs);
    }
    
    .mcp-example {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-sm);
      padding: var(--spacing-md);
      font-size: 12px;
      font-family: 'Consolas', 'Monaco', monospace;
      overflow-x: auto;
      white-space: pre-wrap;
      word-break: break-all;
      color: var(--text-secondary);
      margin-bottom: var(--spacing-md);
    }
    
    /* Skills styles */
    .skills-container {
      display: grid;
      grid-template-columns: 300px 1fr;
      gap: var(--spacing-lg);
      min-height: 400px;
    }
    
    .skills-list {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: var(--spacing-md);
      max-height: 500px;
      overflow-y: auto;
    }
    
    .skills-list-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--spacing-md);
      padding-bottom: var(--spacing-sm);
      border-bottom: 1px solid var(--border-color);
    }
    
    .skills-list-title {
      font-weight: 600;
      color: var(--text-primary);
    }
    
    .skill-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--spacing-sm) var(--spacing-md);
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: all var(--transition-fast);
      margin-bottom: var(--spacing-xs);
    }
    
    .skill-item:hover {
      background: var(--bg-tertiary);
    }
    
    .skill-item.selected {
      background: var(--accent-color);
      color: white;
    }
    
    .skill-item-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    
    .skill-item-name {
      font-weight: 500;
      font-size: 14px;
    }
    
    .skill-item-desc {
      font-size: 12px;
      opacity: 0.7;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 180px;
    }
    
    .skill-item-badges {
      display: flex;
      gap: 4px;
    }
    
    .skill-badge {
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 8px;
      background: var(--bg-tertiary);
      color: var(--text-secondary);
    }
    
    .skill-badge.builtin {
      background: var(--accent-color);
      color: white;
    }
    
    .skill-badge.workspace {
      background: var(--success-color);
      color: white;
    }
    
    .skill-badge.unavailable {
      background: var(--danger-color);
      color: white;
    }
    
    .skill-detail {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: var(--spacing-lg);
    }
    
    .skill-detail-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: var(--spacing-md);
      padding-bottom: var(--spacing-md);
      border-bottom: 1px solid var(--border-color);
    }
    
    .skill-detail-title {
      font-size: 18px;
      font-weight: 600;
      color: var(--text-primary);
      display: flex;
      align-items: center;
      gap: var(--spacing-sm);
    }
    
    .skill-detail-actions {
      display: flex;
      gap: var(--spacing-sm);
    }
    
    .skill-detail-meta {
      display: flex;
      gap: var(--spacing-md);
      margin-bottom: var(--spacing-md);
      flex-wrap: wrap;
    }
    
    .skill-meta-item {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      color: var(--text-secondary);
    }
    
    .skill-content-editor {
      margin-top: var(--spacing-md);
    }
    
    .skill-content-editor textarea {
      min-height: 300px;
      font-size: 13px;
      line-height: 1.5;
    }
    
    .skill-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: var(--text-muted);
      text-align: center;
      padding: var(--spacing-xl);
    }
    
    .skill-empty-icon {
      font-size: 48px;
      margin-bottom: var(--spacing-md);
      opacity: 0.5;
    }
    
    .dialog-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    
    .dialog {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: var(--spacing-lg);
      width: 400px;
      max-width: 90%;
    }
    
    .dialog-title {
      font-size: 18px;
      font-weight: 600;
      margin-bottom: var(--spacing-md);
      color: var(--text-primary);
    }
    
    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--spacing-sm);
      margin-top: var(--spacing-lg);
    }
    
    .toggle-switch {
      position: relative;
      width: 44px;
      height: 24px;
    }
    
    .toggle-switch input {
      opacity: 0;
      width: 0;
      height: 0;
    }
    
    .toggle-slider {
      position: absolute;
      cursor: pointer;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: var(--bg-tertiary);
      transition: 0.3s;
      border-radius: 24px;
    }
    
    .toggle-slider:before {
      position: absolute;
      content: "";
      height: 18px;
      width: 18px;
      left: 3px;
      bottom: 3px;
      background-color: white;
      transition: 0.3s;
      border-radius: 50%;
    }
    
    .toggle-switch input:checked + .toggle-slider {
      background-color: var(--accent-color);
    }
    
    .toggle-switch input:checked + .toggle-slider:before {
      transform: translateX(20px);
    }
  `;
__decorate([
    state()
], ConfigPage.prototype, "config", void 0);
__decorate([
    state()
], ConfigPage.prototype, "activeTab", void 0);
__decorate([
    state()
], ConfigPage.prototype, "isLoading", void 0);
__decorate([
    state()
], ConfigPage.prototype, "message", void 0);
__decorate([
    state()
], ConfigPage.prototype, "configPath", void 0);
__decorate([
    state()
], ConfigPage.prototype, "skills", void 0);
__decorate([
    state()
], ConfigPage.prototype, "selectedSkill", void 0);
__decorate([
    state()
], ConfigPage.prototype, "isLoadingSkills", void 0);
__decorate([
    state()
], ConfigPage.prototype, "showCreateDialog", void 0);
__decorate([
    state()
], ConfigPage.prototype, "newSkillName", void 0);
__decorate([
    state()
], ConfigPage.prototype, "newSkillDescription", void 0);
ConfigPage = __decorate([
    customElement('config-page')
], ConfigPage);
export { ConfigPage };
//# sourceMappingURL=config-page.js.map