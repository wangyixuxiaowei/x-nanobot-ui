import { LitElement } from 'lit';
import './components/sidebar';
import './pages/chat-page';
import './pages/config-page';
import './pages/status-page';
import './pages/cron-page';
import './pages/sessions-page';
export declare class NanobotApp extends LitElement {
    static styles: import("lit").CSSResult;
    private currentPage;
    render(): import("lit-html").TemplateResult<1>;
    private _onViewSession;
    private _onPageChange;
}
declare global {
    interface HTMLElementTagNameMap {
        'nanobot-app': NanobotApp;
    }
}
//# sourceMappingURL=main.d.ts.map