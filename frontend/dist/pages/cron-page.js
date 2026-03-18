var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { LitElement, html, css } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { apiService } from '../services/api';
let CronPage = class CronPage extends LitElement {
    constructor() {
        super(...arguments);
        this.jobs = [];
        this.isLoading = false;
        this.showModal = false;
        this.editingJob = {};
    }
    connectedCallback() {
        super.connectedCallback();
        this._loadJobs();
    }
    render() {
        return html `
      <h2>⏰ 定时任务</h2>
      
      <div class="toolbar">
        <span style="color: var(--text-secondary);">
          共 ${this.jobs.length} 个任务
        </span>
        <button class="btn primary" @click=${this._openAddModal}>
          + 新建任务
        </button>
      </div>
      
      ${this.jobs.length === 0 ? html `
        <div class="empty-state">
          <h3>暂无定时任务</h3>
          <p>点击上方按钮创建你的第一个定时任务</p>
        </div>
      ` : html `
        <div class="job-list">
          ${this.jobs.map(job => this._renderJob(job))}
        </div>
      `}
      
      ${this.showModal ? this._renderModal() : ''}
    `;
    }
    _renderJob(job) {
        return html `
      <div class="job-card">
        <div class="job-header">
          <div>
            <div class="job-title">${job.name}</div>
            <div class="job-schedule">
              ${job.schedule.kind === 'cron'
            ? `Cron: ${job.schedule.expr}`
            : job.schedule.kind === 'every'
                ? `每 ${job.schedule.everyMs / 60000} 分钟`
                : `在 ${job.schedule.at}`}
            </div>
          </div>
          <span class="job-status ${job.enabled ? 'enabled' : 'disabled'}">
            ${job.enabled ? '已启用' : '已禁用'}
          </span>
        </div>
        
        <div class="job-payload">${job.payload.message}</div>
        
        <div class="job-actions">
          <button class="btn" @click=${() => this._toggleJob(job)}>
            ${job.enabled ? '禁用' : '启用'}
          </button>
          <button class="btn" @click=${() => this._editJob(job)}>
            编辑
          </button>
          <button class="btn" @click=${() => this._runJob(job)}>
            立即运行
          </button>
          <button class="btn danger" @click=${() => this._deleteJob(job)}>
            删除
          </button>
        </div>
      </div>
    `;
    }
    _renderModal() {
        const isEditing = !!this.editingJob.id;
        return html `
      <div class="modal" @click=${(e) => {
            if (e.target === e.currentTarget)
                this._closeModal();
        }}>
        <div class="modal-content">
          <div class="modal-title">
            ${isEditing ? '编辑任务' : '新建任务'}
          </div>
          
          <div class="form-group">
            <label>任务名称</label>
            <input 
              type="text" 
              .value=${this.editingJob.name || ''}
              @input=${(e) => this.editingJob = { ...this.editingJob, name: e.target.value }}
              placeholder="例如：每日早报"
            />
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label>调度类型</label>
              <select 
                .value=${this.editingJob.schedule?.kind || 'cron'}
                @change=${(e) => this._updateSchedule('kind', e.target.value)}
              >
                <option value="cron">Cron 表达式</option>
                <option value="every">固定间隔</option>
                <option value="at">指定时间</option>
              </select>
            </div>
            
            <div class="form-group">
              <label>
                ${this.editingJob.schedule?.kind === 'cron' ? 'Cron 表达式' :
            this.editingJob.schedule?.kind === 'every' ? '间隔（分钟）' : '时间'}
              </label>
              <input 
                type="text" 
                .value=${this.editingJob.schedule?.expr || this.editingJob.schedule?.everyMs?.toString() || this.editingJob.schedule?.at || ''}
                @input=${(e) => {
            const value = e.target.value;
            const kind = this.editingJob.schedule?.kind || 'cron';
            if (kind === 'cron')
                this._updateSchedule('expr', value);
            else if (kind === 'every')
                this._updateSchedule('everyMs', parseInt(value) * 60000);
            else
                this._updateSchedule('at', value);
        }}
                placeholder=${this.editingJob.schedule?.kind === 'cron' ? '0 9 * * *' :
            this.editingJob.schedule?.kind === 'every' ? '30' : '2024-01-01T09:00:00'}
              />
            </div>
          </div>
          
          <div class="form-group">
            <label>任务内容</label>
            <textarea 
              .value=${this.editingJob.payload?.message || ''}
              @input=${(e) => this.editingJob = {
            ...this.editingJob,
            payload: { ...this.editingJob.payload, message: e.target.value }
        }}
              placeholder="输入要执行的任务内容..."
            ></textarea>
          </div>
          
          <div class="form-group">
            <label>
              <input 
                type="checkbox" 
                .checked=${this.editingJob.enabled ?? true}
                @change=${(e) => this.editingJob = { ...this.editingJob, enabled: e.target.checked }}
              />
              启用此任务
            </label>
          </div>
          
          <div class="modal-actions">
            <button class="btn" @click=${this._closeModal}>取消</button>
            <button class="btn primary" @click=${this._saveJob}>保存</button>
          </div>
        </div>
      </div>
    `;
    }
    _updateSchedule(key, value) {
        this.editingJob = {
            ...this.editingJob,
            schedule: { ...this.editingJob.schedule, [key]: value }
        };
    }
    async _loadJobs() {
        this.isLoading = true;
        try {
            this.jobs = await apiService.getCronJobs();
        }
        finally {
            this.isLoading = false;
        }
    }
    _openAddModal() {
        this.editingJob = {
            enabled: true,
            schedule: { kind: 'cron', expr: '0 9 * * *' },
            payload: { kind: 'agentTurn', message: '' }
        };
        this.showModal = true;
    }
    _editJob(job) {
        this.editingJob = { ...job };
        this.showModal = true;
    }
    _closeModal() {
        this.showModal = false;
        this.editingJob = {};
    }
    async _saveJob() {
        try {
            if (this.editingJob.id) {
                await apiService.updateCronJob(this.editingJob.id, this.editingJob);
            }
            else {
                await apiService.createCronJob(this.editingJob);
            }
            this._closeModal();
            await this._loadJobs();
        }
        catch (err) {
            alert(err instanceof Error ? err.message : '保存失败');
        }
    }
    async _toggleJob(job) {
        try {
            await apiService.updateCronJob(job.id, { ...job, enabled: !job.enabled });
            await this._loadJobs();
        }
        catch (err) {
            alert(err instanceof Error ? err.message : '操作失败');
        }
    }
    async _runJob(job) {
        try {
            await apiService.runCronJob(job.id);
            alert('任务已触发运行');
        }
        catch (err) {
            alert(err instanceof Error ? err.message : '运行失败');
        }
    }
    async _deleteJob(job) {
        if (!confirm(`确定要删除任务 "${job.name}" 吗？`))
            return;
        try {
            await apiService.deleteCronJob(job.id);
            await this._loadJobs();
        }
        catch (err) {
            alert(err instanceof Error ? err.message : '删除失败');
        }
    }
};
CronPage.styles = css `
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
    
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--spacing-lg);
    }
    
    .btn {
      padding: var(--spacing-sm) var(--spacing-md);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      background: var(--bg-tertiary);
      color: var(--text-primary);
      cursor: pointer;
      font-size: 14px;
      transition: all var(--transition-fast);
    }
    
    .btn:hover {
      background: var(--border-color);
    }
    
    .btn.primary {
      background: var(--accent-color);
      color: white;
      border-color: var(--accent-color);
    }
    
    .btn.primary:hover {
      background: var(--accent-hover);
    }
    
    .btn.danger {
      background: var(--danger-color);
      color: white;
      border-color: var(--danger-color);
    }
    
    .job-list {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-md);
    }
    
    .job-card {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: var(--spacing-lg);
    }
    
    .job-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: var(--spacing-md);
    }
    
    .job-title {
      font-size: 16px;
      font-weight: 600;
      color: var(--text-primary);
    }
    
    .job-schedule {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: var(--spacing-xs);
    }
    
    .job-status {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
    }
    
    .job-status.enabled {
      background: rgba(63, 185, 80, 0.15);
      color: var(--success-color);
    }
    
    .job-status.disabled {
      background: rgba(248, 81, 73, 0.15);
      color: var(--danger-color);
    }
    
    .job-payload {
      background: var(--bg-tertiary);
      border-radius: var(--radius-md);
      padding: var(--spacing-md);
      font-family: 'SF Mono', Monaco, monospace;
      font-size: 13px;
      color: var(--text-secondary);
      white-space: pre-wrap;
      word-break: break-all;
      max-height: 100px;
      overflow-y: auto;
    }
    
    .job-actions {
      display: flex;
      gap: var(--spacing-sm);
      margin-top: var(--spacing-md);
      padding-top: var(--spacing-md);
      border-top: 1px solid var(--border-color);
    }
    
    .empty-state {
      text-align: center;
      padding: var(--spacing-xl);
      color: var(--text-muted);
    }
    
    .modal {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    
    .modal-content {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-lg);
      padding: var(--spacing-lg);
      width: 90%;
      max-width: 600px;
      max-height: 90vh;
      overflow-y: auto;
    }
    
    .modal-title {
      font-size: 18px;
      font-weight: 600;
      margin-bottom: var(--spacing-lg);
      color: var(--text-primary);
    }
    
    .form-group {
      margin-bottom: var(--spacing-md);
    }
    
    label {
      display: block;
      margin-bottom: var(--spacing-xs);
      color: var(--text-secondary);
      font-size: 13px;
    }
    
    input, select, textarea {
      width: 100%;
      padding: var(--spacing-sm) var(--spacing-md);
      border: 1px solid var(--border-color);
      border-radius: var(--radius-md);
      background: var(--bg-primary);
      color: var(--text-primary);
      font-size: 14px;
      font-family: inherit;
    }
    
    textarea {
      min-height: 80px;
      resize: vertical;
    }
    
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--spacing-md);
    }
    
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--spacing-sm);
      margin-top: var(--spacing-lg);
      padding-top: var(--spacing-lg);
      border-top: 1px solid var(--border-color);
    }
  `;
__decorate([
    state()
], CronPage.prototype, "jobs", void 0);
__decorate([
    state()
], CronPage.prototype, "isLoading", void 0);
__decorate([
    state()
], CronPage.prototype, "showModal", void 0);
__decorate([
    state()
], CronPage.prototype, "editingJob", void 0);
CronPage = __decorate([
    customElement('cron-page')
], CronPage);
export { CronPage };
//# sourceMappingURL=cron-page.js.map