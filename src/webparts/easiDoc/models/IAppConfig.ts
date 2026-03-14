export interface IAppConfig {
  appName: string;
  appSubtitle: string;
  primaryColor: string;    // hex
  accentColor: string;     // hex
  documentLibraryName: string; // default: "EasiDocContent"
  copilotAgentUrl?: string; // URL to launch Copilot Studio agent
}
