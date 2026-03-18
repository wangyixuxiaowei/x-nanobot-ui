import { LitElement } from 'lit';
export declare class SessionsPage extends LitElement {
    static styles: import("lit").CSSResult;
    private sessions;
    private total;
    private isLoading;
    private searchQuery;
    private selectedKeys;
    private currentPage;
    private pageSize;
    private showDeleteConfirm;
    private sessionToDelete;
    private searchInput;
    connectedCallback(): void;
    loadSessions(): Promise<void>;
    private _handleSearch;
    private _toggleSelectAll;
    private _toggleSelect;
    private _confirmDelete;
    private _cancelDelete;
    private _executeDelete;
    private _createNewSession;
    private _prevPage;
    private _nextPage;
    private _formatTime;
    private _viewSession;
    render(): import("lit-html").TemplateResult<1>;
}
declare global {
    interface HTMLElementTagNameMap {
        'sessions-page': SessionsPage;
    }
}
//# sourceMappingURL=sessions-page.d.ts.map