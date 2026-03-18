import { LitElement } from 'lit';
export declare class ConfigPage extends LitElement {
    static styles: import("lit").CSSResult;
    private config;
    private activeTab;
    private isLoading;
    private message;
    private configPath;
    private skills;
    private selectedSkill;
    private isLoadingSkills;
    private showCreateDialog;
    private newSkillName;
    private newSkillDescription;
    connectedCallback(): Promise<void>;
    render(): import("lit-html").TemplateResult<1>;
    private _renderGeneralTab;
    private _renderModelTab;
    private _getProviderOptions;
    private _renderProvidersTab;
    private _renderChannelsTab;
    private _renderMCPTab;
    private _renderGatewayTab;
    private _loadConfig;
    private _updateConfig;
    private _updateProviderConfig;
    private _updateChannelConfig;
    private _saveConfig;
    private _resetConfig;
    private loadSkills;
    private selectSkill;
    private toggleSkillAlways;
    private saveSkillContent;
    private createSkill;
    private deleteSkill;
    private _renderSkillDetail;
    private _renderCreateDialog;
}
declare global {
    interface HTMLElementTagNameMap {
        'config-page': ConfigPage;
    }
}
//# sourceMappingURL=config-page.d.ts.map