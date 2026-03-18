var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
const NAV_ITEMS = [
    { id: 'chat', label: '对话', icon: '💬' },
    { id: 'sessions', label: '会话管理', icon: '📁' },
    { id: 'config', label: '配置', icon: '⚙️' },
    { id: 'cron', label: '定时任务', icon: '⏱️' },
    { id: 'status', label: '状态', icon: '📈' },
];
let Sidebar = class Sidebar extends LitElement {
    constructor() {
        super(...arguments);
        this.currentPage = 'chat';
        this.collapsed = false;
    }
    render() {
        return html `
      <div class="header">
        <button class="toggle-btn" @click=${this._toggleCollapse} title=${this.collapsed ? '展开' : '折叠'}>
          ${this.collapsed ? '☰' : '☰'}
        </button>
        <div class="logo">
          <span class="logo-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
            <circle cx="8" cy="14" r="1.5"/>
            <circle cx="16" cy="14" r="1.5"/>
          </svg>
        </span>
          <span>Nanobot UI</span>
        </div>
      </div>

      <nav class="nav">
        ${NAV_ITEMS.map(item => html `
          <div
            class="nav-item ${this.currentPage === item.id ? 'active' : ''}"
            @click=${() => this._selectPage(item.id)}
            title="${item.label}"
          >
            <span class="nav-icon">${item.icon}</span>
            <span class="nav-label">${item.label}</span>
          </div>
        `)}
      </nav>

      <div class="footer">
        Nanobot UI v0.1.0
      </div>
    `;
    }
    _toggleCollapse() {
        this.collapsed = !this.collapsed;
        if (this.collapsed) {
            this.classList.add('collapsed');
        }
        else {
            this.classList.remove('collapsed');
        }
        this.dispatchEvent(new CustomEvent('sidebar-toggle', {
            detail: { collapsed: this.collapsed },
            bubbles: true,
            composed: true,
        }));
    }
    _selectPage(page) {
        this.dispatchEvent(new CustomEvent('page-change', {
            detail: page,
            bubbles: true,
            composed: true,
        }));
    }
};
Sidebar.styles = css `
    :host {
      display: flex;
      flex-direction: column;
      width: 240px;
      background: var(--bg-secondary);
      border-right: 1px solid var(--border-color);
      transition: width var(--transition-normal);
      flex-shrink: 0;
    }

    :host(.collapsed) {
      width: 60px;
    }

    .header {
      padding: var(--spacing-md);
      border-bottom: 1px solid var(--border-color);
      display: flex;
      align-items: center;
      gap: var(--spacing-sm);
      min-height: 56px;
      box-sizing: border-box;
    }

    :host(.collapsed) .header {
      padding: var(--spacing-md) var(--spacing-sm);
      justify-content: center;
    }

    .toggle-btn {
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      color: var(--text-secondary);
      cursor: pointer;
      font-size: 18px;
      transition: all var(--transition-fast);
      flex-shrink: 0;
    }

    .toggle-btn:hover {
      background: var(--bg-tertiary);
      color: var(--text-primary);
      border-color: var(--text-muted);
    }

    .logo {
      display: flex;
      align-items: center;
      gap: var(--spacing-sm);
      font-size: 16px;
      font-weight: 600;
      color: var(--text-primary);
      overflow: hidden;
      white-space: nowrap;
      opacity: 1;
      transition: opacity var(--transition-fast), width var(--transition-fast);
      height: 36px;
    }

    :host(.collapsed) .logo {
      opacity: 0;
      width: 0;
      flex: 0;
    }

    .logo-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: var(--accent-color);
    }

    .nav {
      flex: 1;
      padding: var(--spacing-sm);
      overflow-y: auto;
      overflow-x: hidden;
    }

    :host(.collapsed) .nav {
      padding: var(--spacing-sm) var(--spacing-xs);
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: var(--spacing-sm);
      padding: 10px var(--spacing-md);
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: all var(--transition-fast);
      color: var(--text-secondary);
      margin-bottom: var(--spacing-xs);
      height: 40px;
      white-space: nowrap;
      overflow: hidden;
    }

    :host(.collapsed) .nav-item {
      padding: 10px;
      justify-content: center;
    }

    .nav-item:hover {
      background: var(--bg-tertiary);
      color: var(--text-primary);
    }

    .nav-item.active {
      background: var(--accent-color);
      color: white;
    }

    .nav-icon {
      font-size: 18px;
      width: 24px;
      text-align: center;
      flex-shrink: 0;
    }

    .nav-label {
      font-size: 14px;
      opacity: 1;
      transition: opacity var(--transition-fast);
    }

    :host(.collapsed) .nav-label {
      opacity: 0;
      width: 0;
      display: none;
    }

    .footer {
      padding: var(--spacing-md);
      border-top: 1px solid var(--border-color);
      font-size: 12px;
      color: var(--text-muted);
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      opacity: 1;
      transition: opacity var(--transition-fast);
    }

    :host(.collapsed) .footer {
      opacity: 0;
      padding: var(--spacing-md) var(--spacing-xs);
    }
  `;
__decorate([
    property({ type: String })
], Sidebar.prototype, "currentPage", void 0);
__decorate([
    state()
], Sidebar.prototype, "collapsed", void 0);
Sidebar = __decorate([
    customElement('nanobot-sidebar')
], Sidebar);
export { Sidebar };
//# sourceMappingURL=sidebar.js.map