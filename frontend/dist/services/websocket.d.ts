export declare class WebSocketService {
    private ws;
    private messageHandlers;
    private reconnectAttempts;
    private maxReconnectAttempts;
    private reconnectDelay;
    connect(): void;
    disconnect(): void;
    onMessage(handler: (data: unknown) => void): () => void;
    send(data: unknown): void;
    private _attemptReconnect;
}
export declare const websocketService: WebSocketService;
//# sourceMappingURL=websocket.d.ts.map