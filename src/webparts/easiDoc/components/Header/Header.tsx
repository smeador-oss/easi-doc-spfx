import * as React from 'react';
import { Icon, Panel, PanelType } from '@fluentui/react';
import { marked } from 'marked';
import styles from './Header.module.scss';
import { useAppContext } from '../../context/useAppContext';
import { SearchBar } from './SearchBar';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const logoUrl: string = require('../../assets/logo.svg');

function buildAboutMarkdown(appName: string): string {
  return `# About ${appName}

**${appName}** is a documentation and data catalog portal built for SharePoint. It lets your team create, organize, and browse documentation — all stored natively in SharePoint document libraries.

## What You Can Do

- **Browse portals** — Switch between documentation portals using the tabs in the header
- **Read documentation** — Markdown pages render with syntax highlighting, diagrams, and a table of contents
- **View data catalogues** — JSON files display as searchable, sortable tables
- **Search** — Use the search bar (or press **Ctrl+K**) to find content across all portals
- **Navigate** — Use the sidebar tree to browse sections and pages

## For Admins (Site Owners)

If you have **Site Owner** permissions, you can:

- **Create portals** — Click the **+ Create Portal** card on the dashboard
- **Manage sections** — Use the **\u22EE** menu next to any portal or section in the sidebar
- **Create & edit pages** — Add new Markdown or JSON pages and edit them in-place
- **Upload files** — Drag and drop files onto a portal to upload them
- **Hero banners** — Edit a portal and upload a hero banner image to display on its welcome page. For best results, use a **1600 x 400** image (4:1 ratio). Taller images will be cropped from the top
- **Settings** — Click the **gear icon** in the header to configure the AI Agent URL and other app settings

## Where Is Everything Stored?

All content lives in standard SharePoint infrastructure on this site:

| Item | Type | Purpose |
|------|------|---------|
| **EasiDocContent** | Document Library | All portal files (Markdown, JSON) |
| **EasiDocPortals** | List | Portal metadata (titles, icons, order) |
| **EasiDocContentIndex** | List | Section and page index |
| **EasiDocAppConfig** | List | Application settings (AI Agent URL, etc.) |

You can view these directly in **Site Contents** if needed.

## Need Help?

Contact your site administrator or the easi-doc project maintainer.
`;
}

export const Header: React.FunctionComponent = () => {
  const {
    config,
    portals,
    navigation,
    navigateTo,
    isAdmin,
    adminActions,
  } = useAppContext();

  const [isAboutOpen, setIsAboutOpen] = React.useState<boolean>(false);
  const [isCopilotOpen, setIsCopilotOpen] = React.useState<boolean>(false);

  const handleBrandClick = React.useCallback((): void => {
    navigateTo('dashboard');
  }, [navigateTo]);

  const handlePortalClick = React.useCallback((portalId: string): void => {
    navigateTo('welcome', portalId);
  }, [navigateTo]);

  const aboutHtml = React.useMemo(
    () => marked.parse(buildAboutMarkdown(config.appName), { gfm: true, breaks: false }) as string,
    [config.appName]
  );

  return (
    <div className={styles.header}>
      {/* Branding */}
      <div
        className={styles.branding}
        onClick={handleBrandClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter') handleBrandClick(); }}
      >
        <img src={logoUrl} alt={config.appName} className={styles.logo} />
      </div>

      {/* Portal tabs */}
      <div className={styles.portalTabs}>
        {portals.map(portal => (
          <button
            key={portal.id}
            className={`${styles.portalTab} ${navigation.currentPortalId === portal.id ? styles.portalTabActive : ''}`}
            onClick={() => handlePortalClick(portal.id)}
          >
            {portal.title}
          </button>
        ))}
      </div>

      {/* Search + Actions */}
      <div className={styles.actions}>
        <SearchBar />
        {config.copilotAgentUrl && (
          <button
            className={styles.headerButton}
            onClick={() => setIsCopilotOpen(true)}
            title="Ask the AI Agent"
          >
            <Icon iconName="ChatBot" />
          </button>
        )}
        {isAdmin && (
          <button
            className={styles.headerButton}
            onClick={adminActions.openSettings}
            title="Settings"
          >
            <Icon iconName="Settings" />
          </button>
        )}
        <button
          className={styles.headerButton}
          onClick={() => setIsAboutOpen(true)}
          title={`About ${config.appName}`}
        >
          <Icon iconName="Info" />
        </button>
      </div>

      {/* About panel */}
      <Panel
        isOpen={isAboutOpen}
        onDismiss={() => setIsAboutOpen(false)}
        type={PanelType.medium}
        headerText={`About ${config.appName}`}
        isLightDismiss
      >
        <div
          className={styles.aboutContent}
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: aboutHtml }}
        />
      </Panel>

      {/* Copilot Agent panel */}
      {config.copilotAgentUrl && (
        <Panel
          isOpen={isCopilotOpen}
          onDismiss={() => setIsCopilotOpen(false)}
          type={PanelType.medium}
          headerText="AI Agent"
          isLightDismiss
        >
          <iframe
            src={config.copilotAgentUrl}
            className={styles.copilotFrame}
            title="AI Agent"
          />
        </Panel>
      )}
    </div>
  );
};
