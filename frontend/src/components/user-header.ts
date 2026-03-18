import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { authService, User } from '../services/auth';

@customElement('user-header')
export class UserHeader extends LitElement {
  static styles = css`
    :host {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding: var(--spacing-sm) var(--spacing-lg);
      background: var(--bg-primary);
      border-bottom: 1px solid var(--border-color);
      gap: var(--spacing-md);
    }
    
    .user-info {
      display: flex;
      align-items: center;
      gap: var(--spacing-sm);
      color: var(--text-secondary);
      font-size: 14px;
    }
    
    .user-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--accent-color);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 500;
    }
    
    .username {
      font-weight: 500;
      color: var(--text-primary);
    }
    
    .logout-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: transparent;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      color: var(--text-secondary);
      font-size: 13px;
      cursor: pointer;
      transition: all var(--transition-fast);
    }
    
    .logout-btn:hover {
      background: var(--danger-color-light);
      color: var(--danger-color);
      border-color: var(--danger-color);
    }
  `;

  @state()
  private user: User | null = null;

  connectedCallback() {
    super.connectedCallback();
    this.user = authService.getUser();
  }

  private _handleLogout() {
    this.dispatchEvent(new CustomEvent('logout', {
      bubbles: true,
      composed: true,
    }));
  }

  private _getInitials(name: string): string {
    return name.charAt(0).toUpperCase();
  }

  render() {
    if (!this.user) {
      return html``;
    }

    return html`
      <div class="user-info">
        <div class="user-avatar">${this._getInitials(this.user.display_name)}</div>
        <span>欢迎,</span>
        <span class="username">${this.user.display_name}</span>
      </div>
      
      <button class="logout-btn" @click=${this._handleLogout} title="退出登录">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
          <polyline points="16 17 21 12 16 7"></polyline>
          <line x1="21" y1="12" x2="9" y2="12"></line>
        </svg>
        退出
      </button>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'user-header': UserHeader;
  }
}
