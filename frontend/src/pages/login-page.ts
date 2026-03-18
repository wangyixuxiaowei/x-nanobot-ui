import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { authService } from '../services/auth';

@customElement('login-page')
export class LoginPage extends LitElement {
  static styles = css`
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: var(--bg-secondary);
    }
    
    .login-container {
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
  private password = '';

  @state()
  private error = '';

  @state()
  private isLoading = false;

  private async _handleSubmit(e: Event) {
    e.preventDefault();
    
    if (!this.username || !this.password) {
      this.error = '请输入用户名和密码';
      return;
    }

    this.isLoading = true;
    this.error = '';

    try {
      await authService.login({
        username: this.username,
        password: this.password,
      });
      
      // Redirect to chat page
      window.location.href = '/';
    } catch (err) {
      this.error = err instanceof Error ? err.message : '登录失败';
    } finally {
      this.isLoading = false;
    }
  }

  private _goToRegister() {
    window.location.href = '/register';
  }

  render() {
    return html`
      <div class="login-container">
        <div class="logo">
          <div class="logo-icon">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
              <circle cx="8" cy="14" r="1.5"/>
              <circle cx="16" cy="14" r="1.5"/>
            </svg>
          </div>
          <h1>欢迎回来</h1>
          <p>登录 Nanobot UI</p>
        </div>

        ${this.error ? html`
          <div class="error-message">${this.error}</div>
        ` : ''}

        <form @submit=${this._handleSubmit}>
          <div class="form-group">
            <label for="username">用户名</label>
            <input
              type="text"
              id="username"
              placeholder="请输入用户名"
              .value=${this.username}
              @input=${(e: InputEvent) => this.username = (e.target as HTMLInputElement).value}
              ?disabled=${this.isLoading}
            />
          </div>

          <div class="form-group">
            <label for="password">密码</label>
            <input
              type="password"
              id="password"
              placeholder="请输入密码"
              .value=${this.password}
              @input=${(e: InputEvent) => this.password = (e.target as HTMLInputElement).value}
              ?disabled=${this.isLoading}
            />
          </div>

          <button type="submit" class="submit-btn" ?disabled=${this.isLoading}>
            ${this.isLoading ? '登录中...' : '登 录'}
          </button>
        </form>

        <div class="footer">
          <p>还没有账号？<a href="/register" @click=${(e: Event) => { e.preventDefault(); this._goToRegister(); }}>立即注册</a></p>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'login-page': LoginPage;
  }
}
