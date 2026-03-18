import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { authService } from '../services/auth';

@customElement('register-page')
export class RegisterPage extends LitElement {
  static styles = css`
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: var(--bg-secondary);
    }
    
    .register-container {
      width: 100%;
      max-width: 400px;
      padding: var(--spacing-xl);
      background: var(--bg-primary);
      border-radius: var(--radius-lg);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
      border: 1px solid var(--border-color);
    }
    
    .logo {
      text-align: center;
      margin-bottom: var(--spacing-xl);
    }
    
    .logo-icon {
      width: 64px;
      height: 64px;
      margin: 0 auto var(--spacing-md);
      background: var(--accent-color);
      border-radius: var(--radius-lg);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
    }
    
    .logo h1 {
      font-size: 24px;
      font-weight: 600;
      color: var(--text-primary);
      margin: 0;
    }
    
    .logo p {
      color: var(--text-secondary);
      margin: var(--spacing-xs) 0 0 0;
    }
    
    .form-group {
      margin-bottom: var(--spacing-md);
    }
    
    .form-group label {
      display: block;
      margin-bottom: var(--spacing-xs);
      font-size: 14px;
      font-weight: 500;
      color: var(--text-secondary);
    }
    
    .form-group input {
      width: 100%;
      padding: 12px 16px;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      background: var(--bg-primary);
      color: var(--text-primary);
      font-size: 15px;
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
      box-sizing: border-box;
    }
    
    .form-group input:focus {
      outline: none;
      border-color: var(--accent-color);
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }
    
    .form-group input::placeholder {
      color: var(--text-muted);
    }
    
    .form-hint {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: var(--spacing-xs);
    }
    
    .error-message {
      padding: 12px 16px;
      background: var(--danger-color-light);
      color: var(--danger-color);
      border-radius: var(--radius-md);
      font-size: 14px;
      margin-bottom: var(--spacing-md);
    }
    
    .submit-btn {
      width: 100%;
      padding: 14px;
      background: var(--accent-color);
      color: white;
      border: none;
      border-radius: var(--radius-md);
      font-size: 16px;
      font-weight: 500;
      cursor: pointer;
      transition: background var(--transition-fast);
    }
    
    .submit-btn:hover:not(:disabled) {
      background: var(--accent-hover);
    }
    
    .submit-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    
    .footer {
      text-align: center;
      margin-top: var(--spacing-lg);
      padding-top: var(--spacing-lg);
      border-top: 1px solid var(--border-color);
    }
    
    .footer p {
      color: var(--text-secondary);
      font-size: 14px;
      margin: 0;
    }
    
    .footer a {
      color: var(--accent-color);
      text-decoration: none;
      font-weight: 500;
    }
    
    .footer a:hover {
      text-decoration: underline;
    }
  `;

  @state()
  private username = '';

  @state()
  private displayName = '';

  @state()
  private password = '';

  @state()
  private confirmPassword = '';

  @state()
  private error = '';

  @state()
  private isLoading = false;

  private async _handleSubmit(e: Event) {
    e.preventDefault();
    
    // Validation
    if (!this.username || !this.displayName || !this.password) {
      this.error = '请填写所有必填项';
      return;
    }

    if (this.username.length < 3) {
      this.error = '用户名至少需要3个字符';
      return;
    }

    if (this.password.length < 6) {
      this.error = '密码至少需要6个字符';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.error = '两次输入的密码不一致';
      return;
    }

    this.isLoading = true;
    this.error = '';

    try {
      await authService.register({
        username: this.username,
        password: this.password,
        display_name: this.displayName,
      });
      
      // Redirect to chat page
      window.location.href = '/';
    } catch (err) {
      this.error = err instanceof Error ? err.message : '注册失败';
    } finally {
      this.isLoading = false;
    }
  }

  private _goToLogin() {
    window.location.href = '/login';
  }

  render() {
    return html`
      <div class="register-container">
        <div class="logo">
          <div class="logo-icon">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
              <circle cx="8" cy="14" r="1.5"/>
              <circle cx="16" cy="14" r="1.5"/>
            </svg>
          </div>
          <h1>创建账号</h1>
          <p>注册 Nanobot UI</p>
        </div>

        ${this.error ? html`
          <div class="error-message">${this.error}</div>
        ` : ''}

        <form @submit=${this._handleSubmit}>
          <div class="form-group">
            <label for="username">用户名 *</label>
            <input
              type="text"
              id="username"
              placeholder="请输入用户名"
              .value=${this.username}
              @input=${(e: InputEvent) => this.username = (e.target as HTMLInputElement).value}
              ?disabled=${this.isLoading}
            />
            <div class="form-hint">3-32个字符，支持字母、数字和下划线</div>
          </div>

          <div class="form-group">
            <label for="displayName">显示名称 *</label>
            <input
              type="text"
              id="displayName"
              placeholder="请输入显示名称"
              .value=${this.displayName}
              @input=${(e: InputEvent) => this.displayName = (e.target as HTMLInputElement).value}
              ?disabled=${this.isLoading}
            />
          </div>

          <div class="form-group">
            <label for="password">密码 *</label>
            <input
              type="password"
              id="password"
              placeholder="请输入密码"
              .value=${this.password}
              @input=${(e: InputEvent) => this.password = (e.target as HTMLInputElement).value}
              ?disabled=${this.isLoading}
            />
            <div class="form-hint">至少6个字符</div>
          </div>

          <div class="form-group">
            <label for="confirmPassword">确认密码 *</label>
            <input
              type="password"
              id="confirmPassword"
              placeholder="请再次输入密码"
              .value=${this.confirmPassword}
              @input=${(e: InputEvent) => this.confirmPassword = (e.target as HTMLInputElement).value}
              ?disabled=${this.isLoading}
            />
          </div>

          <button type="submit" class="submit-btn" ?disabled=${this.isLoading}>
            ${this.isLoading ? '注册中...' : '注 册'}
          </button>
        </form>

        <div class="footer">
          <p>已有账号？<a href="/login" @click=${(e: Event) => { e.preventDefault(); this._goToLogin(); }}>立即登录</a></p>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'register-page': RegisterPage;
  }
}
