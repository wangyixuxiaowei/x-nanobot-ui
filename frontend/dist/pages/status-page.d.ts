import { LitElement } from 'lit';
export declare class StatusPage extends LitElement {
    static styles: import("lit").CSSResult;
    private status;
    private isLoading;
    private error;
    connectedCallback(): void;
    render(): import("lit-html").TemplateResult<1>;
    private _loadStatus;
}
declare global {
    interface HTMLElementTagNameMap {
        'status-page': StatusPage;
    }
}
//# sourceMappingURL=status-page.d.ts.map