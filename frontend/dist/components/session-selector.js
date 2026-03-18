var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { LitElement, html, css } from 'lit';
import { customElement, state, property } from 'lit/decorators.js';
import { apiService } from '../services/api';
let SessionSelector = class SessionSelector extends LitElement {
    constructor() {
        super(...arguments);
        this.currentSessionKey = '';
        this.sessions = [];
        this.isOpen = false;
        this.isLoading = false;
    }
    connectedCallback() {
        super.connectedCallback();
        this.loadSessions();
        // Close dropdown when clicking outside
        this._boundHandleClickOutside = this._handleClickOutside.bind(this);
        document.addEventListener('click', this._boundHandleClickOutside);
    }
    disconnectedCallback() {
        super.disconnectedCallback();
        document.removeEventListener('click', this._boundHandleClickOutside);
    }
    async loadSessions() {
        this.isLoading = true;
        try {
            this.sessions = await apiService.getRecentSessions(10);
            // If no current session set, use the most recent one
            if (!this.currentSessionKey && this.sessions.length > 0) {
                this.currentSessionKey = this.sessions[0].key;
                this._emitSessionChange();
            }
        }
        catch (error) {
            console.error('Failed to load sessions:', error);
        }
        finally {
            this.isLoading = false;
        }
    }
    _handleClickOutside(e) {
        if (!this.contains(e.target)) {
            this.isOpen = false;
        }
    }
    _toggleDropdown(e) {
        if (e) {
            e.stopPropagation();
        }
        this.isOpen = !this.isOpen;
        if (this.isOpen) {
            this.loadSessions();
        }
    }
    _selectSession(session) {
        this.currentSessionKey = session.key;
        this.isOpen = false;
        this._emitSessionChange();
    }
    _emitSessionChange() {
        this.dispatchEvent(new CustomEvent('session-change', {
            detail: { sessionKey: this.currentSessionKey },
            bubbles: true,
            composed: true,
        }));
    }
    async _createNewSession() {
        try {
            const session = await apiService.createSession();
            this.currentSessionKey = session.key;
            this.sessions = [session, ...this.sessions.slice(0, 9)];
            this.isOpen = false;
            this._emitSessionChange();
            this.dispatchEvent(new CustomEvent('session-created', {
                detail: { session },
                bubbles: true,
                composed: true,
            }));
        }
        catch (error) {
            console.error('Failed to create session:', error);
        }
    }
    _formatTime(dateStr) {
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        if (minutes < 1)
            return '刚刚';
        if (minutes < 60)
            return `${minutes}分钟前`;
        if (hours < 24)
            return `${hours}小时前`;
        if (days < 7)
            return `${days}天前`;
        return date.toLocaleDateString();
    }
    _getCurrentSessionTitle() {
        const session = this.sessions.find(s => s.key === this.currentSessionKey);
        return session?.title || '选择会话';
    }
    render() {
        return html `
      <div class="selector">
        <div class="dropdown">
          <button 
            class="dropdown-btn ${this.isOpen ? 'open' : ''}" 
            @click=${(e) => this._toggleDropdown(e)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            <span>${this._getCurrentSessionTitle()}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
          
          <div class="dropdown-menu ${this.isOpen ? 'open' : ''}">
            ${this.isLoading ? html `
              <div class="loading">加载中...</div>
            ` : this.sessions.length === 0 ? html `
              <div class="empty-state">暂无会话</div>
            ` : html `
              ${this.sessions.map(session => html `
                <div 
                  class="dropdown-item ${session.key === this.currentSessionKey ? 'active' : ''}"
                  @click=${(e) => { e.stopPropagation(); this._selectSession(session); }}
                >
                  <svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  </svg>
                  <div class="info">
                    <div class="title">${session.title}</div>
                    <div class="meta">${session.message_count} 条消息 · ${this._formatTime(session.updated_at)}</div>
                  </div>
                </div>
              `)}
            `}
            <div class="dropdown-footer">
              <a href="/sessions" @click=${(e) => { e.preventDefault(); this._navigateToSessions(); }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="3"></circle>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
                查看全部会话
              </a>
            </div>
          </div>
        </div>
        
        <button class="new-session-btn" @click=${this._createNewSession} title="新建会话">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          新会话
        </button>
      </div>
    `;
    }
    _navigateToSessions() {
        this.isOpen = false;
        this.dispatchEvent(new CustomEvent('navigate', {
            detail: { page: 'sessions' },
            bubbles: true,
            composed: true,
        }));
    }
};
SessionSelector.styles = css `
    :host {
      display: block;
      position: relative;
    }
    
    .selector {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .dropdown {
      position: relative;
    }
    
    .dropdown-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      color: var(--text-primary);
      font-size: 14px;
      cursor: pointer;
      transition: all var(--transition-fast);
      min-width: 160px;
    }
    
    .dropdown-btn:hover {
      background: var(--bg-tertiary);
      border-color: var(--accent-color);
    }
    
    .dropdown-btn svg {
      transition: transform var(--transition-fast);
    }
    
    .dropdown-btn.open svg {
      transform: rotate(180deg);
    }
    
    .dropdown-menu {
      position: absolute;
      top: 100%;
      left: 0;
      margin-top: 4px;
      min-width: 240px;
      max-height: 320px;
      overflow-y: auto;
      background: var(--bg-primary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 1000;
      display: none;
    }
    
    .dropdown-menu.open {
      display: block;
    }
    
    .dropdown-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      cursor: pointer;
      transition: background var(--transition-fast);
      border-bottom: 1px solid var(--border-color-light);
    }
    
    .dropdown-item:last-child {
      border-bottom: none;
    }
    
    .dropdown-item:hover {
      background: var(--bg-secondary);
    }
    
    .dropdown-item.active {
      background: var(--accent-color-light);
      color: var(--accent-color);
    }
    
    .dropdown-item .icon {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }
    
    .dropdown-item .info {
      flex: 1;
      min-width: 0;
    }
    
    .dropdown-item .title {
      font-size: 14px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .dropdown-item .meta {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 2px;
    }
    
    .dropdown-footer {
      padding: 8px 12px;
      border-top: 1px solid var(--border-color);
      background: var(--bg-secondary);
    }
    
    .dropdown-footer a {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--accent-color);
      text-decoration: none;
    }
    
    .dropdown-footer a:hover {
      text-decoration: underline;
    }
    
    .new-session-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: var(--accent-color);
      color: white;
      border: none;
      border-radius: var(--radius-md);
      font-size: 13px;
      cursor: pointer;
      transition: background var(--transition-fast);
    }
    
    .new-session-btn:hover {
      background: var(--accent-hover);
    }
    
    .empty-state {
      padding: 16px;
      text-align: center;
      color: var(--text-muted);
      font-size: 13px;
    }
    
    .loading {
      padding: 16px;
      text-align: center;
      color: var(--text-muted);
    }
  `;
__decorate([
    property({ type: String })
], SessionSelector.prototype, "currentSessionKey", void 0);
__decorate([
    state()
], SessionSelector.prototype, "sessions", void 0);
__decorate([
    state()
], SessionSelector.prototype, "isOpen", void 0);
__decorate([
    state()
], SessionSelector.prototype, "isLoading", void 0);
SessionSelector = __decorate([
    customElement('session-selector')
], SessionSelector);
export { SessionSelector };
//# sourceMappingURL=session-selector.js.map