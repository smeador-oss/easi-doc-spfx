import * as React from 'react';
import { PortalService, ContentService, SearchService } from '../services';
import { IPortal, ISection, IPage, INavigationState, IAppConfig, IWelcomeConfig, ViewType } from '../models';
import { IConvertedFile } from '../components/Admin/UploadDialog';

// ── Admin Dialog State ──────────────────────────────────────────

export type AdminDialogState =
  | { type: 'none' }
  | { type: 'createPortal' }
  | { type: 'editPortal'; portal: IPortal }
  | { type: 'deletePortal'; portal: IPortal }
  | { type: 'createSection'; portalId: string }
  | { type: 'renameSection'; portalId: string; section: ISection }
  | { type: 'deleteSection'; portalId: string; section: ISection }
  | { type: 'createPage'; portalId: string; section: ISection }
  | { type: 'editPage'; portalId: string; section: ISection; page: IPage; content: string }
  | { type: 'deletePage'; portalId: string; page: IPage }
  | { type: 'uploadFiles'; files: IConvertedFile[]; portalId?: string; sectionId?: string }
  | { type: 'settings' };

export interface IAdminActions {
  // Dialog openers
  openCreatePortal: () => void;
  openEditPortal: (portal: IPortal) => void;
  openDeletePortal: (portal: IPortal) => void;
  openCreateSection: (portalId: string) => void;
  openRenameSection: (portalId: string, section: ISection) => void;
  openDeleteSection: (portalId: string, section: ISection) => void;
  openCreatePage: (portalId: string, section: ISection) => void;
  openEditPage: (portalId: string, section: ISection, page: IPage) => void;
  openDeletePage: (portalId: string, page: IPage) => void;
  openUploadFiles: (files: IConvertedFile[], portalId?: string, sectionId?: string) => void;
  openSettings: () => void;
  closeDialog: () => void;
  // CRUD executors (called by dialog onSave/onConfirm)
  savePortal: (data: { id: string; title: string; subtitle: string; icon: string; order: number; welcomeConfig?: IWelcomeConfig; heroImageFile?: File }) => Promise<void>;
  saveSection: (portalId: string, title: string, folderName: string) => Promise<string>;
  renameSection: (sectionId: string, newTitle: string, portalId: string) => Promise<void>;
  savePage: (portalId: string, sectionId: string, title: string, path: string, content: string, type: 'md' | 'json', oldPath?: string) => Promise<void>;
  deletePortal: (portalId: string) => Promise<void>;
  deleteSection: (portalId: string, sectionId: string, folderName: string) => Promise<void>;
  deletePage: (portalId: string, contentPath: string) => Promise<void>;
  saveSettings: (settings: { copilotAgentUrl?: string }) => Promise<void>;
}

// ── App Context ─────────────────────────────────────────────────

export interface IAppContext {
  // Services
  portalService: PortalService;
  contentService: ContentService;
  searchService: SearchService;

  // Config
  config: IAppConfig;

  // State
  portals: IPortal[];
  contentIndices: Map<string, ISection[]>;
  navigation: INavigationState;
  isAdmin: boolean;
  userDisplayName: string;
  isLoading: boolean;
  error: string | undefined;

  // Admin
  adminDialogState: AdminDialogState;
  adminActions: IAdminActions;

  // Actions
  navigateTo: (view: ViewType, portalId?: string, contentPath?: string) => void;
  setSearchQuery: (query: string) => void;
  refreshPortals: () => Promise<void>;
  refreshContentIndex: (portalId: string) => Promise<void>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const AppContext = React.createContext<IAppContext>(undefined as any);
