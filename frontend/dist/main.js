var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import './components/sidebar';
import './pages/chat-page';
import './pages/config-page';
import './pages/status-page';
import './pages/cron-page';
import './pages/sessions-page';
let NanobotApp = class NanobotApp extends LitElement {
    constructor() {
        super(...arguments);
        this.currentPage = 'chat';
    }
    render() {
        return html `
      <nanobot-sidebar
        .currentPage=${this.currentPage}
        @page-change=${this._onPageChange}
      ></nanobot-sidebar>
      
      <div class="main-container">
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
    `;
    }
    _onViewSession(e) {
        // Navigate to chat page and load the selected session
        this.currentPage = 'chat';
        // The chat-page will need to handle loading the session
        // This is done via the session-selector component
    }
    _onPageChange(e) {
        this.currentPage = e.detail;
    }
};
NanobotApp.styles = css `
    :host {
      display: flex;
      height: 100vh;
      width: 100vw;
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
  `;
__decorate([
    state()
], NanobotApp.prototype, "currentPage", void 0);
NanobotApp = __decorate([
    customElement('nanobot-app')
], NanobotApp);
export { NanobotApp };
//# sourceMappingURL=main.js.map