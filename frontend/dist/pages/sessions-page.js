var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { LitElement, html, css } from 'lit';
import { customElement, state, query } from 'lit/decorators.js';
import { apiService } from '../services/api';
let SessionsPage = class SessionsPage extends LitElement {
    constructor() {
        super(...arguments);
        this.sessions = [];
        this.total = 0;
        this.isLoading = false;
        this.searchQuery = '';
        this.selectedKeys = new Set();
        this.currentPage = 0;
        this.pageSize = 10;
        this.showDeleteConfirm = false;
        this.sessionToDelete = null;
    }
    connectedCallback() {
        super.connectedCallback();
        this.loadSessions();
    }
    async loadSessions() {
        this.isLoading = true;
        try {
            const result = await apiService.getSessions(this.searchQuery || undefined, this.pageSize, this.currentPage * this.pageSize);
            this.sessions = result.sessions;
            this.total = result.total;
            // Clear selection when loading new data
            this.selectedKeys.clear();
        }
        catch (error) {
            console.error('Failed to load sessions:', error);
        }
        finally {
            this.isLoading = false;
        }
    }
    _handleSearch(e) {
        this.searchQuery = e.target.value;
        this.currentPage = 0;
        this.loadSessions();
    }
    _toggleSelectAll() {
        if (this.selectedKeys.size === this.sessions.length) {
            this.selectedKeys.clear();
        }
        else {
            this.selectedKeys = new Set(this.sessions.map(s => s.key));
        }
        this.requestUpdate();
    }
    _toggleSelect(key) {
        if (this.selectedKeys.has(key)) {
            this.selectedKeys.delete(key);
        }
        else {
            this.selectedKeys.add(key);
        }
        this.requestUpdate();
    }
    _confirmDelete(key) {
        this.sessionToDelete = key || null;
        this.showDeleteConfirm = true;
    }
    _cancelDelete() {
        this.showDeleteConfirm = false;
        this.sessionToDelete = null;
    }
    async _executeDelete() {
        try {
            if (this.sessionToDelete) {
                // Delete single session
                await apiService.deleteSession(this.sessionToDelete);
            }
            else {
                // Batch delete
                await apiService.deleteSessionsBatch(Array.from(this.selectedKeys));
            }
            this.showDeleteConfirm = false;
            this.sessionToDelete = null;
            this.selectedKeys.clear();
            await this.loadSessions();
        }
        catch (error) {
            console.error('Failed to delete session:', error);
            alert('删除失败，请重试');
        }
    }
    async _createNewSession() {
        try {
            await apiService.createSession();
            this.currentPage = 0;
            await this.loadSessions();
        }
        catch (error) {
            console.error('Failed to create session:', error);
        }
    }
    _prevPage() {
        if (this.currentPage > 0) {
            this.currentPage--;
            this.loadSessions();
        }
    }
    _nextPage() {
        if ((this.currentPage + 1) * this.pageSize < this.total) {
            this.currentPage++;
            this.loadSessions();
        }
    }
    _formatTime(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleString();
    }
    _viewSession(session) {
        this.dispatchEvent(new CustomEvent('view-session', {
            detail: { sessionKey: session.key },
            bubbles: true,
            composed: true,
        }));
    }
    render() {
        const totalPages = Math.ceil(this.total / this.pageSize);
        const allSelected = this.sessions.length > 0 && this.selectedKeys.size === this.sessions.length;
        const hasSelection = this.selectedKeys.size > 0;
        return html `
      <div class="header">
        <h1>会话管理</h1>
        <p>查看和管理所有对话历史</p>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input 
            type="text" 
            placeholder="搜索会话..."
            .value=${this.searchQuery}
            @input=${this._handleSearch}
          />
        </div>
        
        <button class="btn" @click=${this.loadSessions}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="23 4 23 10 17 10"></polyline>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
          </svg>
          刷新
        </button>
        
        <button class="btn btn-primary" @click=${this._createNewSession}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          新建会话
        </button>
        
        ${hasSelection ? html `
          <button class="btn btn-danger" @click=${() => this._confirmDelete()}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            删除选中 (${this.selectedKeys.size})
          </button>
        ` : ''}
      </div>

      <div class="table-container">
        ${this.isLoading ? html `
          <div class="loading">加载中...</div>
        ` : this.sessions.length === 0 ? html `
          <div class="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            <p>${this.searchQuery ? '未找到匹配的会话' : '暂无会话'}</p>
          </div>
        ` : html `
          <table>
            <thead>
              <tr>
                <th class="checkbox-col">
                  <input 
                    type="checkbox" 
                    .checked=${allSelected}
                    @change=${this._toggleSelectAll}
                  />
                </th>
                <th>会话标题</th>
                <th>消息数</th>
                <th>创建时间</th>
                <th>更新时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${this.sessions.map(session => html `
                <tr>
                  <td class="checkbox-col">
                    <input 
                      type="checkbox" 
                      .checked=${this.selectedKeys.has(session.key)}
                      @change=${() => this._toggleSelect(session.key)}
                    />
                  </td>
                  <td>
                    <div class="title-cell">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                      </svg>
                      <span class="title-text">${session.title}</span>
                    </div>
                  </td>
                  <td>${session.message_count}</td>
                  <td>${this._formatTime(session.created_at)}</td>
                  <td>${this._formatTime(session.updated_at)}</td>
                  <td>
                    <div class="actions">
                      <button 
                        class="action-btn" 
                        title="查看"
                        @click=${() => this._viewSession(session)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                      </button>
                      <button 
                        class="action-btn delete" 
                        title="删除"
                        @click=${() => this._confirmDelete(session.key)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              `)}
            </tbody>
          </table>
          
          ${totalPages > 1 ? html `
            <div class="pagination">
              <div class="pagination-info">
                共 ${this.total} 个会话 · 第 ${this.currentPage + 1} / ${totalPages} 页
              </div>
              <div class="pagination-actions">
                <button 
                  class="page-btn" 
                  ?disabled=${this.currentPage === 0}
                  @click=${this._prevPage}
                >
                  上一页
                </button>
                <button 
                  class="page-btn" 
                  ?disabled=${(this.currentPage + 1) * this.pageSize >= this.total}
                  @click=${this._nextPage}
                >
                  下一页
                </button>
              </div>
            </div>
          ` : html `
            <div class="pagination">
              <div class="pagination-info">共 ${this.total} 个会话</div>
            </div>
          `}
        `}
      </div>

      ${this.showDeleteConfirm ? html `
        <div class="modal-overlay" @click=${this._cancelDelete}>
          <div class="modal" @click=${(e) => e.stopPropagation()}>
            <h3>确认删除</h3>
            <p>
              ${this.sessionToDelete
            ? '确定要删除这个会话吗？此操作不可恢复。'
            : `确定要删除选中的 ${this.selectedKeys.size} 个会话吗？此操作不可恢复。`}
            </p>
            <div class="modal-actions">
              <button class="btn" @click=${this._cancelDelete}>取消</button>
              <button class="btn btn-danger" @click=${this._executeDelete}>删除</button>
            </div>
          </div>
        </div>
      ` : ''}
    `;
    }
};
SessionsPage.styles = css `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: var(--spacing-lg);
      overflow: auto;
    }
    
    .header {
      margin-bottom: var(--spacing-lg);
    }
    
    .header h1 {
      font-size: 24px;
      font-weight: 600;
      color: var(--text-primary);
      margin: 0 0 var(--spacing-xs) 0;
    }
    
    .header p {
      color: var(--text-secondary);
      margin: 0;
    }
    
    .toolbar {
      display: flex;
      gap: var(--spacing-md);
      margin-bottom: var(--spacing-lg);
      flex-wrap: wrap;
      align-items: center;
    }
    
    .search-box {
      position: relative;
      flex: 1;
      min-width: 200px;
      max-width: 400px;
    }
    
    .search-box input {
      width: 100%;
      padding: 8px 12px 8px 36px;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      background: var(--bg-primary);
      color: var(--text-primary);
      font-size: 14px;
    }
    
    .search-box input:focus {
      outline: none;
      border-color: var(--accent-color);
    }
    
    .search-box svg {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-muted);
    }
    
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      background: var(--bg-primary);
      color: var(--text-primary);
      font-size: 14px;
      cursor: pointer;
      transition: all var(--transition-fast);
    }
    
    .btn:hover {
      background: var(--bg-secondary);
    }
    
    .btn-primary {
      background: var(--accent-color);
      color: white;
      border-color: var(--accent-color);
    }
    
    .btn-primary:hover {
      background: var(--accent-hover);
    }
    
    .btn-danger {
      color: var(--danger-color);
      border-color: var(--danger-color);
    }
    
    .btn-danger:hover {
      background: var(--danger-color-light);
    }
    
    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    
    .table-container {
      background: var(--bg-primary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      overflow: hidden;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
    }
    
    th, td {
      padding: 12px 16px;
      text-align: left;
      border-bottom: 1px solid var(--border-color-light);
    }
    
    th {
      background: var(--bg-secondary);
      font-weight: 600;
      font-size: 13px;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    tr:hover td {
      background: var(--bg-secondary);
    }
    
    .checkbox-col {
      width: 40px;
      padding-right: 0;
    }
    
    .checkbox-col input[type="checkbox"] {
      cursor: pointer;
    }
    
    .title-cell {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .title-cell svg {
      color: var(--text-muted);
    }
    
    .title-text {
      font-weight: 500;
    }
    
    .actions {
      display: flex;
      gap: 8px;
    }
    
    .action-btn {
      padding: 6px;
      background: transparent;
      border: none;
      border-radius: var(--radius-sm);
      cursor: pointer;
      color: var(--text-muted);
      transition: all var(--transition-fast);
    }
    
    .action-btn:hover {
      background: var(--bg-tertiary);
      color: var(--text-primary);
    }
    
    .action-btn.delete:hover {
      color: var(--danger-color);
      background: var(--danger-color-light);
    }
    
    .empty-state {
      text-align: center;
      padding: var(--spacing-xl);
      color: var(--text-muted);
    }
    
    .empty-state svg {
      margin-bottom: var(--spacing-md);
      opacity: 0.5;
    }
    
    .loading {
      text-align: center;
      padding: var(--spacing-xl);
      color: var(--text-muted);
    }
    
    .pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px;
      border-top: 1px solid var(--border-color-light);
    }
    
    .pagination-info {
      color: var(--text-secondary);
      font-size: 14px;
    }
    
    .pagination-actions {
      display: flex;
      gap: 8px;
    }
    
    .page-btn {
      padding: 6px 12px;
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      background: var(--bg-primary);
      color: var(--text-primary);
      font-size: 13px;
      cursor: pointer;
    }
    
    .page-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    
    .page-btn:not(:disabled):hover {
      background: var(--bg-secondary);
    }
    
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    
    .modal {
      background: var(--bg-primary);
      border-radius: var(--radius-lg);
      padding: var(--spacing-lg);
      min-width: 400px;
      max-width: 90vw;
    }
    
    .modal h3 {
      margin: 0 0 var(--spacing-md) 0;
    }
    
    .modal p {
      color: var(--text-secondary);
      margin: 0 0 var(--spacing-lg) 0;
    }
    
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--spacing-md);
    }
    
    .hidden {
      display: none !important;
    }
  `;
__decorate([
    state()
], SessionsPage.prototype, "sessions", void 0);
__decorate([
    state()
], SessionsPage.prototype, "total", void 0);
__decorate([
    state()
], SessionsPage.prototype, "isLoading", void 0);
__decorate([
    state()
], SessionsPage.prototype, "searchQuery", void 0);
__decorate([
    state()
], SessionsPage.prototype, "selectedKeys", void 0);
__decorate([
    state()
], SessionsPage.prototype, "currentPage", void 0);
__decorate([
    state()
], SessionsPage.prototype, "pageSize", void 0);
__decorate([
    state()
], SessionsPage.prototype, "showDeleteConfirm", void 0);
__decorate([
    state()
], SessionsPage.prototype, "sessionToDelete", void 0);
__decorate([
    query('.search-box input')
], SessionsPage.prototype, "searchInput", void 0);
SessionsPage = __decorate([
    customElement('sessions-page')
], SessionsPage);
export { SessionsPage };
//# sourceMappingURL=sessions-page.js.map