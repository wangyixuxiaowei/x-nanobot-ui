import { LitElement } from 'lit';
export declare class CronPage extends LitElement {
    static styles: import("lit").CSSResult;
    private jobs;
    private isLoading;
    private showModal;
    private editingJob;
    connectedCallback(): void;
    render(): import("lit-html").TemplateResult<1>;
    private _renderJob;
    private _renderModal;
    private _updateSchedule;
    private _loadJobs;
    private _openAddModal;
    private _editJob;
    private _closeModal;
    private _saveJob;
    private _toggleJob;
    private _runJob;
    private _deleteJob;
}
declare global {
    interface HTMLElementTagNameMap {
        'cron-page': CronPage;
    }
}
//# sourceMappingURL=cron-page.d.ts.map