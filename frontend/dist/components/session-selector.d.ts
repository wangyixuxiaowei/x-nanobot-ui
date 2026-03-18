import { LitElement } from 'lit';
export declare class SessionSelector extends LitElement {
    static styles: import("lit").CSSResult;
    currentSessionKey: string;
    private sessions;
    private isOpen;
    private isLoading;
    private _boundHandleClickOutside;
    connectedCallback(): void;
    disconnectedCallback(): void;
    loadSessions(): Promise<void>;
    private _handleClickOutside;
    private _toggleDropdown;
    private _selectSession;
    private _emitSessionChange;
    private _createNewSession;
    private _formatTime;
    private _getCurrentSessionTitle;
    render(): import("lit-html").TemplateResult<1>;
    private _navigateToSessions;
}
declare global {
    interface HTMLElementTagNameMap {
        'session-selector': SessionSelector;
    }
}
//# sourceMappingURL=session-selector.d.ts.map