import { SPFI } from "@pnp/sp";
import { WebPartContext } from "@microsoft/sp-webpart-base";

export interface IEasiDocWebPartConfig {
  appName: string;
  appSubtitle: string;
  primaryColor: string;
  accentColor: string;
  documentLibraryName: string;
  copilotAgentUrl?: string;
}

export interface IEasiDocProps {
  spContext: WebPartContext;
  sp: SPFI;
  hasTeamsContext: boolean;
  userDisplayName: string;
  isAdmin: boolean;
  config: IEasiDocWebPartConfig;
}
