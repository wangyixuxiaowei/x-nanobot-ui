import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { authService } from './services/auth';
import './components/sidebar';
import './components/user-header';
import './pages/chat-page';
import './pages/config-page';
import './pages/status-page';
import './pages/cron-page';
import './pages/sessions-page';
import './pages/login-page';
import './pages/register-page';

type Page = 'chat' | 'config' | 'status' | 'cron' | 'sessions';
type Route = 'chat' | 'config' | 'status' | 'cron' | 'sessions' | 'login' | 'register';

@customElement('nanobot-app')
export class NanobotApp extends LitElement {
  static styles = css`
    :host {
      display: flex;
      height: 100vh;
      width: 100vw;
      overflow: hidden;
    }
    
    .app-container {
      display: flex;
      flex: 1;
      overflow: hidden;
    }
    
    .main-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: var(--bg-primary);
    }
    
    .content {
      flex: 1;
      overflow: hidden;
      position: relative;
    }
    
    .page {
      position: absolute;
      inset: 0;
      overflow: auto;
    }
    
    .page[hidden] {
      display: none;
    }
    
    .auth-page {
      position: absolute;
      inset: 0;
      z-index: 100;
      background: var(--bg-secondary);
    }
  `;

  @state()
  private currentPage: Page = 'chat';

  @state()
  private currentRoute: Route = 'chat';

  @state()
  private isAuthenticated = false;

  @state()
  private isLoading = true;

  connectedCallback() {
    super.connectedCallback();
    this._checkAuth();
    this._handleRoute();
    
    // Listen for route changes
    window.addEventListener('popstate', () => this._handleRoute());
  }

  private async _checkAuth() {
    this.isLoading = true;
    const user = await authService.getCurrentUser();
    this.isAuthenticated = !!user;
    this.isLoading = false;
  }

  private _handleRoute() {
    const path = window.location.pathname;
    
    if (path === '/login') {
      this.currentRoute = 'login';
    } else if (path === '/register') {
      this.currentRoute = 'register';
    } else if (path === '/config') {
      this.currentRoute = 'config';
      this.currentPage = 'config';
    } else if (path === '/status') {
      this.currentRoute = 'status';
      this.currentPage = 'status';
    } else if (path === '/cron') {
      this.currentRoute = 'cron';
      this.currentPage = 'cron';
    } else if (path === '/sessions') {
      this.currentRoute = 'sessions';
      this.currentPage = 'sessions';
    } else {
      this.currentRoute = 'chat';
      this.currentPage = 'chat';
    }

    // Redirect to login if not authenticated
    if (!this.isAuthenticated && !['login', 'register'].includes(this.currentRoute)) {
      window.location.href = '/login';
      this.currentRoute = 'login';
    }
    
    // Redirect to chat if authenticated and on auth page
    if (this.isAuthenticated && ['login', 'register'].includes(this.currentRoute)) {
      window.location.href = '/';
      this.currentRoute = 'chat';
    }
  }

  private _onViewSession(_e: CustomEvent<{ sessionKey: string }>) {
    this.currentPage = 'chat';
    window.history.pushState({}, '', '/');
  }

  private _onPageChange(e: CustomEvent<Page>) {
    this.currentPage = e.detail;
    const path = e.detail === 'chat' ? '/' : `/${e.detail}`;
    window.history.pushState({}, '', path);
  }

  private _onLogout() {
    authService.logout();
    window.location.href = '/login';
  }

  render() {
    // Show loading state
    if (this.isLoading) {
      return html`<div style="display:flex;align-items:center;justify-content:center;height:100vh;">加载中...</div>`;
    }

    // Show auth pages (login/register) when not authenticated
    if (!this.isAuthenticated) {
      return html`
        <div class="auth-page">
          ${this.currentRoute === 'login' ? html`<login-page></login-page>` : ''}
          ${this.currentRoute === 'register' ? html`<register-page></register-page>` : ''}
        </div>
      `;
    }

    // Show main app when authenticated
    return html`
      <div class="app-container">
        <nanobot-sidebar
          .currentPage=${this.currentPage}
          @page-change=${this._onPageChange}
        ></nanobot-sidebar>
        
        <div class="main-container">
          <user-header @logout=${this._onLogout}></user-header>
          
          <div class="content">
            <div class="page" ?hidden=${this.currentPage !== 'chat'}>
              <chat-page></chat-page>
            </div>
            <div class="page" ?hidden=${this.currentPage !== 'config'}>
              <config-page></config-page>
            </div>
            <div class="page" ?hidden=${this.currentPage !== 'status'}>
              <status-page></status-page>
            </div>
            <div class="page" ?hidden=${this.currentPage !== 'cron'}>
              <cron-page></cron-page>
            </div>
            <div class="page" ?hidden=${this.currentPage !== 'sessions'}>
              <sessions-page @view-session=${this._onViewSession}></sessions-page>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nanobot-app': NanobotApp;
  }
}
