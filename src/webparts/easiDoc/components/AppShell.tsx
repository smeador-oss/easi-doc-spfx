import * as React from 'react';
import { Spinner, SpinnerSize, MessageBar, MessageBarType } from '@fluentui/react';
import styles from './AppShell.module.scss';
import { useAppContext } from '../context/useAppContext';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { ContentArea } from './ContentArea';
import { RightRail } from './RightRail';
import { PortalDialog, SectionDialog, PageEditor, ConfirmDialog, UploadDialog, SettingsDialog } from './Admin';
import { DropZone } from './ContentArea/DropZone';
import { IConvertedFile } from './Admin/UploadDialog';
import { IHeading } from '../utils/markdownUtils';

// ── Admin Dialogs (defined before AppShell for no-use-before-define) ──

const AdminDialogs: React.FunctionComponent = () => {
  const { adminDialogState, adminActions, isAdmin, portals, contentIndices, config } = useAppContext();

  if (!isAdmin || adminDialogState.type === 'none') {
    return React.createElement(React.Fragment);
  }

  switch (adminDialogState.type) {
    case 'createPortal':
      return (
        <PortalDialog
          isOpen={true}
          onSave={adminActions.savePortal}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'editPortal':
      return (
        <PortalDialog
          isOpen={true}
          portal={adminDialogState.portal}
          onSave={adminActions.savePortal}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'deletePortal':
      return (
        <ConfirmDialog
          isOpen={true}
          title="Delete Portal"
          message={`Are you sure you want to delete "${adminDialogState.portal.title}"? This will remove all sections and pages.`}
          confirmLabel="Delete"
          onConfirm={() => { adminActions.deletePortal(adminDialogState.portal.id).catch(console.error); }}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'createSection':
      return (
        <SectionDialog
          isOpen={true}
          portalId={adminDialogState.portalId}
          onSave={async (title, folderName) => { await adminActions.saveSection(adminDialogState.portalId, title, folderName); }}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'renameSection':
      return (
        <SectionDialog
          isOpen={true}
          portalId={adminDialogState.portalId}
          existingTitle={adminDialogState.section.title}
          onSave={(title) => adminActions.renameSection(adminDialogState.section.id, title, adminDialogState.portalId)}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'deleteSection':
      return (
        <ConfirmDialog
          isOpen={true}
          title="Delete Section"
          message={`Are you sure you want to delete "${adminDialogState.section.title}" and all its pages?`}
          confirmLabel="Delete"
          onConfirm={() => { adminActions.deleteSection(adminDialogState.portalId, adminDialogState.section.id, adminDialogState.section.path).catch(console.error); }}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'createPage':
      return (
        <PageEditor
          isOpen={true}
          portalId={adminDialogState.portalId}
          sectionId={adminDialogState.section.id}
          sectionPath={adminDialogState.section.path}
          onSave={(title, path, content, type, oldPath) => adminActions.savePage(adminDialogState.portalId, adminDialogState.section.id, title, path, content, type, oldPath)}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'editPage':
      return (
        <PageEditor
          isOpen={true}
          portalId={adminDialogState.portalId}
          sectionId={adminDialogState.section.id}
          sectionPath={adminDialogState.section.path}
          existingTitle={adminDialogState.page.title}
          existingPath={adminDialogState.page.path}
          existingContent={adminDialogState.content}
          existingType={adminDialogState.page.type}
          onSave={(title, path, content, type, oldPath) => adminActions.savePage(adminDialogState.portalId, adminDialogState.section.id, title, path, content, type, oldPath)}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'deletePage':
      return (
        <ConfirmDialog
          isOpen={true}
          title="Delete Page"
          message={`Are you sure you want to delete "${adminDialogState.page.title}"?`}
          confirmLabel="Delete"
          onConfirm={() => { adminActions.deletePage(adminDialogState.portalId, adminDialogState.page.path).catch(console.error); }}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'uploadFiles':
      return (
        <UploadDialog
          isOpen={true}
          files={adminDialogState.files}
          portals={portals}
          contentIndices={contentIndices}
          defaultPortalId={adminDialogState.portalId}
          defaultSectionId={adminDialogState.sectionId}
          onSave={adminActions.savePage}
          onCreateSection={adminActions.saveSection}
          onDismiss={adminActions.closeDialog}
        />
      );

    case 'settings':
      return (
        <SettingsDialog
          isOpen={true}
          copilotAgentUrl={config.copilotAgentUrl || ''}
          onSave={adminActions.saveSettings}
          onDismiss={adminActions.closeDialog}
        />
      );

    default:
      return React.createElement(React.Fragment);
  }
};

// ── App Shell ─────────────────────────────────────────────────────

export const AppShell: React.FunctionComponent = () => {
  const { navigation, isLoading, error, isAdmin, adminActions } = useAppContext();
  const [headings, setHeadings] = React.useState<IHeading[]>([]);

  const handleFilesDropped = React.useCallback((files: IConvertedFile[]): void => {
    adminActions.openUploadFiles(files, navigation.currentPortalId);
  }, [adminActions, navigation.currentPortalId]);

  const isDashboard = navigation.currentView === 'dashboard';
  const isWelcome = navigation.currentView === 'welcome';
  const showRail = navigation.currentView === 'markdown';

  // Clear headings when navigating away from markdown
  React.useEffect(() => {
    if (navigation.currentView !== 'markdown') {
      setHeadings([]);
    }
  }, [navigation.currentView]);

  if (isLoading) {
    return (
      <div className={styles.centered}>
        <Spinner size={SpinnerSize.large} label="Loading easi-doc..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.centered}>
        <div className={styles.errorMessage}>
          <MessageBar messageBarType={MessageBarType.error}>
            {error}
          </MessageBar>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.appContainer} ${isDashboard ? styles.dashboardMode : ''} ${isWelcome ? styles.welcomeMode : ''}`}>
      <div className={styles.header}>
        <Header />
      </div>

      {!isDashboard && (
        <div className={styles.sidebar}>
          <Sidebar />
        </div>
      )}

      <div className={isWelcome ? styles.mainNoPad : styles.main}>
        {isAdmin ? (
          <DropZone onFilesDropped={handleFilesDropped}>
            <ContentArea onHeadingsChange={setHeadings} />
          </DropZone>
        ) : (
          <ContentArea onHeadingsChange={setHeadings} />
        )}
      </div>

      {!isDashboard && showRail && (
        <div className={styles.rail}>
          <RightRail headings={headings} />
        </div>
      )}

      <AdminDialogs />
    </div>
  );
};
