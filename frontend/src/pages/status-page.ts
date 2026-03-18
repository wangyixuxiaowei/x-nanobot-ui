import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { apiService, type StatusInfo } from '../services/api';

@customElement('status-page')
export class StatusPage extends LitElement {
  static styles = css`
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
    
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: var(--spacing-lg);
    }
    
    .card {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: var(--spacing-lg);
    }
    
    .card-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-secondary);
      margin-bottom: var(--spacing-md);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .status-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--spacing-sm) 0;
      border-bottom: 1px solid var(--border-color);
    }
    
    .status-item:last-child {
      border-bottom: none;
    }
    
    .status-label {
      color: var(--text-secondary);
    }
    
    .status-value {
      color: var(--text-primary);
      font-weight: 500;
    }
    
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
    }
    
    .status-badge.online {
      background: rgba(63, 185, 80, 0.15);
      color: var(--success-color);
    }
    
    .status-badge.offline {
      background: rgba(248, 81, 73, 0.15);
      color: var(--danger-color);
    }
    
    .status-badge::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }
    
    .provider-list {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-sm);
    }
    
    .provider-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--spacing-sm);
      background: var(--bg-tertiary);
      border-radius: var(--radius-md);
    }
    
    .provider-name {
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
    
    .refresh-btn {
      display: flex;
      align-items: center;
      gap: var(--spacing-sm);
      padding: var(--spacing-sm) var(--spacing-md);
      background: var(--bg-tertiary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      color: var(--text-primary);
      cursor: pointer;
      font-size: 14px;
      margin-bottom: var(--spacing-lg);
    }
    
    .refresh-btn:hover {
      background: var(--border-color);
    }
    
    .refresh-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    
    .loading {
      text-align: center;
      padding: var(--spacing-xl);
      color: var(--text-muted);
    }
    
    .error {
      padding: var(--spacing-md);
      background: rgba(248, 81, 73, 0.1);
      border: 1px solid var(--danger-color);
      border-radius: var(--radius-md);
      color: var(--danger-color);
      margin-bottom: var(--spacing-lg);
    }
  `;

  @state()
  private status: StatusInfo | null = null;

  @state()
  private isLoading = false;

  @state()
  private error: string | null = null;

  connectedCallback() {
    super.connectedCallback();
    this._loadStatus();
  }

  render() {
    return html`
      <h2>📊 系统状态</h2>
      
      <button 
        class="refresh-btn" 
        @click=${this._loadStatus}
        ?disabled=${this.isLoading}
      >
        🔄 ${this.isLoading ? '刷新中...' : '刷新状态'}
      </button>
      
      ${this.error ? html`
        <div class="error">${this.error}</div>
      ` : ''}
      
      ${!this.status && this.isLoading ? html`
        <div class="loading">加载中...</div>
      ` : ''}
      
      ${this.status ? html`
        <div class="grid">
          <div class="card">
            <div class="card-title">基本信息</div>
            <div class="status-item">
              <span class="status-label">版本</span>
              <span class="status-value">${this.status.version}</span>
            </div>
            <div class="status-item">
              <span class="status-label">配置路径</span>
              <span class="status-value" style="font-size: 12px;">${this.status.configPath}</span>
            </div>
            <div class="status-item">
              <span class="status-label">工作区</span>
              <span class="status-value" style="font-size: 12px;">${this.status.workspace}</span>
            </div>
          </div>
          
          <div class="card">
            <div class="card-title">模型配置</div>
            <div class="status-item">
              <span class="status-label">当前模型</span>
              <span class="status-value">${this.status.model}</span>
            </div>
            <div class="status-item">
              <span class="status-label">提供商</span>
              <span class="status-value">${this.status.provider || 'auto'}</span>
            </div>
          </div>
          
          <div class="card">
            <div class="card-title">API 密钥状态</div>
            <div class="provider-list">
              ${this.status.providers?.map(p => html`
                <div class="provider-item">
                  <span class="provider-name">${p.name}</span>
                  <span class="provider-status ${p.configured ? 'configured' : ''}">
                    ${p.configured ? '✓ 已配置' : '未配置'}
                  </span>
                </div>
              `) || '无提供商信息'}
            </div>
          </div>
          
          <div class="card">
            <div class="card-title">频道状态</div>
            <div class="provider-list">
              ${this.status.channels?.map(c => html`
                <div class="provider-item">
                  <span class="provider-name">${c.name}</span>
                  <span class="status-badge ${c.enabled ? 'online' : 'offline'}">
                    ${c.enabled ? '已启用' : '未启用'}
                  </span>
                </div>
              `) || '无频道信息'}
            </div>
          </div>
        </div>
      ` : ''}
    `;
  }

  private async _loadStatus() {
    this.isLoading = true;
    this.error = null;
    
    try {
      this.status = await apiService.getStatus();
    } catch (err) {
      this.error = err instanceof Error ? err.message : '加载状态失败';
    } finally {
      this.isLoading = false;
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'status-page': StatusPage;
  }
}
