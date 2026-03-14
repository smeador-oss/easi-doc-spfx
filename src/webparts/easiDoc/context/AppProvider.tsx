import * as React from 'react';
import { AppContext, IAppContext, AdminDialogState, IAdminActions } from './AppContext';
import { PortalService, ContentService, SearchService } from '../services';
import { IPortal, ISection, IPage, IAppConfig, INavigationState, IWelcomeConfig, ViewType } from '../models';
import { IConvertedFile } from '../components/Admin/UploadDialog';

export interface IAppProviderProps {
  portalService: PortalService;
  contentService: ContentService;
  searchService: SearchService;
  config: IAppConfig;
  isAdmin: boolean;
  userDisplayName: string;
  children: React.ReactNode;
}

export const AppProvider: React.FunctionComponent<IAppProviderProps> = (props) => {
  const {
    portalService,
    contentService,
    searchService,
    config,
    isAdmin,
    userDisplayName,
    children,
  } = props;

  const [portals, setPortals] = React.useState<IPortal[]>([]);
  const [contentIndices, setContentIndices] = React.useState<Map<string, ISection[]>>(new Map());
  const [navigation, setNavigation] = React.useState<INavigationState>({
    currentView: 'dashboard',
    currentPortalId: undefined,
    currentContentPath: undefined,
    searchQuery: undefined,
  });
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | undefined>(undefined);
  const [adminDialogState, setAdminDialogState] = React.useState<AdminDialogState>({ type: 'none' });

  // ── Actions ─────────────────────────────────────────────────────

  const navigateTo = React.useCallback((view: ViewType, portalId?: string, contentPath?: string): void => {
    setNavigation({
      currentView: view,
      currentPortalId: portalId || undefined,
      currentContentPath: contentPath || undefined,
      searchQuery: view === 'search' ? navigation.searchQuery : undefined,
    });
  }, [navigation.searchQuery]);

  const setSearchQuery = React.useCallback((query: string): void => {
    setNavigation(prev => ({
      ...prev,
      currentView: 'search',
      searchQuery: query,
    }));
  }, []);

  const refreshPortals = React.useCallback(async (): Promise<void> => {
    try {
      const loaded = await portalService.getPortals();
      setPortals(loaded);
    } catch (err) {
      console.error('Failed to load portals:', err);
      setError('Failed to load portals. Check that the EasiDocPortals list exists.');
    }
  }, [portalService]);

  const refreshContentIndex = React.useCallback(async (portalId: string): Promise<void> => {
    try {
      // Sync library contents with the index before reading
      await contentService.syncContentIndex(portalId);
      const sections = await contentService.getContentIndex(portalId);
      setContentIndices(prev => {
        const next = new Map(prev);
        next.set(portalId, sections);
        return next;
      });
    } catch (err) {
      console.error(`Failed to load content index for ${portalId}:`, err);
    }
  }, [contentService]);

  // ── Admin Actions ───────────────────────────────────────────────

  const closeDialog = React.useCallback((): void => {
    setAdminDialogState({ type: 'none' });
  }, []);

  const openEditPage = React.useCallback(async (portalId: string, section: ISection, page: IPage): Promise<void> => {
    try {
      const content = await contentService.getPageContent(portalId, page.path);
      setAdminDialogState({ type: 'editPage', portalId, section, page, content });
    } catch (err) {
      console.error('Failed to load page content for editing:', err);
    }
  }, [contentService]);

  const handleSavePortal = React.useCallback(async (data: { id: string; title: string; subtitle: string; icon: string; order: number; welcomeConfig?: IWelcomeConfig; heroImageFile?: File }): Promise<void> => {
    // Upload hero image first if provided
    let welcomeConfig = data.welcomeConfig;
    if (data.heroImageFile) {
      const buffer = await data.heroImageFile.arrayBuffer();
      const heroUrl = await portalService.uploadHeroImage(data.id, data.heroImageFile.name, buffer);
      welcomeConfig = { ...(welcomeConfig || { title: '', subtitle: '', cards: [] }), heroImage: heroUrl };
    }

    if (adminDialogState.type === 'editPortal') {
      await portalService.updatePortal(data.id, {
        title: data.title, subtitle: data.subtitle, icon: data.icon, order: data.order, welcomeConfig,
      });
    } else {
      await portalService.createPortal({
        id: data.id, title: data.title, subtitle: data.subtitle, icon: data.icon, order: data.order, welcomeConfig,
      });
    }
    await refreshPortals();
  }, [adminDialogState.type, portalService, refreshPortals]);

  const handleDeletePortal = React.useCallback(async (portalId: string): Promise<void> => {
    await portalService.deletePortal(portalId);
    await refreshPortals();
    // Navigate away if viewing the deleted portal
    setNavigation(prev => {
      if (prev.currentPortalId === portalId) {
        return { currentView: 'dashboard', currentPortalId: undefined, currentContentPath: undefined, searchQuery: undefined };
      }
      return prev;
    });
    closeDialog();
  }, [portalService, refreshPortals, closeDialog]);

  const handleSaveSection = React.useCallback(async (portalId: string, title: string, folderName: string): Promise<string> => {
    const sectionId = await contentService.addSection(portalId, title, folderName);
    await refreshContentIndex(portalId);
    return sectionId;
  }, [contentService, refreshContentIndex]);

  const handleRenameSection = React.useCallback(async (sectionId: string, newTitle: string, portalId: string): Promise<void> => {
    await contentService.renameSection(sectionId, newTitle);
    await refreshContentIndex(portalId);
  }, [contentService, refreshContentIndex]);

  const handleDeleteSection = React.useCallback(async (portalId: string, sectionId: string, folderName: string): Promise<void> => {
    await contentService.deleteSection(portalId, sectionId, folderName);
    await refreshContentIndex(portalId);
    // Navigate away if viewing a page in the deleted section
    const sections = contentIndices.get(portalId) || [];
    const deletedSection = sections.find(s => s.id === sectionId);
    if (deletedSection) {
      setNavigation(prev => {
        const inDeletedSection = deletedSection.pages.some(p => p.path === prev.currentContentPath);
        if (prev.currentPortalId === portalId && inDeletedSection) {
          return { currentView: 'welcome', currentPortalId: portalId, currentContentPath: undefined, searchQuery: undefined };
        }
        return prev;
      });
    }
    closeDialog();
  }, [contentService, refreshContentIndex, contentIndices, closeDialog]);

  const handleSavePage = React.useCallback(async (
    portalId: string, sectionId: string, title: string, path: string, content: string, type: 'md' | 'json', oldPath?: string,
  ): Promise<void> => {
    await contentService.savePage(portalId, sectionId, title, path, content, type, oldPath);
    await refreshContentIndex(portalId);
  }, [contentService, refreshContentIndex]);

  const handleDeletePage = React.useCallback(async (portalId: string, contentPath: string): Promise<void> => {
    await contentService.deletePage(portalId, contentPath);
    await refreshContentIndex(portalId);
    // Navigate away if viewing the deleted page
    setNavigation(prev => {
      if (prev.currentPortalId === portalId && prev.currentContentPath === contentPath) {
        return { currentView: 'welcome', currentPortalId: portalId, currentContentPath: undefined, searchQuery: undefined };
      }
      return prev;
    });
    closeDialog();
  }, [contentService, refreshContentIndex, closeDialog]);

  const adminActions: IAdminActions = React.useMemo(() => ({
    openCreatePortal: () => setAdminDialogState({ type: 'createPortal' }),
    openEditPortal: (portal: IPortal) => setAdminDialogState({ type: 'editPortal', portal }),
    openDeletePortal: (portal: IPortal) => setAdminDialogState({ type: 'deletePortal', portal }),
    openCreateSection: (portalId: string) => setAdminDialogState({ type: 'createSection', portalId }),
    openRenameSection: (portalId: string, section: ISection) => setAdminDialogState({ type: 'renameSection', portalId, section }),
    openDeleteSection: (portalId: string, section: ISection) => setAdminDialogState({ type: 'deleteSection', portalId, section }),
    openCreatePage: (portalId: string, section: ISection) => setAdminDialogState({ type: 'createPage', portalId, section }),
    openEditPage,
    openDeletePage: (portalId: string, page: IPage) => setAdminDialogState({ type: 'deletePage', portalId, page }),
    openUploadFiles: (files: IConvertedFile[], uploadPortalId?: string, uploadSectionId?: string) =>
      setAdminDialogState({ type: 'uploadFiles', files, portalId: uploadPortalId, sectionId: uploadSectionId }),
    closeDialog,
    savePortal: handleSavePortal,
    saveSection: handleSaveSection,
    renameSection: handleRenameSection,
    savePage: handleSavePage,
    deletePortal: handleDeletePortal,
    deleteSection: handleDeleteSection,
    deletePage: handleDeletePage,
  }), [openEditPage, closeDialog, handleSavePortal, handleSaveSection, handleRenameSection, handleSavePage, handleDeletePortal, handleDeleteSection, handleDeletePage]);

  // ── Initial Load ────────────────────────────────────────────────

  React.useEffect(() => {
    const loadData = async (): Promise<void> => {
      setIsLoading(true);
      setError(undefined);
      try {
        // Ensure SharePoint lists/library exist before first load
        await portalService.ensureInfrastructure();

        const loaded = await portalService.getPortals();
        setPortals(loaded);

        // Sync library contents with index, then load content indices
        const indices = new Map<string, ISection[]>();
        for (const portal of loaded) {
          try {
            await contentService.syncContentIndex(portal.id);
            const sections = await contentService.getContentIndex(portal.id);
            indices.set(portal.id, sections);
          } catch (err) {
            console.error(`Failed to load content index for ${portal.id}:`, err);
          }
        }
        setContentIndices(indices);
      } catch (err) {
        console.error('Failed to initialize:', err);
        setError('Failed to connect to SharePoint. The required lists may not exist yet.');
      } finally {
        setIsLoading(false);
      }
    };

    loadData().catch(console.error);
  }, [portalService, contentService]);

  // ── Context Value ───────────────────────────────────────────────

  const contextValue: IAppContext = React.useMemo(() => ({
    portalService,
    contentService,
    searchService,
    config,
    portals,
    contentIndices,
    navigation,
    isAdmin,
    userDisplayName,
    isLoading,
    error,
    adminDialogState,
    adminActions,
    navigateTo,
    setSearchQuery,
    refreshPortals,
    refreshContentIndex,
  }), [
    portalService, contentService, searchService, config,
    portals, contentIndices, navigation,
    isAdmin, userDisplayName,
    isLoading, error,
    adminDialogState, adminActions,
    navigateTo, setSearchQuery, refreshPortals, refreshContentIndex,
  ]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};
