export type ViewType = 'dashboard' | 'welcome' | 'markdown' | 'json-catalogue' | 'search';

export interface INavigationState {
  currentView: ViewType;
  currentPortalId: string | undefined;
  currentContentPath: string | undefined;
  searchQuery: string | undefined;
}
