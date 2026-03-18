var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { LitElement, html, css } from 'lit';
import { customElement, state, query } from 'lit/decorators.js';
import { apiService } from '../services/api';
import { websocketService } from '../services/websocket';
import '../components/session-selector';
let ChatPage = class ChatPage extends LitElement {
    constructor() {
        super(...arguments);
        this.messages = [];
        this.isLoading = false;
        this.currentSessionKey = '';
    }
    connectedCallback() {
        super.connectedCallback();
        websocketService.onMessage(this._handleWebSocketMessage.bind(this));
        websocketService.connect();
    }
    disconnectedCallback() {
        super.disconnectedCallback();
        websocketService.disconnect();
    }
    async _loadSessionHistory(sessionKey) {
        try {
            const session = await apiService.getSession(sessionKey);
            if (session && session.messages) {
                this.messages = session.messages.map(m => ({
                    id: m.id,
                    role: m.role,
                    content: m.content,
                    timestamp: new Date(m.timestamp),
                }));
            }
            else {
                this.messages = [];
            }
        }
        catch (error) {
            console.error('Failed to load session history:', error);
            this.messages = [];
        }
    }
    _handleSessionChange(e) {
        const { sessionKey } = e.detail;
        this.currentSessionKey = sessionKey;
        this._loadSessionHistory(sessionKey);
    }
    _handleSessionCreated(e) {
        const { session } = e.detail;
        this.currentSessionKey = session.key;
        this.messages = [];
    }
    async _refreshChat() {
        if (this.currentSessionKey) {
            await this._loadSessionHistory(this.currentSessionKey);
        }
    }
    async _clearChat() {
        if (confirm('确定要清空当前会话的消息吗？')) {
            this.messages = [];
            // Create a new session after clearing
            try {
                const session = await apiService.createSession();
                this.currentSessionKey = session.key;
            }
            catch (error) {
                console.error('Failed to create new session:', error);
            }
        }
    }
    async _stopGeneration() {
        if (this.currentSessionKey) {
            try {
                await apiService.stopSession(this.currentSessionKey);
                this.isLoading = false;
            }
            catch (error) {
                console.error('Failed to stop session:', error);
            }
        }
    }
    render() {
        return html `
      <div class="toolbar">
        <session-selector
          .currentSessionKey=${this.currentSessionKey}
          @session-change=${this._handleSessionChange}
          @session-created=${this._handleSessionCreated}
          @navigate=${this._handleNavigate}
        ></session-selector>
        
        <div class="toolbar-divider"></div>
        
        <div class="toolbar-actions">
          <button class="icon-btn" title="刷新" @click=${this._refreshChat}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="23 4 23 10 17 10"></polyline>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
          </button>
          <button class="icon-btn danger" title="清空会话" @click=${this._clearChat}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>

      <div class="chat-container" @scroll=${this._onScroll}>
        <div class="messages">
          ${this.messages.length === 0 ? html `
            <div class="empty-state">
              <h3>👋 欢迎使用 Nanobot UI</h3>
              <p>在下方输入框开始与 AI 助手对话</p>
            </div>
          ` : this.messages.map(msg => this._renderMessage(msg))}
          
          ${this.isLoading ? html `
            <div class="message assistant">
              <div class="avatar">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
                  <circle cx="8" cy="14" r="1.5"/>
                  <circle cx="16" cy="14" r="1.5"/>
                </svg>
              </div>
              <div>
                <div class="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          ` : ''}
        </div>
      </div>
      
      <div class="input-container">
        <div class="input-wrapper">
          <textarea
            class="message-input"
            placeholder=${this.currentSessionKey ? '输入消息...' : '请先选择或创建会话'}
            rows="1"
            @keydown=${this._onKeyDown}
            ?disabled=${this.isLoading || !this.currentSessionKey}
          ></textarea>
          ${this.isLoading ? html `
            <button class="stop-btn" @click=${this._stopGeneration}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2"></rect>
              </svg>
              停止
            </button>
          ` : html `
            <button 
              class="send-btn" 
              @click=${this._sendMessage}
              ?disabled=${!this.currentSessionKey}
              title="发送"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          `}
        </div>
      </div>
    `;
    }
    _renderMessage(msg) {
        return html `
      <div class="message ${msg.role}">
        <div class="avatar">${msg.role === 'user' ? html `<span>👤</span>` : html `
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
                    <circle cx="8" cy="14" r="1.5"/>
                    <circle cx="16" cy="14" r="1.5"/>
                  </svg>
                `}</div>
        <div>
          <div class="content">${msg.content}</div>
          <div class="timestamp">
            ${msg.timestamp.toLocaleTimeString()}
          </div>
        </div>
      </div>
    `;
    }
    async _sendMessage() {
        const content = this.inputEl.value.trim();
        if (!content || this.isLoading || !this.currentSessionKey)
            return;
        // Add user message
        const userMsg = {
            id: Date.now().toString(),
            role: 'user',
            content,
            timestamp: new Date(),
        };
        this.messages = [...this.messages, userMsg];
        this.inputEl.value = '';
        this.isLoading = true;
        try {
            // Call API with session key
            const response = await apiService.chat(content, this.currentSessionKey);
            const assistantMsg = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: response,
                timestamp: new Date(),
            };
            this.messages = [...this.messages, assistantMsg];
        }
        catch (error) {
            const errorMsg = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: `❌ 错误: ${error instanceof Error ? error.message : '未知错误'}`,
                timestamp: new Date(),
            };
            this.messages = [...this.messages, errorMsg];
        }
        finally {
            this.isLoading = false;
            this._scrollToBottom();
        }
    }
    _onKeyDown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this._sendMessage();
        }
    }
    _onScroll() {
        // Handle scroll events if needed
    }
    _scrollToBottom() {
        const container = this.shadowRoot?.querySelector('.chat-container');
        if (container) {
            container.scrollTop = container.scrollHeight;
        }
    }
    _handleWebSocketMessage(data) {
        // Handle streaming messages if implemented
        console.log('WebSocket message:', data);
    }
    _handleNavigate(e) {
        this.dispatchEvent(new CustomEvent('navigate', {
            detail: e.detail,
            bubbles: true,
            composed: true,
        }));
    }
};
ChatPage.styles = css `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    
    .toolbar {
      display: flex;
      align-items: center;
      gap: var(--spacing-md);
      padding: var(--spacing-md) var(--spacing-lg);
      border-bottom: 1px solid var(--border-color);
      background: var(--bg-primary);
    }
    
    .toolbar-divider {
      width: 1px;
      height: 24px;
      background: var(--border-color);
    }
    
    .toolbar-actions {
      display: flex;
      gap: var(--spacing-sm);
      margin-left: auto;
    }
    
    .icon-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      padding: 0;
      background: transparent;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      color: var(--text-secondary);
      cursor: pointer;
      transition: all var(--transition-fast);
    }
    
    .icon-btn:hover {
      background: var(--bg-secondary);
      color: var(--text-primary);
      border-color: var(--accent-color);
    }
    
    .icon-btn.danger:hover {
      color: var(--danger-color);
      border-color: var(--danger-color);
      background: var(--danger-color-light);
    }
    
    .chat-container {
      flex: 1;
      overflow-y: auto;
      padding: var(--spacing-md);
    }
    
    .messages {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-md);
      max-width: 900px;
      margin: 0 auto;
    }
    
    .message {
      display: flex;
      gap: var(--spacing-sm);
      padding: var(--spacing-md);
      border-radius: var(--radius-lg);
      animation: fadeIn 0.2s ease;
    }
    
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    
    .message.user {
      background: var(--accent-color);
      color: white;
      margin-left: auto;
      max-width: 80%;
    }
    
    .message.assistant {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      max-width: 100%;
    }
    
    .avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      flex-shrink: 0;
    }
    
    .message.user .avatar {
      background: rgba(255,255,255,0.2);
    }
    
    .message.assistant .avatar {
      background: var(--bg-tertiary);
      color: var(--accent-color);
    }
    
    .content {
      flex: 1;
      line-height: 1.6;
      white-space: pre-wrap;
      word-wrap: break-word;
    }
    
    .content pre {
      background: var(--bg-tertiary);
      padding: var(--spacing-md);
      border-radius: var(--radius-md);
      overflow-x: auto;
      margin: var(--spacing-sm) 0;
    }
    
    .content code {
      font-family: 'SF Mono', Monaco, monospace;
      font-size: 12px;
    }
    
    .timestamp {
      font-size: 11px;
      opacity: 0.6;
      margin-top: var(--spacing-xs);
    }
    
    .input-container {
      border-top: 1px solid var(--border-color);
      padding: var(--spacing-md);
      background: var(--bg-primary);
    }
    
    .input-wrapper {
      max-width: 900px;
      margin: 0 auto;
      display: flex;
      gap: var(--spacing-md);
      align-items: stretch;
    }
    
    .message-input {
      flex: 1;
      padding: 12px 16px;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      background: var(--bg-primary);
      color: var(--text-primary);
      font-size: 15px;
      resize: none;
      min-height: 52px;
      max-height: 200px;
      font-family: inherit;
      line-height: 1.5;
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }
    
    .message-input:focus {
      outline: none;
      border-color: var(--accent-color);
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }
    
    .send-btn {
      padding: 12px 16px;
      background: var(--accent-color);
      color: white;
      border: none;
      border-radius: var(--radius-lg);
      cursor: pointer;
      transition: background var(--transition-fast), transform var(--transition-fast);
      display: flex;
      align-items: center;
      justify-content: center;
      min-width: 52px;
      height: 52px;
    }
    
    .send-btn svg {
      flex-shrink: 0;
    }
    
    .send-btn:hover:not(:disabled) {
      background: var(--accent-hover);
    }
    
    .send-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    
    .stop-btn {
      padding: 12px 16px;
      background: var(--danger-color);
      color: white;
      border: none;
      border-radius: var(--radius-lg);
      cursor: pointer;
      transition: background var(--transition-fast);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-width: 100px;
      height: 52px;
      font-size: 14px;
    }
    
    .stop-btn:hover {
      background: var(--danger-hover);
    }
    
    .typing-indicator {
      display: flex;
      gap: 4px;
      padding: var(--spacing-sm) 0;
    }
    
    .typing-indicator span {
      width: 8px;
      height: 8px;
      background: var(--text-muted);
      border-radius: 50%;
      animation: bounce 1.4s infinite ease-in-out;
    }
    
    .typing-indicator span:nth-child(1) { animation-delay: 0s; }
    .typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
    .typing-indicator span:nth-child(3) { animation-delay: 0.4s; }
    
    @keyframes bounce {
      0%, 80%, 100% { transform: scale(0); }
      40% { transform: scale(1); }
    }
    
    .empty-state {
      text-align: center;
      padding: var(--spacing-xl);
      color: var(--text-muted);
    }
    
    .empty-state h3 {
      margin-bottom: var(--spacing-sm);
      color: var(--text-secondary);
    }
  `;
__decorate([
    state()
], ChatPage.prototype, "messages", void 0);
__decorate([
    state()
], ChatPage.prototype, "isLoading", void 0);
__decorate([
    state()
], ChatPage.prototype, "currentSessionKey", void 0);
__decorate([
    query('.message-input')
], ChatPage.prototype, "inputEl", void 0);
ChatPage = __decorate([
    customElement('chat-page')
], ChatPage);
export { ChatPage };
//# sourceMappingURL=chat-page.js.map