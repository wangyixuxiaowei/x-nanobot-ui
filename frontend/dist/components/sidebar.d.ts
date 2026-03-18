import { LitElement } from 'lit';
type Page = 'chat' | 'config' | 'status' | 'cron' | 'sessions';
export declare class Sidebar extends LitElement {
    static styles: import("lit").CSSResult;
    currentPage: Page;
    private collapsed;
    render(): import("lit-html").TemplateResult<1>;
    private _toggleCollapse;
    private _selectPage;
}
declare global {
    interface HTMLElementTagNameMap {
        'nanobot-sidebar': Sidebar;
    }
}
export {};
//# sourceMappingURL=sidebar.d.ts.map