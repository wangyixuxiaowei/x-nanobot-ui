import { LitElement } from 'lit';
import '../components/session-selector';
export declare class ChatPage extends LitElement {
    static styles: import("lit").CSSResult;
    private messages;
    private isLoading;
    private currentSessionKey;
    private inputEl;
    connectedCallback(): void;
    disconnectedCallback(): void;
    private _loadSessionHistory;
    private _handleSessionChange;
    private _handleSessionCreated;
    private _refreshChat;
    private _clearChat;
    private _stopGeneration;
    render(): import("lit-html").TemplateResult<1>;
    private _renderMessage;
    private _sendMessage;
    private _onKeyDown;
    private _onScroll;
    private _scrollToBottom;
    private _handleWebSocketMessage;
    private _handleNavigate;
}
declare global {
    interface HTMLElementTagNameMap {
        'chat-page': ChatPage;
    }
}
//# sourceMappingURL=chat-page.d.ts.map